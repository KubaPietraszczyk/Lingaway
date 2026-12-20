import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";

export async function GET() {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    // Fetch only active courses and their phrases + user's progress on those phrases
    const courses = await prisma.course.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        phrases: {
          select: {
            phraseId: true,
            phrase: {
              select: {
                languageCode: true,
                userPhraseProgress: {
                  where: { userId: user.id },
                  select: {
                    practiced: true,
                    correct: true,
                    practiceCount: true,
                    lastPracticedAt: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Deduplicate phrases across courses by phraseId
    const phraseMap = new Map<
      string,
      {
        languageCode: string;
        practiced: boolean;
        correct: boolean;
        practiceCount: number;
        lastPracticedAt: Date | null;
      }
    >();

    const activeLanguages = new Set<string>();

    for (const course of courses) {
      for (const cp of course.phrases) {
        activeLanguages.add(cp.phrase.languageCode);
        if (!phraseMap.has(cp.phraseId)) {
          const prog = cp.phrase.userPhraseProgress[0];
          phraseMap.set(cp.phraseId, {
            languageCode: cp.phrase.languageCode,
            practiced: Boolean(prog?.practiced),
            correct: Boolean(prog?.practiced && prog?.correct === true),
            practiceCount: prog?.practiceCount ?? 0,
            lastPracticedAt: prog?.lastPracticedAt ?? null,
          });
        }
      }
    }

    const allPhrases = Array.from(phraseMap.values());
    const coursesCount = courses.length;
    const languagesCount = activeLanguages.size;
    const totalPhrases = allPhrases.length;
    const practicedPhrases = allPhrases.filter((p) => p.practiced).length;
    const learnedPhrases = allPhrases.filter((p) => p.correct).length;
    const totalAttempts = allPhrases.reduce(
      (sum, p) => sum + p.practiceCount,
      0
    );

    const masteryPercent =
      totalPhrases > 0 ? Math.round((learnedPhrases / totalPhrases) * 100) : 0;
    const accuracy =
      practicedPhrases > 0
        ? Math.round((learnedPhrases / practicedPhrases) * 100)
        : 0;

    // Activity in the last 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyPracticed = allPhrases.filter(
      (p) => p.practiced && p.lastPracticedAt && p.lastPracticedAt >= sevenDaysAgo
    ).length;
    const weeklyMastered = allPhrases.filter(
      (p) => p.correct && p.lastPracticedAt && p.lastPracticedAt >= sevenDaysAgo
    ).length;

    // Consecutive active days streak (based on all practice timestamps for this user)
    const uniqueDays = new Set(
      allPhrases
        .filter((p) => p.practiced && p.lastPracticedAt)
        .map((p) => (p.lastPracticedAt as Date).toISOString().slice(0, 10))
    );

    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const dayKey = cursor.toISOString().slice(0, 10);
      if (uniqueDays.has(dayKey)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        // Still keep streak alive if user practiced yesterday but hasn't today yet
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    const achievements = [
      {
        id: "first-course",
        name: "Pierwszy krok",
        icon: "🚀",
        description: "Utwórz swój pierwszy kurs",
        unlocked: coursesCount >= 1,
      },
      {
        id: "ten-phrases",
        name: "Rozgrzewka",
        icon: "⚡",
        description: "Opanuj 10 zwrotów",
        unlocked: learnedPhrases >= 10,
      },
      {
        id: "twenty-five-attempts",
        name: "Konsekwencja",
        icon: "🔁",
        description: "Wykonaj 25 powtórek w grach",
        unlocked: totalAttempts >= 25,
      },
      {
        id: "accuracy-90",
        name: "Celny strzał",
        icon: "🎯",
        description: "Osiągnij min. 90% skuteczności (min. 5 ćwiczonych zwrotów)",
        unlocked: practicedPhrases >= 5 && accuracy >= 90,
      },
      {
        id: "streak-3",
        name: "W rytmie",
        icon: "🔥",
        description: "Ćwicz przez 3 dni z rzędu",
        unlocked: streak >= 3,
      },
    ];

    return NextResponse.json({
      coursesCount,
      languagesCount,
      totalPhrases,
      practicedPhrases,
      learnedPhrases,
      totalAttempts,
      masteryPercent,
      accuracy,
      streak,
      weeklyPracticed,
      weeklyMastered,
      achievements,
    });
  } catch (error) {
    console.error("GET /api/user/stats error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
