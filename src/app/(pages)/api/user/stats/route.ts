import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";
import { findLanguage } from "@/lib/languages";

const DAY_LABELS_PL = ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "Sb"];

export async function GET() {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    const [courses, gameResults] = await Promise.all([
      prisma.course.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          createdAt: true,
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
      }),
      prisma.gameResult.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          score: true,
          timeTaken: true,
          createdAt: true,
          phrase: {
            select: {
              languageCode: true,
            },
          },
        },
      }),
    ]);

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

    const langBuckets = new Map<string, { learned: number; total: number }>();

    for (const course of courses) {
      for (const cp of course.phrases) {
        const lang = cp.phrase.languageCode.toLowerCase();
        if (!phraseMap.has(cp.phraseId)) {
          const prog = cp.phrase.userPhraseProgress[0];
          const isLearned = Boolean(prog?.practiced && prog?.correct === true);
          phraseMap.set(cp.phraseId, {
            languageCode: lang,
            practiced: Boolean(prog?.practiced),
            correct: isLearned,
            practiceCount: prog?.practiceCount ?? 0,
            lastPracticedAt: prog?.lastPracticedAt ?? null,
          });

          const bucket = langBuckets.get(lang) ?? { learned: 0, total: 0 };
          bucket.total += 1;
          if (isLearned) bucket.learned += 1;
          langBuckets.set(lang, bucket);
        }
      }
    }

    const allPhrases = Array.from(phraseMap.values());
    const coursesCount = courses.length;
    const languagesCount = langBuckets.size;
    const totalPhrases = allPhrases.length;
    const practicedPhrases = allPhrases.filter((p) => p.practiced).length;
    const learnedPhrases = allPhrases.filter((p) => p.correct).length;
    const totalAttempts = allPhrases.reduce(
      (sum, p) => sum + p.practiceCount,
      0
    );
    const totalStudySeconds = gameResults.reduce(
      (sum, g) => sum + g.timeTaken,
      0
    );

    const masteryPercent =
      totalPhrases > 0 ? Math.round((learnedPhrases / totalPhrases) * 100) : 0;
    const accuracy =
      practicedPhrases > 0
        ? Math.round((learnedPhrases / practicedPhrases) * 100)
        : 0;

    // 7-day activity histogram (by day key YYYY-MM-DD)
    const dayCounts = new Map<string, number>();
    for (const p of allPhrases) {
      if (p.practiced && p.lastPracticedAt) {
        const key = p.lastPracticedAt.toISOString().slice(0, 10);
        dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
      }
    }

    const dailyActivity: Array<{ date: string; label: string; count: number }> =
      [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const key = d.toISOString().slice(0, 10);
      dailyActivity.push({
        date: key,
        label: DAY_LABELS_PL[d.getDay()],
        count: dayCounts.get(key) ?? 0,
      });
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyPracticed = allPhrases.filter(
      (p) => p.practiced && p.lastPracticedAt && p.lastPracticedAt >= sevenDaysAgo
    ).length;
    const weeklyMastered = allPhrases.filter(
      (p) => p.correct && p.lastPracticedAt && p.lastPracticedAt >= sevenDaysAgo
    ).length;

    // Consecutive active days streak
    const uniqueDays = new Set<string>(dayCounts.keys());
    for (const g of gameResults) {
      uniqueDays.add(g.createdAt.toISOString().slice(0, 10));
    }

    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const dayKey = cursor.toISOString().slice(0, 10);
      if (uniqueDays.has(dayKey)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    // Per-language progress breakdown
    const languageProgress = Array.from(langBuckets.entries())
      .map(([code, bucket]) => {
        const def = findLanguage(code);
        return {
          code,
          polishName: def?.polishName ?? code.toUpperCase(),
          countryCode: def?.countryCode ?? "us",
          learned: bucket.learned,
          total: bucket.total,
          percent:
            bucket.total > 0
              ? Math.round((bucket.learned / bucket.total) * 100)
              : 0,
        };
      })
      .toSorted((a, b) => b.total - a.total);

    // Recent activity timeline (courses created + completed game sessions)
    const recentActivity: Array<{
      id: string;
      type: "course" | "game";
      title: string;
      subtitle: string;
      createdAt: string;
    }> = [
      ...courses.slice(0, 5).map((c) => ({
        id: `course-${c.id}`,
        type: "course" as const,
        title: `Utworzono kurs: ${c.title}`,
        subtitle: `${c.phrases.length} zwrotów`,
        createdAt: c.createdAt.toISOString(),
      })),
      ...gameResults.slice(0, 5).map((g) => {
        const langName =
          findLanguage(g.phrase.languageCode)?.polishName ??
          g.phrase.languageCode.toUpperCase();
        return {
          id: `game-${g.id}`,
          type: "game" as const,
          title: `Ukończono sesję (${langName})`,
          subtitle: `Wynik ${g.score}% • ${g.timeTaken} s`,
          createdAt: g.createdAt.toISOString(),
        };
      }),
    ]
      .toSorted(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 6);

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
      totalStudySeconds,
      masteryPercent,
      accuracy,
      streak,
      weeklyPracticed,
      weeklyMastered,
      dailyActivity,
      languageProgress,
      recentActivity,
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
