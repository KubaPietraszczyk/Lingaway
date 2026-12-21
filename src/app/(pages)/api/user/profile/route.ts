import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";
import { findLanguage } from "@/lib/languages";
import { deleteUploadFile } from "@/lib/storageCleanup";

const VALID_LEVELS = new Set([
  "beginner",
  "elementary",
  "intermediate",
  "upper-intermediate",
  "advanced",
  "proficiency",
]);

async function ensureLanguageRecord(code: string) {
  const def = findLanguage(code);
  const langCode = def?.code ?? code.toLowerCase();
  await prisma.language.upsert({
    where: { languageCode: langCode },
    update: {},
    create: {
      languageCode: langCode,
      name: def?.englishName ?? langCode.toUpperCase(),
      nativeName: def?.nativeName ?? langCode.toUpperCase(),
      flagEmoji: def?.flagEmoji ?? null,
    },
  });
  return langCode;
}

export async function GET() {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    const [userLanguages, latestFlight] = await Promise.all([
      prisma.userLanguage.findMany({
        where: { userId: user.id },
      }),
      prisma.flight.findFirst({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    const nativeLang = userLanguages.find(
      (ul) => ul.proficiencyLevel === "native"
    );
    const currentLang =
      userLanguages.find((ul) => ul.isCurrent) ??
      userLanguages.find((ul) => ul.proficiencyLevel !== "native");

    return NextResponse.json({
      id: user.id,
      email: user.email,
      username: user.username,
      profilePicture: user.profilePicture,
      createdAt: user.createdAt.toISOString(),
      nativeLanguageCode: nativeLang?.languageCode ?? "pl",
      learningLanguageCode: currentLang?.languageCode ?? "en",
      proficiencyLevel:
        currentLang?.proficiencyLevel &&
        VALID_LEVELS.has(currentLang.proficiencyLevel)
          ? currentLang.proficiencyLevel
          : "beginner",
      trip: latestFlight
        ? {
            id: latestFlight.id,
            destinationLanguageCode: latestFlight.destinationLanguageCode,
            departureDate: latestFlight.departureDate
              .toISOString()
              .slice(0, 10),
            returnDate: latestFlight.returnDate
              ? latestFlight.returnDate.toISOString().slice(0, 10)
              : "",
          }
        : null,
    });
  } catch (error) {
    console.error("GET /api/user/profile error:", error);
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

    const body = (await request.json()) as {
      username?: unknown;
      removeProfilePicture?: unknown;
      nativeLanguageCode?: unknown;
      learningLanguageCode?: unknown;
      proficiencyLevel?: unknown;
      trip?: {
        destinationLanguageCode?: string;
        departureDate?: string;
        returnDate?: string;
      } | null;
    };

    const userUpdateData: {
      username?: string;
      profilePicture?: string | null;
      updatedAt: Date;
    } = { updatedAt: new Date() };

    if (typeof body.username === "string") {
      const trimmed = body.username.trim();
      if (trimmed.length < 2 || trimmed.length > 30) {
        return NextResponse.json(
          { error: "Nazwa użytkownika musi mieć od 2 do 30 znaków." },
          { status: 400 }
        );
      }

      if (trimmed !== user.username) {
        const taken = await prisma.user.findUnique({
          where: { username: trimmed },
          select: { id: true },
        });
        if (taken && taken.id !== user.id) {
          return NextResponse.json(
            { error: "Ta nazwa użytkownika jest już zajęta." },
            { status: 409 }
          );
        }
        userUpdateData.username = trimmed;
      }
    }

    const previousPicture = user.profilePicture;

    if (body.removeProfilePicture === true) {
      userUpdateData.profilePicture = null;
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: userUpdateData,
      select: {
        id: true,
        email: true,
        username: true,
        profilePicture: true,
        createdAt: true,
      },
    });

    if (body.removeProfilePicture === true && previousPicture) {
      void deleteUploadFile(previousPicture);
    }

    // Update UserLanguage preferences if provided
    const nativeCodeRaw =
      typeof body.nativeLanguageCode === "string"
        ? body.nativeLanguageCode.trim()
        : null;
    const learningCodeRaw =
      typeof body.learningLanguageCode === "string"
        ? body.learningLanguageCode.trim()
        : null;
    const levelRaw =
      typeof body.proficiencyLevel === "string" &&
      VALID_LEVELS.has(body.proficiencyLevel.trim())
        ? body.proficiencyLevel.trim()
        : "beginner";

    if (nativeCodeRaw || learningCodeRaw) {
      const nativeCode = nativeCodeRaw
        ? await ensureLanguageRecord(nativeCodeRaw)
        : null;
      const learningCode = learningCodeRaw
        ? await ensureLanguageRecord(learningCodeRaw)
        : null;

      await prisma.$transaction(async (tx) => {
        if (nativeCode) {
          await tx.userLanguage.deleteMany({
            where: { userId: user.id, proficiencyLevel: "native" },
          });
          await tx.userLanguage.upsert({
            where: {
              userId_languageCode: {
                userId: user.id,
                languageCode: nativeCode,
              },
            },
            update: {
              proficiencyLevel: "native",
              isCurrent: false,
            },
            create: {
              userId: user.id,
              languageCode: nativeCode,
              proficiencyLevel: "native",
              isCurrent: false,
            },
          });
        }

        if (learningCode && learningCode !== nativeCode) {
          await tx.userLanguage.updateMany({
            where: { userId: user.id, isCurrent: true },
            data: { isCurrent: false },
          });
          await tx.userLanguage.upsert({
            where: {
              userId_languageCode: {
                userId: user.id,
                languageCode: learningCode,
              },
            },
            update: {
              proficiencyLevel: levelRaw,
              isCurrent: true,
            },
            create: {
              userId: user.id,
              languageCode: learningCode,
              proficiencyLevel: levelRaw,
              isCurrent: true,
            },
          });
        }
      });
    }

    // Update or clear planned trip in Flight table
    if (body.trip === null) {
      await prisma.flight.deleteMany({ where: { userId: user.id } });
    } else if (body.trip && typeof body.trip === "object") {
      const destCode = body.trip.destinationLanguageCode?.trim();
      const depStr = body.trip.departureDate?.trim();
      const retStr = body.trip.returnDate?.trim();

      if (destCode && depStr) {
        const departureDate = new Date(`${depStr}T00:00:00.000Z`);
        const returnDate = retStr ? new Date(`${retStr}T00:00:00.000Z`) : null;

        if (!Number.isNaN(departureDate.getTime())) {
          const existingFlight = await prisma.flight.findFirst({
            where: { userId: user.id },
            orderBy: { updatedAt: "desc" },
          });

          if (existingFlight) {
            await prisma.flight.update({
              where: { id: existingFlight.id },
              data: {
                destinationLanguageCode: destCode,
                departureDate,
                returnDate:
                  returnDate && !Number.isNaN(returnDate.getTime())
                    ? returnDate
                    : null,
              },
            });
          } else {
            await prisma.flight.create({
              data: {
                userId: user.id,
                destinationLanguageCode: destCode,
                departureDate,
                returnDate:
                  returnDate && !Number.isNaN(returnDate.getTime())
                    ? returnDate
                    : null,
              },
            });
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      user: updatedUser,
    });
  } catch (error) {
    console.error("PATCH /api/user/profile error:", error);
    return NextResponse.json(
      { error: "Nie udało się zapisać ustawień profilu." },
      { status: 500 }
    );
  }
}
