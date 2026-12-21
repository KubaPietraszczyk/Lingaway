// app/api/courses/[courseId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";
import {
  cleanupOrphanedMediaFiles,
  deleteUploadFile,
} from "@/lib/storageCleanup";
import { auth } from "@clerk/nextjs/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(userId);

    const course = await prisma.course.findFirst({
      where: {
        id: courseId,
        userId: user.id,
      },
      include: {
        phrases: {
          include: {
            phrase: {
              include: {
                userPhraseProgress: {
                  where: {
                    userId: user.id,
                  },
                },
              },
            },
          },
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const phrases = course.phrases.map((coursePhrase) => {
      const phrase = coursePhrase.phrase;
      const progress = phrase.userPhraseProgress[0];

      return {
        phrase_id: phrase.id,
        phrase_text: phrase.phraseText,
        translated_text: phrase.translatedText,
        phonetic_transcription: phrase.phoneticTranscription,
        language_code: phrase.languageCode,
        audio_url: phrase.audioUrl,
        image_url: phrase.imageUrl,
        context: phrase.context,
        topic_label: phrase.topicLabel,
        practiced: progress?.practiced || false,
        correct: progress?.correct || false,
        last_practiced_at: progress?.lastPracticedAt?.toISOString(),
      };
    });

    const totalPhrases = phrases.length;
    const masteredPhrases = phrases.filter(
      (p: { practiced?: boolean; correct?: boolean }) => p.practiced && p.correct
    ).length;
    const progress =
      totalPhrases > 0
        ? Math.round((masteredPhrases / totalPhrases) * 100)
        : 0;

    const bannerRelUrl = `/uploads/banners/course_${course.id}.png`;
    const bannerDiskPath = path.join(
      process.cwd(),
      "public",
      "uploads",
      "banners",
      `course_${course.id}.png`
    );
    let bannerUrl: string | null = null;
    try {
      await fs.access(bannerDiskPath);
      bannerUrl = bannerRelUrl;
    } catch {
      bannerUrl = null;
    }

    return NextResponse.json({
      course: {
        id: course.id,
        title: course.title,
        description: course.description,
        progress,
        targetLanguageCode: phrases[0]?.language_code ?? null,
        bannerUrl,
      },
      phrases,
    });
  } catch (error) {
    console.error("Error fetching course:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(userId);

    const course = await prisma.course.findFirst({
      where: { id: courseId, userId: user.id },
      include: {
        phrases: {
          select: { phraseId: true },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const phraseIds = course.phrases.map((cp) => cp.phraseId);
    let candidateImageUrls: Array<string | null> = [];
    let candidateAudioUrls: Array<string | null> = [];

    await prisma.$transaction(async (tx) => {
      // 1. Remove links between this course and its phrases
      await tx.coursePhrase.deleteMany({
        where: { courseId: course.id },
      });

      // 2. Delete the course itself
      await tx.course.delete({
        where: { id: course.id },
      });

      // 3. Clean up phrases that are no longer referenced by any other course
      if (phraseIds.length > 0) {
        const stillReferenced = await tx.coursePhrase.findMany({
          where: { phraseId: { in: phraseIds } },
          select: { phraseId: true },
        });
        const referencedSet = new Set(stillReferenced.map((r) => r.phraseId));
        const orphanedIds = phraseIds.filter((id) => !referencedSet.has(id));

        if (orphanedIds.length > 0) {
          const orphanedRows = await tx.generatedPhrase.findMany({
            where: { id: { in: orphanedIds } },
            select: { imageUrl: true, audioUrl: true },
          });
          candidateImageUrls = orphanedRows.map((r) => r.imageUrl);
          candidateAudioUrls = orphanedRows.map((r) => r.audioUrl);

          await tx.userPhraseProgress.deleteMany({
            where: { phraseId: { in: orphanedIds } },
          });
          await tx.gameResult.deleteMany({
            where: { phraseId: { in: orphanedIds } },
          });
          await tx.generatedPhrase.deleteMany({
            where: { id: { in: orphanedIds } },
          });
        }
      }
    });

    // Clean up orphaned image, audio & banner files from disk (best-effort)
    const [cleanupResult] = await Promise.all([
      cleanupOrphanedMediaFiles(candidateImageUrls, candidateAudioUrls).catch(
        () => ({ deletedCount: 0, freedBytes: 0 })
      ),
      deleteUploadFile(`/uploads/banners/course_${course.id}.png`).catch(
        () => 0
      ),
    ]);

    return NextResponse.json({
      success: true,
      deletedCourseId: course.id,
      cleanedFiles: cleanupResult.deletedCount,
    });
  } catch (error) {
    console.error("Error deleting course:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
