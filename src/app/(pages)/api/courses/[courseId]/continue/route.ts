// app/api/courses/[courseId]/continue/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import prisma from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";
import {
  hasReplicateApiToken,
  mapWithConcurrency,
  parseJsonFromModelText,
  runReplicateImage,
  runReplicateText,
} from "@/lib/replicate";
import {
  PHRASES_SYSTEM_PROMPT,
  buildCourseContinuationPrompt,
  buildPhraseImagePrompt,
} from "@/prompts";

interface GeneratedPhraseItem {
  source_text: string;
  target_text: string;
  phonetic_transcription?: string;
  context?: string;
  topic_label?: string;
  image_prompt?: string;
}

interface PhrasesResponse {
  phrases: GeneratedPhraseItem[];
}

function extensionFromContentType(
  contentType: string | null,
  fallback = "png"
): string {
  const mime = contentType?.split(";")[0]?.trim().toLowerCase();
  if (mime === "image/jpeg" || mime === "image/jpg") return "jpg";
  if (mime === "image/webp") return "webp";
  if (mime === "image/png") return "png";
  return fallback;
}

async function generateAndSaveImage(prompt: string): Promise<string | null> {
  try {
    const imageUrl = await runReplicateImage({
      prompt,
      aspect_ratio: "1:1",
      output_format: "png",
      image_size: 1024,
      speed_mode: "Extra Juiced 🔥 (more speed)",
    });

    if (!imageUrl) return null;

    const response = await fetch(imageUrl);
    if (!response.ok) return null;

    const contentType = response.headers.get("content-type");
    if (contentType && !contentType.startsWith("image/")) return null;

    const ext = extensionFromContentType(contentType, "png");
    const buffer = Buffer.from(await response.arrayBuffer());
    const uploadDir = join(process.cwd(), "public", "uploads", "images");
    await mkdir(uploadDir, { recursive: true });

    const fileName = `phrase_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 10)}.${ext}`;
    await writeFile(join(uploadDir, fileName), buffer);

    return `/uploads/images/${fileName}`;
  } catch (err) {
    console.error("Error generating continuation image:", err);
    return null;
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;

  try {
    if (!hasReplicateApiToken()) {
      return NextResponse.json(
        { error: "Brak REPLICATE_API_TOKEN w konfiguracji serwera" },
        { status: 500 }
      );
    }

    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(userId);

    const body = (await request.json()) as {
      topic?: unknown;
      proficiency_level?: unknown;
      count?: unknown;
    };

    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const proficiencyLevel =
      typeof body.proficiency_level === "string" && body.proficiency_level.trim()
        ? body.proficiency_level.trim()
        : "intermediate";
    const rawCount = Number(body.count);
    const count = Number.isFinite(rawCount)
      ? Math.min(25, Math.max(5, Math.round(rawCount)))
      : 10;

    if (!topic) {
      return NextResponse.json(
        { error: "Podaj temat nowych zwrotów." },
        { status: 400 }
      );
    }

    const course = await prisma.course.findFirst({
      where: { id: courseId, userId: user.id },
      include: {
        phrases: {
          orderBy: { order: "asc" },
          include: { phrase: true },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const nativeLangRecord = await prisma.userLanguage.findFirst({
      where: { userId: user.id, proficiencyLevel: "native" },
      select: { languageCode: true },
    });
    const sourceLang = nativeLangRecord?.languageCode || "pl";

    const targetLang = course.phrases[0]?.phrase.languageCode || "en";
    const existingTargets = course.phrases.map((cp) => cp.phrase.translatedText);
    const existingSet = new Set(
      existingTargets.map((t) => t.trim().toLowerCase())
    );
    const maxOrder = course.phrases.reduce(
      (max, cp) => Math.max(max, cp.order),
      0
    );

    const prompt = buildCourseContinuationPrompt({
      source_lang: sourceLang,
      target_lang: targetLang,
      proficiency_level: proficiencyLevel,
      topic,
      count,
      existing_phrases: existingTargets,
    });

    const content = await runReplicateText({
      system_prompt: PHRASES_SYSTEM_PROMPT,
      prompt,
      temperature: 0.3,
      max_completion_tokens: 4096,
      top_p: 0.85,
    });

    const parsed = parseJsonFromModelText<PhrasesResponse>(content);
    if (!parsed?.phrases || !Array.isArray(parsed.phrases)) {
      return NextResponse.json(
        { error: "Model AI zwrócił nieprawidłowy format odpowiedzi." },
        { status: 500 }
      );
    }

    // Filter out any accidental duplicates
    const uniqueNewPhrases: GeneratedPhraseItem[] = [];
    for (const item of parsed.phrases) {
      if (!item?.source_text?.trim() || !item?.target_text?.trim()) continue;
      const key = item.target_text.trim().toLowerCase();
      if (existingSet.has(key)) continue;
      existingSet.add(key);
      uniqueNewPhrases.push(item);
      if (uniqueNewPhrases.length >= count) break;
    }

    if (uniqueNewPhrases.length === 0) {
      return NextResponse.json(
        { error: "Nie udało się wygenerować nowych unikalnych zwrotów." },
        { status: 500 }
      );
    }

    // Generate illustrations with concurrency limit 3
    const imageUrls: Array<string | null> = new Array(
      uniqueNewPhrases.length
    ).fill(null);

    await mapWithConcurrency(uniqueNewPhrases, 3, async (phrase, idx) => {
      const imgPrompt = buildPhraseImagePrompt({
        target_text: phrase.target_text,
        context: phrase.context,
        topic_label: phrase.topic_label || topic,
        image_prompt: phrase.image_prompt,
      });
      imageUrls[idx] = await generateAndSaveImage(imgPrompt);
    });

    const userRequest = await prisma.userRequest.create({
      data: {
        userId: user.id,
        requestText: `Kontynuacja kursu "${course.title}" — temat: ${topic}, poziom: ${proficiencyLevel}, liczba: ${uniqueNewPhrases.length}`,
        context: JSON.stringify({
          courseId: course.id,
          topic,
          proficiency_level: proficiencyLevel,
          count: uniqueNewPhrases.length,
        }),
      },
    });

    const createdPhrases = [];
    for (let i = 0; i < uniqueNewPhrases.length; i++) {
      const p = uniqueNewPhrases[i];
      const saved = await prisma.generatedPhrase.create({
        data: {
          requestId: userRequest.id,
          userId: user.id,
          languageCode: targetLang,
          phraseText: p.source_text.trim(),
          translatedText: p.target_text.trim(),
          phoneticTranscription: p.phonetic_transcription?.trim() || null,
          audioUrl: null,
          imageUrl: imageUrls[i],
          context: p.context?.trim() || null,
          topicLabel: p.topic_label?.trim() || topic.slice(0, 24),
        },
      });

      await prisma.coursePhrase.create({
        data: {
          courseId: course.id,
          phraseId: saved.id,
          order: maxOrder + i + 1,
        },
      });

      createdPhrases.push({
        phrase_id: saved.id,
        phrase_text: saved.phraseText,
        translated_text: saved.translatedText,
        phonetic_transcription: saved.phoneticTranscription,
        language_code: saved.languageCode,
        audio_url: saved.audioUrl,
        image_url: saved.imageUrl,
        context: saved.context,
        topic_label: saved.topicLabel,
        practiced: false,
        correct: false,
      });
    }

    await prisma.course.update({
      where: { id: course.id },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      addedCount: createdPhrases.length,
      phrases: createdPhrases,
    });
  } catch (error) {
    console.error("Error generating course continuation:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Nie udało się wygenerować kontynuacji kursu",
      },
      { status: 500 }
    );
  }
}
