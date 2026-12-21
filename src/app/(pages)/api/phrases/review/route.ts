import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";

/**
 * Returns difficult or stale phrases across all of the user's active courses:
 * - practiced && correct === false (missed phrases)
 * - OR practiced && lastPracticedAt older than 7 days (spaced repetition refresh)
 */
export async function GET() {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const courses = await prisma.course.findMany({
      where: { userId: user.id },
      select: {
        phrases: {
          select: {
            phrase: {
              include: {
                userPhraseProgress: {
                  where: { userId: user.id },
                },
              },
            },
          },
        },
      },
    });

    const seen = new Set<string>();
    const duePhrases: Array<{
      phrase_id: string;
      phrase_text: string;
      translated_text: string;
      phonetic_transcription: string | null;
      language_code: string;
      audio_url: string | null;
      image_url: string | null;
      context: string | null;
      topic_label: string | null;
      practiced: boolean;
      correct: boolean;
      reason: "missed" | "stale";
      practice_count: number;
    }> = [];

    for (const course of courses) {
      for (const cp of course.phrases) {
        const phrase = cp.phrase;
        if (seen.has(phrase.id)) continue;
        seen.add(phrase.id);

        const prog = phrase.userPhraseProgress[0];
        if (!prog || !prog.practiced) continue;

        const isMissed = prog.correct === false;
        const isStale = prog.lastPracticedAt < sevenDaysAgo;

        if (isMissed || isStale) {
          duePhrases.push({
            phrase_id: phrase.id,
            phrase_text: phrase.phraseText,
            translated_text: phrase.translatedText,
            phonetic_transcription: phrase.phoneticTranscription,
            language_code: phrase.languageCode,
            audio_url: phrase.audioUrl,
            image_url: phrase.imageUrl,
            context: phrase.context,
            topic_label: phrase.topicLabel,
            practiced: true,
            correct: Boolean(prog.correct),
            reason: isMissed ? "missed" : "stale",
            practice_count: prog.practiceCount,
          });
        }
      }
    }

    // Prioritize missed phrases first, then highest practiceCount
    duePhrases.sort((a, b) => {
      if (a.reason !== b.reason) return a.reason === "missed" ? -1 : 1;
      return b.practice_count - a.practice_count;
    });

    return NextResponse.json({
      count: duePhrases.length,
      missedCount: duePhrases.filter((p) => p.reason === "missed").length,
      staleCount: duePhrases.filter((p) => p.reason === "stale").length,
      phrases: duePhrases,
    });
  } catch (error) {
    console.error("GET /api/phrases/review error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
