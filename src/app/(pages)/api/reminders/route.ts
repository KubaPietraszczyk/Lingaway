import { NextRequest, NextResponse } from "next/server";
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

    const reminders = await prisma.reminder.findMany({
      where: { userId: user.id },
      orderBy: [{ isSent: "asc" }, { scheduledAt: "asc" }],
    });

    return NextResponse.json({
      reminders: reminders.map((r) => ({
        id: r.id,
        type: r.type,
        scheduledAt: r.scheduledAt.toISOString(),
        content: r.content,
        isSent: r.isSent,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/reminders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    const body = (await request.json()) as {
      content?: unknown;
      scheduledAt?: unknown;
      type?: unknown;
    };

    const content = typeof body.content === "string" ? body.content.trim() : "";
    const scheduledStr =
      typeof body.scheduledAt === "string" ? body.scheduledAt.trim() : "";
    const type =
      typeof body.type === "string" && body.type.trim()
        ? body.type.trim()
        : "study";

    if (!content || content.length > 160) {
      return NextResponse.json(
        { error: "Treść przypomnienia musi mieć od 1 do 160 znaków." },
        { status: 400 }
      );
    }

    const scheduledAt = scheduledStr ? new Date(scheduledStr) : new Date();
    if (Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json(
        { error: "Nieprawidłowa data przypomnienia." },
        { status: 400 }
      );
    }

    const created = await prisma.reminder.create({
      data: {
        userId: user.id,
        type,
        content,
        scheduledAt,
        isSent: false,
      },
    });

    return NextResponse.json(
      {
        reminder: {
          id: created.id,
          type: created.type,
          scheduledAt: created.scheduledAt.toISOString(),
          content: created.content,
          isSent: created.isSent,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/reminders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);
    const body = (await request.json()) as { id?: unknown; isSent?: unknown };
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "Missing reminder id" }, { status: 400 });
    }

    await prisma.reminder.updateMany({
      where: { id, userId: user.id },
      data: { isSent: Boolean(body.isSent ?? true) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/reminders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing reminder id" }, { status: 400 });
    }

    await prisma.reminder.deleteMany({
      where: { id, userId: user.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/reminders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
