// lib/storageCleanup.ts
// Safe server-side cleanup utilities for public/uploads/{images,audio,profile-pictures}
// Includes path-traversal guards, DB-verified orphan deletion, and audio LRU eviction.

import fs from "fs/promises";
import path from "path";
import prisma from "@/lib/prisma";

const UPLOADS_ROOT = path.resolve(process.cwd(), "public", "uploads");
const IMAGES_DIR = path.join(UPLOADS_ROOT, "images");
const AUDIO_DIR = path.join(UPLOADS_ROOT, "audio");
const AVATARS_DIR = path.join(UPLOADS_ROOT, "profile-pictures");
const BANNERS_DIR = path.join(UPLOADS_ROOT, "banners");

export const DEFAULT_AUDIO_MAX_BYTES = 200 * 1024 * 1024; // 200 MB
export const DEFAULT_AUDIO_MAX_AGE_DAYS = 30;

/**
 * Resolves a public `/uploads/...` URL to an absolute path strictly inside
 * `public/uploads/`. Returns null if the URL is external or attempts traversal.
 */
export function resolveSafeUploadPath(publicUrl?: string | null): string | null {
  if (!publicUrl || !publicUrl.startsWith("/uploads/")) {
    return null;
  }
  const relativePart = publicUrl.replace(/^\/uploads\//, "");
  const resolved = path.resolve(UPLOADS_ROOT, relativePart);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) {
    return null;
  }
  return resolved;
}

/**
 * Safely deletes a single local `/uploads/...` file and returns freed bytes.
 */
export async function deleteUploadFile(publicUrl?: string | null): Promise<number> {
  const fullPath = resolveSafeUploadPath(publicUrl);
  if (!fullPath) return 0;

  try {
    const stat = await fs.stat(fullPath);
    if (!stat.isFile()) return 0;
    await fs.unlink(fullPath);
    return stat.size;
  } catch {
    return 0;
  }
}

/**
 * Deletes image/audio files that are no longer referenced by any GeneratedPhrase row.
 */
export async function cleanupOrphanedMediaFiles(
  candidateImageUrls: Array<string | null | undefined>,
  candidateAudioUrls: Array<string | null | undefined>
): Promise<{ deletedCount: number; freedBytes: number }> {
  const uniqueImages = Array.from(
    new Set(
      candidateImageUrls.filter(
        (u): u is string => Boolean(u && u.startsWith("/uploads/images/"))
      )
    )
  );
  const uniqueAudio = Array.from(
    new Set(
      candidateAudioUrls.filter(
        (u): u is string => Boolean(u && u.startsWith("/uploads/audio/"))
      )
    )
  );

  let deletedCount = 0;
  let freedBytes = 0;

  if (uniqueImages.length > 0) {
    const stillUsed = await prisma.generatedPhrase.findMany({
      where: { imageUrl: { in: uniqueImages } },
      select: { imageUrl: true },
    });
    const usedSet = new Set(stillUsed.map((r) => r.imageUrl));
    for (const url of uniqueImages) {
      if (!usedSet.has(url)) {
        const freed = await deleteUploadFile(url);
        if (freed > 0) {
          deletedCount += 1;
          freedBytes += freed;
        }
      }
    }
  }

  if (uniqueAudio.length > 0) {
    const stillUsed = await prisma.generatedPhrase.findMany({
      where: { audioUrl: { in: uniqueAudio } },
      select: { audioUrl: true },
    });
    const usedSet = new Set(stillUsed.map((r) => r.audioUrl));
    for (const url of uniqueAudio) {
      if (!usedSet.has(url)) {
        const freed = await deleteUploadFile(url);
        if (freed > 0) {
          deletedCount += 1;
          freedBytes += freed;
        }
      }
    }
  }

  return { deletedCount, freedBytes };
}

interface DirFileEntry {
  name: string;
  fullPath: string;
  size: number;
  mtimeMs: number;
}

async function listDirFiles(dirPath: string): Promise<DirFileEntry[]> {
  try {
    const names = await fs.readdir(dirPath);
    const entries: DirFileEntry[] = [];
    for (const name of names) {
      const fullPath = path.join(dirPath, name);
      try {
        const stat = await fs.stat(fullPath);
        if (stat.isFile()) {
          entries.push({
            name,
            fullPath,
            size: stat.size,
            mtimeMs: stat.mtimeMs,
          });
        }
      } catch {
        // Ignore vanished files
      }
    }
    return entries;
  } catch {
    return [];
  }
}

/**
 * Enforces LRU + max-age limits on `public/uploads/audio/`:
 * 1. Deletes files whose last-access (`mtime`) is older than `maxAgeDays`.
 * 2. If total audio cache size still exceeds `maxBytes`, evicts oldest files first.
 */
export async function enforceAudioCacheLimits(options?: {
  maxBytes?: number;
  maxAgeDays?: number;
}): Promise<{ deletedCount: number; freedBytes: number }> {
  const maxBytes = options?.maxBytes ?? DEFAULT_AUDIO_MAX_BYTES;
  const maxAgeMs =
    (options?.maxAgeDays ?? DEFAULT_AUDIO_MAX_AGE_DAYS) * 24 * 60 * 60 * 1000;
  const cutoff = Date.now() - maxAgeMs;

  const files = await listDirFiles(AUDIO_DIR);
  if (files.length === 0) return { deletedCount: 0, freedBytes: 0 };

  let deletedCount = 0;
  let freedBytes = 0;
  const remaining: DirFileEntry[] = [];

  for (const file of files) {
    if (file.mtimeMs < cutoff) {
      try {
        await fs.unlink(file.fullPath);
        deletedCount += 1;
        freedBytes += file.size;
      } catch {
        remaining.push(file);
      }
    } else {
      remaining.push(file);
    }
  }

  let totalBytes = remaining.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > maxBytes) {
    // Evict oldest-used files first
    const byOldest = remaining.toSorted((a, b) => a.mtimeMs - b.mtimeMs);
    for (const file of byOldest) {
      if (totalBytes <= maxBytes) break;
      try {
        await fs.unlink(file.fullPath);
        totalBytes -= file.size;
        deletedCount += 1;
        freedBytes += file.size;
      } catch {
        // Ignore
      }
    }
  }

  return { deletedCount, freedBytes };
}

export interface StorageBucketStats {
  count: number;
  bytes: number;
}

export interface ServerStorageStats {
  images: StorageBucketStats;
  audio: StorageBucketStats;
  avatars: StorageBucketStats;
  totalFiles: number;
  totalBytes: number;
}

export async function getServerStorageStats(): Promise<ServerStorageStats> {
  const [imageFiles, bannerFiles, audioFiles, avatarFiles] = await Promise.all([
    listDirFiles(IMAGES_DIR),
    listDirFiles(BANNERS_DIR),
    listDirFiles(AUDIO_DIR),
    listDirFiles(AVATARS_DIR),
  ]);

  const sumBytes = (list: DirFileEntry[]) =>
    list.reduce((acc, f) => acc + f.size, 0);

  const images = {
    count: imageFiles.length + bannerFiles.length,
    bytes: sumBytes(imageFiles) + sumBytes(bannerFiles),
  };
  const audio = { count: audioFiles.length, bytes: sumBytes(audioFiles) };
  const avatars = { count: avatarFiles.length, bytes: sumBytes(avatarFiles) };

  return {
    images,
    audio,
    avatars,
    totalFiles: images.count + audio.count + avatars.count,
    totalBytes: images.bytes + audio.bytes + avatars.bytes,
  };
}

/**
 * Full server sweep:
 * - Removes unreferenced files from `public/uploads/images/`
 * - Removes unreferenced files from `public/uploads/profile-pictures/`
 * - Enforces LRU + max-age limits on `public/uploads/audio/`
 */
export async function runFullOrphanSweep(): Promise<{
  deletedFiles: number;
  freedBytes: number;
  breakdown: { images: number; audio: number; avatars: number };
}> {
  const [phraseRows, userRows, courseRows, imageFiles, bannerFiles, avatarFiles] =
    await Promise.all([
      prisma.generatedPhrase.findMany({
        where: { imageUrl: { not: null } },
        select: { imageUrl: true },
      }),
      prisma.user.findMany({
        where: { profilePicture: { not: null } },
        select: { profilePicture: true },
      }),
      prisma.course.findMany({
        select: { id: true },
      }),
      listDirFiles(IMAGES_DIR),
      listDirFiles(BANNERS_DIR),
      listDirFiles(AVATARS_DIR),
    ]);

  const activeImages = new Set(
    phraseRows.map((r) => r.imageUrl).filter(Boolean)
  );
  const activeAvatars = new Set(
    userRows.map((r) => r.profilePicture).filter(Boolean)
  );
  const activeBanners = new Set(
    courseRows.map((c) => `course_${c.id}.png`)
  );

  let deletedImages = 0;
  let deletedAvatars = 0;
  let freedBytes = 0;

  for (const file of imageFiles) {
    const publicUrl = `/uploads/images/${file.name}`;
    if (!activeImages.has(publicUrl)) {
      try {
        await fs.unlink(file.fullPath);
        deletedImages += 1;
        freedBytes += file.size;
      } catch {
        // Ignore
      }
    }
  }

  for (const file of bannerFiles) {
    if (!activeBanners.has(file.name)) {
      try {
        await fs.unlink(file.fullPath);
        deletedImages += 1;
        freedBytes += file.size;
      } catch {
        // Ignore
      }
    }
  }

  for (const file of avatarFiles) {
    const publicUrl = `/uploads/profile-pictures/${file.name}`;
    if (!activeAvatars.has(publicUrl)) {
      try {
        await fs.unlink(file.fullPath);
        deletedAvatars += 1;
        freedBytes += file.size;
      } catch {
        // Ignore
      }
    }
  }

  const audioSweep = await enforceAudioCacheLimits();
  freedBytes += audioSweep.freedBytes;

  return {
    deletedFiles: deletedImages + deletedAvatars + audioSweep.deletedCount,
    freedBytes,
    breakdown: {
      images: deletedImages,
      audio: audioSweep.deletedCount,
      avatars: deletedAvatars,
    },
  };
}
