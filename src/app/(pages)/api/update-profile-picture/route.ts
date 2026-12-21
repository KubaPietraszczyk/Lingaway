// app/api/update-profile-picture/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";
import { deleteUploadFile } from "@/lib/storageCleanup";
import { auth } from "@clerk/nextjs/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const clerkUserId = session.userId;

    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    const formData = await request.formData();
    const file = formData.get("profilePicture") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "File must be an image" },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File too large (max 5MB)" },
        { status: 400 }
      );
    }

    const uploadsDir = join(
      process.cwd(),
      "public",
      "uploads",
      "profile-pictures"
    );
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    const timestamp = Date.now();
    const fileExtension =
      file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "png";
    const fileName = `${clerkUserId}_${timestamp}.${fileExtension}`;
    const filePath = join(uploadsDir, fileName);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    const previousPicture = user.profilePicture;
    const profilePictureUrl = `/uploads/profile-pictures/${fileName}`;
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        profilePicture: profilePictureUrl,
        updatedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        username: true,
        profilePicture: true,
      },
    });

    if (previousPicture && previousPicture !== profilePictureUrl) {
      void deleteUploadFile(previousPicture);
    }

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("Error updating profile picture:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
