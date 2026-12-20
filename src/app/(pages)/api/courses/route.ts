// app/api/courses/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";
import { auth } from "@clerk/nextjs/server";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(userId);

    const courses = await prisma.course.findMany({
      where: {
        userId: user.id,
      },
      include: {
        phrases: {
          orderBy: { order: "asc" },
          include: {
            phrase: {
              select: {
                languageCode: true,
                userPhraseProgress: {
                  where: { userId: user.id },
                  select: { practiced: true, correct: true },
                },
              },
            },
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    const formatted = courses.map((course) => {
      const totalPhrases = course.phrases.length;
      const masteredPhrases = course.phrases.filter((cp) => {
        const prog = cp.phrase.userPhraseProgress[0];
        return Boolean(prog?.practiced && prog?.correct);
      }).length;
      const progress =
        totalPhrases > 0
          ? Math.round((masteredPhrases / totalPhrases) * 100)
          : 0;
      const targetLanguageCode =
        course.phrases[0]?.phrase.languageCode ?? null;

      return {
        id: course.id,
        title: course.title,
        description: course.description,
        createdAt: course.createdAt,
        updatedAt: course.updatedAt,
        progress,
        masteredCount: masteredPhrases,
        targetLanguageCode,
        _count: {
          phrases: totalPhrases,
        },
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Error fetching courses:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(userId);

    const body = await request.json();
    const { title, description } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const course = await prisma.course.create({
      data: {
        userId: user.id,
        title,
        description: description || null,
      },
    });

    return NextResponse.json(course, { status: 201 });
  } catch (error) {
    console.error("Error creating course:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
