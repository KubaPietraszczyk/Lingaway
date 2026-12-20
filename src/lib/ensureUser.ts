// lib/ensureUser.ts
// Guarantees an authenticated Clerk user always has a corresponding PostgreSQL
// User row (with unique email/username and default languages), even in local dev
// where Clerk webhooks do not fire.

import { currentUser } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import type { User } from "@/generated/prisma/client";

function sanitizeUsernameBase(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  return cleaned.length >= 2 ? cleaned.slice(0, 24) : "user";
}

async function generateUniqueUsername(
  preferredBase: string,
  clerkId: string
): Promise<string> {
  const base = sanitizeUsernameBase(preferredBase);
  const existing = await prisma.user.findUnique({
    where: { username: base },
    select: { id: true },
  });
  if (!existing) return base;

  const shortSuffix = clerkId.replace(/^user_/, "").slice(-6).toLowerCase();
  const candidate = `${base}_${shortSuffix}`;
  const existing2 = await prisma.user.findUnique({
    where: { username: candidate },
    select: { id: true },
  });
  if (!existing2) return candidate;

  return `${base}_${Date.now().toString(36).slice(-5)}`;
}

async function ensureDefaultLanguages(userId: string): Promise<void> {
  try {
    const existingCount = await prisma.userLanguage.count({
      where: { userId },
    });
    if (existingCount > 0) return;

    await prisma.language.upsert({
      where: { languageCode: "pl" },
      update: {},
      create: {
        languageCode: "pl",
        name: "Polish",
        nativeName: "Polski",
        flagEmoji: "🇵🇱",
      },
    });
    await prisma.language.upsert({
      where: { languageCode: "en" },
      update: {},
      create: {
        languageCode: "en",
        name: "English",
        nativeName: "English",
        flagEmoji: "🇺🇸",
      },
    });

    await prisma.userLanguage.createMany({
      data: [
        {
          userId,
          languageCode: "pl",
          proficiencyLevel: "native",
          isCurrent: false,
        },
        {
          userId,
          languageCode: "en",
          proficiencyLevel: "beginner",
          isCurrent: true,
        },
      ],
      skipDuplicates: true,
    });
  } catch (err) {
    console.error("ensureDefaultLanguages error:", err);
  }
}

export async function ensureDbUser(
  clerkId: string,
  hints?: { email?: string | null; username?: string | null }
): Promise<User> {
  const existing = await prisma.user.findUnique({
    where: { clerkId },
  });

  if (existing) {
    if (existing.deletedAt) {
      return prisma.user.update({
        where: { id: existing.id },
        data: { deletedAt: null, isActive: true, lastLogin: new Date() },
      });
    }
    return existing;
  }

  // Pull profile info from Clerk if hints weren't provided
  let email = hints?.email?.trim() || "";
  let preferredUsername = hints?.username?.trim() || "";

  if (!email || !preferredUsername) {
    try {
      const clerkUser = await currentUser();
      if (clerkUser && clerkUser.id === clerkId) {
        if (!email) {
          email =
            clerkUser.primaryEmailAddress?.emailAddress ||
            clerkUser.emailAddresses[0]?.emailAddress ||
            "";
        }
        if (!preferredUsername) {
          preferredUsername =
            clerkUser.username ||
            clerkUser.firstName ||
            (email ? email.split("@")[0] : "") ||
            "user";
        }
      }
    } catch (err) {
      console.error("Failed to fetch Clerk currentUser in ensureDbUser:", err);
    }
  }

  if (!email) {
    email = `${clerkId}@clerk.local`;
  }

  // If a user already exists with the same email (e.g. re-created Clerk account),
  // link this clerkId to that row instead of crashing on unique email.
  const existingByEmail = await prisma.user.findUnique({
    where: { email },
  });
  if (existingByEmail) {
    const linked = await prisma.user.update({
      where: { id: existingByEmail.id },
      data: {
        clerkId,
        deletedAt: null,
        isActive: true,
        lastLogin: new Date(),
      },
    });
    await ensureDefaultLanguages(linked.id);
    return linked;
  }

  const uniqueUsername = await generateUniqueUsername(
    preferredUsername || email.split("@")[0] || "user",
    clerkId
  );

  try {
    const created = await prisma.user.create({
      data: {
        clerkId,
        email,
        username: uniqueUsername,
        lastLogin: new Date(),
        isActive: true,
      },
    });
    await ensureDefaultLanguages(created.id);
    return created;
  } catch (err) {
    // Handle race condition where two parallel requests create the same user
    const raced = await prisma.user.findUnique({ where: { clerkId } });
    if (raced) return raced;
    throw err;
  }
}
