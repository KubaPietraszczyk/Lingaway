import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ensureDbUser } from "@/lib/ensureUser";

interface UserSetupRequest {
  email?: string;
  username?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();

    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: UserSetupRequest = await request.json().catch(() => ({}));
    const user = await ensureDbUser(clerkUserId, {
      email: body.email,
      username: body.username,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error: unknown) {
    console.error("User setup error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown internal server error";
    return NextResponse.json(
      {
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development" ? errorMessage : undefined,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    return NextResponse.json({
      id: user.id,
      email: user.email,
      username: user.username,
      profilePicture: user.profilePicture,
    });
  } catch (error: unknown) {
    console.error("GET user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
