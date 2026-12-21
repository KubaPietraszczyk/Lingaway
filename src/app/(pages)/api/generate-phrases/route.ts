// app/api/generate-phrases/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensureDbUser } from '@/lib/ensureUser';
import { auth } from '@clerk/nextjs/server';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import {
  hasReplicateApiToken,
  mapWithConcurrency,
  parseJsonFromModelText,
  runReplicateImage,
  runReplicateText,
} from '@/lib/replicate';
import {
  PHRASES_SYSTEM_PROMPT,
  buildCourseBannerPrompt,
  buildPhraseImagePrompt,
  buildPhrasesPrompt,
} from '@/prompts';
import { getEnglishLanguageName, getPolishLanguageName } from '@/lib/languages';

// Types
interface GeneratePhraseRequest {
  source_lang: string;
  target_lang: string;
  proficiency_level: string;
  travel_purpose: string;
  categories?: string[];
  study_time: string;
  course_title?: string;
  course_description?: string;
}

interface Phrase {
  source_text: string;
  target_text: string;
  phonetic_transcription: string;
  context: string;
  topic_label: string;
  image_prompt: string;
}

interface PhrasesResponse {
  phrases: Phrase[];
}

function extensionFromContentType(contentType: string | null, fallback = 'png'): string {
  const mime = contentType?.split(';')[0]?.trim().toLowerCase();
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    default:
      return fallback;
  }
}

async function downloadImageFromUrl(
  url: string
): Promise<{ buffer: Buffer; ext: string } | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Next.js Image Downloader)',
      },
    });

    if (!response.ok) {
      console.error(`HTTP Error downloading image: ${response.status}`);
      return null;
    }

    const contentType = response.headers.get('content-type');
    if (contentType && !contentType.startsWith('image/')) {
      console.error(`Downloaded content is not an image. Content-Type: ${contentType}`);
      return null;
    }

    return {
      buffer: Buffer.from(await response.arrayBuffer()),
      ext: extensionFromContentType(contentType, 'png'),
    };
  } catch (error) {
    console.error('Error downloading image:', error);
    return null;
  }
}

async function generateImage(prompt: string): Promise<string | null> {
  try {
    const imageUrl = await runReplicateImage({
      prompt,
      aspect_ratio: '1:1',
      output_format: 'png',
      image_size: 1024,
      speed_mode: 'Extra Juiced 🔥 (more speed)',
    });

    if (!imageUrl) {
      console.error('No image URI in Replicate response');
      return null;
    }

    const downloaded = await downloadImageFromUrl(imageUrl);
    if (!downloaded) {
      console.error(`Failed to download image from URL: ${imageUrl}`);
      return null;
    }

    return await uploadImageToStorage(downloaded.buffer, downloaded.ext);
  } catch (error) {
    console.error('Error generating image with Replicate:', error);
    return null;
  }
}

async function uploadImageToStorage(buffer: Buffer, ext = 'png'): Promise<string | null> {
  try {
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'images');

    await mkdir(uploadDir, { recursive: true });

    const fileName = `phrase_${Date.now()}_${Math.random().toString(36).substring(2, 11)}.${ext}`;
    const filePath = join(uploadDir, fileName);

    await writeFile(filePath, buffer);

    return `/uploads/images/${fileName}`;
  } catch (error) {
    console.error('Error uploading image:', error);
    return null;
  }
}

async function generateCourseBanner(
  courseId: string,
  targetLang: string,
  travelPurpose: string
): Promise<string | null> {
  try {
    const prompt = buildCourseBannerPrompt({
      target_lang: targetLang,
      travel_purpose: travelPurpose,
    });
    const imageUrl = await runReplicateImage({
      prompt,
      aspect_ratio: '16:9',
      output_format: 'png',
      image_size: 1024,
      speed_mode: 'Extra Juiced 🔥 (more speed)',
    });
    if (!imageUrl) return null;

    const downloaded = await downloadImageFromUrl(imageUrl);
    if (!downloaded) return null;

    const bannerDir = join(process.cwd(), 'public', 'uploads', 'banners');
    await mkdir(bannerDir, { recursive: true });
    const fileName = `course_${courseId}.png`;
    await writeFile(join(bannerDir, fileName), downloaded.buffer);
    return `/uploads/banners/${fileName}`;
  } catch (err) {
    console.error('Error generating course banner:', err);
    return null;
  }
}

async function generatePhrasesWithReplicate(
  input: GeneratePhraseRequest
): Promise<PhrasesResponse | null> {
  const prompt = buildPhrasesPrompt(input);

  try {
    const content = await runReplicateText({
      system_prompt: PHRASES_SYSTEM_PROMPT,
      prompt,
      temperature: 0.2,
      max_completion_tokens: 4096,
      top_p: 0.8,
    });

    if (!content.trim()) {
      console.error('No content in Replicate API response');
      return null;
    }

    const phrasesJson = parseJsonFromModelText<PhrasesResponse>(content);

    if (!phrasesJson?.phrases || !Array.isArray(phrasesJson.phrases)) {
      console.error('Invalid JSON structure from Replicate API');
      return null;
    }

    return phrasesJson;
  } catch (error) {
    console.error('Error calling Replicate API:', error);
    return null;
  }
}

const LEVEL_LABELS_PL: Record<string, string> = {
  beginner: 'A1 (początkujący)',
  elementary: 'A2 (podstawowy)',
  intermediate: 'B1 (średniozaawansowany)',
  'upper-intermediate': 'B2 (wyższy średniozaawansowany)',
  advanced: 'C1 (zaawansowany)',
  proficiency: 'C2 (biegły)',
};

const LEVEL_LABELS_EN: Record<string, string> = {
  beginner: 'A1 (Beginner)',
  elementary: 'A2 (Elementary)',
  intermediate: 'B1 (Intermediate)',
  'upper-intermediate': 'B2 (Upper-Intermediate)',
  advanced: 'C1 (Advanced)',
  proficiency: 'C2 (Proficiency)',
};

function formatPurposeTitle(input: GeneratePhraseRequest): string {
  const list =
    Array.isArray(input.categories) && input.categories.length > 0
      ? input.categories
      : input.travel_purpose
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

  if (list.length <= 2) return list.join(', ') || input.travel_purpose;
  return `${list.slice(0, 2).join(', ')} +${list.length - 2}`;
}

function generateCourseMetadata(input: GeneratePhraseRequest): {
  title: string;
  description: string;
} {
  const isPolishSource = input.source_lang.trim().toLowerCase().startsWith('pl');
  const hours = Number(input.study_time);
  const shortPurpose = formatPurposeTitle(input);

  if (isPolishSource) {
    const sourceLang = getPolishLanguageName(input.source_lang);
    const targetLang = getPolishLanguageName(input.target_lang);
    const levelLabel = LEVEL_LABELS_PL[input.proficiency_level] || input.proficiency_level;
    const timeText =
      Number.isFinite(hours) && hours > 0
        ? hours < 1
          ? `${Math.round(hours * 60)} min`
          : `${hours} godz.`
        : `${input.study_time}`;

    return {
      title: input.course_title || `${sourceLang} → ${targetLang} • ${shortPurpose}`,
      description:
        input.course_description ||
        `Najważniejsze zwroty (${targetLang}) — ${input.travel_purpose.toLowerCase()}, poziom ${levelLabel}. Czas nauki: ${timeText}.`,
    };
  }

  const sourceLang = getEnglishLanguageName(input.source_lang);
  const targetLang = getEnglishLanguageName(input.target_lang);
  const levelLabel = LEVEL_LABELS_EN[input.proficiency_level] || input.proficiency_level;
  const timeText =
    Number.isFinite(hours) && hours > 0
      ? hours < 1
        ? `${Math.round(hours * 60)} min`
        : `${hours} hr`
      : `${input.study_time}`;

  return {
    title: input.course_title || `${sourceLang} → ${targetLang} • ${shortPurpose}`,
    description:
      input.course_description ||
      `Essential ${targetLang} phrases — ${input.travel_purpose.toLowerCase()}, level ${levelLabel}. Study time: ${timeText}.`,
  };
}

export async function POST(request: NextRequest) {
  try {
    if (!hasReplicateApiToken()) {
      return NextResponse.json(
        { success: false, error: 'Missing REPLICATE_API_TOKEN in environment variables' },
        { status: 500 }
      );
    }

    // Get user session from Clerk
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body: GeneratePhraseRequest = await request.json();

    // Validate required fields
    const required = [
      'source_lang',
      'target_lang',
      'proficiency_level',
      'travel_purpose',
      'study_time',
    ];
    const missing = required.filter(
      (field) => !body[field as keyof GeneratePhraseRequest]
    );
    if (missing.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Brakuje pól: ${missing.join(', ')}`,
        },
        { status: 400 }
      );
    }

    // Ensure authenticated Clerk user exists in PostgreSQL
    const user = await ensureDbUser(userId);

    // Generate phrases with Replicate (openai/gpt-4.1-mini)
    const phrasesResponse = await generatePhrasesWithReplicate(body);
    if (!phrasesResponse) {
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to generate phrases',
        },
        { status: 500 }
      );
    }

    // Generate images for each phrase with bounded concurrency (prunaai/flux-fast)
    // Audio playback is handled client-side via Web Speech API (window.speechSynthesis)
    const generatedImages: Record<number, string> = {};

    await mapWithConcurrency(phrasesResponse.phrases, 4, async (phrase, index) => {
      const imageUrl = await generateImage(buildPhraseImagePrompt(phrase));
      if (imageUrl) {
        generatedImages[index] = imageUrl;
      }
    });

    // Save to database using Prisma transaction
    const result = await prisma.$transaction(async (tx) => {
      const courseMetadata = generateCourseMetadata(body);

      const course = await tx.course.create({
        data: {
          userId: user.id,
          title: courseMetadata.title,
          description: courseMetadata.description,
        },
      });

      const userRequest = await tx.userRequest.create({
        data: {
          userId: user.id,
          requestText: `Generowanie wymowy: ${body.source_lang}->${body.target_lang}`,
          context: JSON.stringify({
            travel_purpose: body.travel_purpose,
            proficiency_level: body.proficiency_level,
            course_id: course.id,
          }),
          generatedAt: new Date(),
        },
      });

      const savedPhrases = await Promise.all(
        phrasesResponse.phrases.map(async (phrase, index) => {
          const generatedPhrase = await tx.generatedPhrase.create({
            data: {
              requestId: userRequest.id,
              languageCode: body.target_lang,
              phraseText: phrase.source_text || '',
              translatedText: phrase.target_text || '',
              phoneticTranscription: phrase.phonetic_transcription || '',
              context: phrase.context || '',
              topicLabel: phrase.topic_label || '',
              imageUrl: generatedImages[index] || null,
              audioUrl: null,
              generatedAt: new Date(),
            },
          });

          await tx.coursePhrase.create({
            data: {
              courseId: course.id,
              phraseId: generatedPhrase.id,
              order: index,
            },
          });

          return {
            id: generatedPhrase.id,
            source_text: phrase.source_text,
            target_text: phrase.target_text,
            phonetic_transcription: phrase.phonetic_transcription,
            context: phrase.context,
            topic_label: phrase.topic_label,
            has_image: !!generatedImages[index],
            image_url: generatedImages[index] || null,
            has_audio: false,
            audio_url: null,
          };
        })
      );

      return {
        courseId: course.id,
        courseTitle: course.title,
        courseDescription: course.description,
        requestId: userRequest.id,
        phrases: savedPhrases,
      };
    });

    // Generate panoramic 16:9 course banner (landmarks + flag motif)
    const bannerUrl = await generateCourseBanner(
      result.courseId,
      body.target_lang,
      body.travel_purpose
    );

    return NextResponse.json({
      success: true,
      course_id: result.courseId,
      banner_url: bannerUrl,
      course_title: result.courseTitle,
      course_description: result.courseDescription,
      request_id: result.requestId,
      total_phrases: phrasesResponse.phrases.length,
      generated_images_count: Object.keys(generatedImages).length,
      generated_audio_count: 0,
      phrases: result.phrases,
    });
  } catch (error) {
    console.error('Error in generate-phrases API:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
