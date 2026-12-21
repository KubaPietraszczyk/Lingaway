import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";

export async function POST(request: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    const body = (await request.json()) as {
      phraseId?: unknown;
      score?: unknown;
      timeTaken?: unknown;
    };

    const phraseId = typeof body.phraseId === "string" ? body.phraseId : "";
    const score = Math.max(0, Math.min(100, Math.round(Number(body.score) || 0)));
    const timeTaken = Math.max(
      1,
      Math.min(3600, Math.round(Number(body.timeTaken) || 1))
    );

    if (!phraseId) {
      return NextResponse.json(
        { error: "Missing phraseId" },
        { status: 400 }
      );
    }

    // Verify phrase exists before inserting FK
    const phraseExists = await prisma.generatedPhrase.findUnique({
      where: { id: phraseId },
      select: { id: true },
    });

    if (!phraseExists) {
      return NextResponse.json({ error: "Phrase not found" }, { status: 404 });
    }

    const result = await prisma.gameResult.create({
      data: {
        userId: user.id,
        phraseId,
        score,
        timeTaken,
      },
    });

    return NextResponse.json({ success: true, id: result.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/game-results error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
