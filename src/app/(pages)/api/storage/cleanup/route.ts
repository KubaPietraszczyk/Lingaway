import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  getServerStorageStats,
  runFullOrphanSweep,
} from "@/lib/storageCleanup";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const stats = await getServerStorageStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error("GET /api/storage/cleanup error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await runFullOrphanSweep();
    const stats = await getServerStorageStats();

    return NextResponse.json({
      success: true,
      ...result,
      stats,
    });
  } catch (error) {
    console.error("POST /api/storage/cleanup error:", error);
    return NextResponse.json(
      { error: "Nie udało się posprzątać plików." },
      { status: 500 }
    );
  }
}
