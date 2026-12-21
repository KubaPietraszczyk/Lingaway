import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createHash } from "crypto";
import fs from "fs/promises";
import path from "path";
import prisma from "@/lib/prisma";
import {
  hasReplicateApiToken,
  resolveMinimaxLanguageBoost,
  runReplicateTTS,
} from "@/lib/replicate";
import { enforceAudioCacheLimits } from "@/lib/storageCleanup";

const AUDIO_DIR = path.join(process.cwd(), "public", "uploads", "audio");
const inFlightGenerations = new Map<string, Promise<string>>();

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function generateAndCacheAudio(
  hash: string,
  text: string,
  lang: string | null
): Promise<string> {
  const fileName = `tts_${hash}.mp3`;
  const filePath = path.join(AUDIO_DIR, fileName);
  const publicUrl = `/uploads/audio/${fileName}`;

  if (await fileExists(filePath)) {
    return publicUrl;
  }

  const languageBoost = resolveMinimaxLanguageBoost(lang);
  const isEnglish = languageBoost === "English";

  const remoteAudioUrl = await runReplicateTTS({
    text,
    voice_id: "English_Wiselady",
    language_boost: languageBoost,
    audio_format: "mp3",
    speed: 1.0,
    emotion: "auto",
    sample_rate: 32000,
    bitrate: 128000,
    channel: "mono",
    english_normalization: isEnglish,
  });

  if (!remoteAudioUrl) {
    throw new Error("Replicate MiniMax TTS returned empty audio URL");
  }

  const audioResponse = await fetch(remoteAudioUrl);
  if (!audioResponse.ok) {
    throw new Error(
      `Failed to download TTS audio from Replicate: HTTP ${audioResponse.status}`
    );
  }

  const audioBuffer = Buffer.from(await audioResponse.arrayBuffer());
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  await fs.writeFile(filePath, audioBuffer);

  // Enforce 200 MB / 30-day LRU cache limits in the background
  void enforceAudioCacheLimits().catch(() => {});

  return publicUrl;
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      text?: unknown;
      lang?: unknown;
      phraseId?: unknown;
    };

    const text = typeof body.text === "string" ? body.text.trim() : "";
    const lang =
      typeof body.lang === "string" && body.lang.trim().length > 0
        ? body.lang.trim()
        : null;
    const phraseId =
      typeof body.phraseId === "string" && body.phraseId.trim().length > 0
        ? body.phraseId.trim()
        : null;

    if (!text) {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    if (text.length > 500) {
      return NextResponse.json(
        { error: "Text is too long for TTS (max 500 chars)" },
        { status: 400 }
      );
    }

    const normalizedLang = (lang ?? "auto").toLowerCase();
    const hash = createHash("sha256")
      .update(`${normalizedLang}::${text}`)
      .digest("hex")
      .slice(0, 24);

    const fileName = `tts_${hash}.mp3`;
    const filePath = path.join(AUDIO_DIR, fileName);
    const publicUrl = `/uploads/audio/${fileName}`;

    // Fast path: already cached on disk (refresh mtime for LRU tracking)
    if (await fileExists(filePath)) {
      const now = new Date();
      void fs.utimes(filePath, now, now).catch(() => {});
      if (phraseId) {
        await prisma.generatedPhrase
          .updateMany({
            where: { id: phraseId, audioUrl: null },
            data: { audioUrl: publicUrl },
          })
          .catch(() => {});
      }
      return NextResponse.json({ audioUrl: publicUrl, cached: true });
    }

    if (!hasReplicateApiToken()) {
      return NextResponse.json(
        { error: "REPLICATE_API_TOKEN is not configured" },
        { status: 503 }
      );
    }

    // Deduplicate concurrent requests for the same phrase
    let generationPromise = inFlightGenerations.get(hash);
    if (!generationPromise) {
      generationPromise = generateAndCacheAudio(hash, text, lang).finally(
        () => {
          inFlightGenerations.delete(hash);
        }
      );
      inFlightGenerations.set(hash, generationPromise);
    }

    const audioUrl = await generationPromise;

    if (phraseId) {
      await prisma.generatedPhrase
        .updateMany({
          where: { id: phraseId },
          data: { audioUrl },
        })
        .catch(() => {});
    }

    return NextResponse.json({ audioUrl, cached: false });
  } catch (err) {
    console.error("TTS API error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to synthesize speech",
      },
      { status: 500 }
    );
  }
}
