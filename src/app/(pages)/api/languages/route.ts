import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  LANGUAGE_POLISH_MAP,
  SUPPORTED_LANGUAGES,
  findLanguage,
} from "@/lib/languages";

export async function GET() {
  try {
    // Ensure all 40 supported languages exist in the Language table
    await prisma.language.createMany({
      data: SUPPORTED_LANGUAGES.map((lang) => ({
        languageCode: lang.code,
        name: lang.englishName,
        nativeName: lang.nativeName,
        flagEmoji: lang.flagEmoji,
      })),
      skipDuplicates: true,
    });

    const dbLanguages = await prisma.language.findMany({
      select: {
        languageCode: true,
        name: true,
        nativeName: true,
        flagEmoji: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    // Build sorted code -> Polish display name map (merging any extra DB rows)
    const entries: Array<[string, string]> = dbLanguages.map((lang) => {
      const catalogEntry = findLanguage(lang.languageCode);
      return [lang.languageCode, catalogEntry?.polishName ?? lang.name];
    });

    entries.sort(([, a], [, b]) => a.localeCompare(b, "pl"));
    const languageMap = Object.fromEntries(entries);

    return NextResponse.json({
      languages: languageMap,
      fullData: dbLanguages,
    });
  } catch (error) {
    console.error("Error fetching languages from DB (falling back to catalog):", error);
    return NextResponse.json({
      languages: LANGUAGE_POLISH_MAP,
      fullData: SUPPORTED_LANGUAGES.map((lang) => ({
        languageCode: lang.code,
        name: lang.englishName,
        nativeName: lang.nativeName,
        flagEmoji: lang.flagEmoji,
      })),
    });
  }
}
