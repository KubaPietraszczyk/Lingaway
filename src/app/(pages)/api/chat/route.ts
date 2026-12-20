// app/api/chat/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import prisma from '@/lib/prisma';
import { ensureDbUser } from '@/lib/ensureUser';
import {
  REPLICATE_TEXT_MODEL,
  hasReplicateApiToken,
  parseJsonFromModelText,
  runReplicateText,
} from '@/lib/replicate';
import { buildChatSystemPrompt } from '@/prompts';

// Types
interface ChatRequest {
  message: string;
  context?: string;
}

interface UserProfile {
  target_language: string;
  target_language_code: string;
  native_language: string;
  native_language_code: string;
  learning_level: string;
}

interface AIResponse {
  message: string;
  corrections?: string[] | null;
  suggestions?: string[] | null;
  difficulty_level: string;
  encouragement?: string | null;
}

export async function POST(request: NextRequest) {
  try {
    console.log('Chat API called');

    // Check authentication with Clerk
    const { userId: clerkUserId } = await auth();

    if (!clerkUserId) {
      console.log('No user ID from Clerk');
      return NextResponse.json(
        { error: 'Unauthorized - please log in' },
        { status: 401 }
      );
    }

    console.log('Clerk user ID:', clerkUserId);

    // Parse request body
    let body: ChatRequest;
    try {
      body = await request.json();
    } catch (error: unknown) {
      console.error('Failed to parse request body:', error);
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    if (!body.message || !body.message.trim()) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const userMessage = body.message.trim();

    console.log('Message:', userMessage);

    // Try to get user from database, if not found, use defaults
    let user = null;
    let userProfile: UserProfile;

    try {
      await ensureDbUser(clerkUserId);
      user = await prisma.user.findUnique({
        where: { clerkId: clerkUserId },
        include: {
          languages: true,
        },
      });

      console.log('User found in DB:', !!user);

      if (user && user.languages.length > 0) {
        const currentLanguage = user.languages.find(
          (ul: { isCurrent: boolean; languageCode: string }) => ul.isCurrent
        );
        const nativeLanguage = user.languages.find(
          (ul: { proficiencyLevel: string | null; languageCode: string }) =>
            ul.proficiencyLevel === 'native'
        );

        const targetLanguageDetails = currentLanguage
          ? await prisma.language.findUnique({
              where: { languageCode: currentLanguage.languageCode },
            })
          : null;

        const nativeLanguageDetails = nativeLanguage
          ? await prisma.language.findUnique({
              where: { languageCode: nativeLanguage.languageCode },
            })
          : null;

        userProfile = {
          target_language: targetLanguageDetails?.name || 'English',
          target_language_code: currentLanguage?.languageCode || 'en',
          native_language: nativeLanguageDetails?.name || 'Polish',
          native_language_code: nativeLanguage?.languageCode || 'pl',
          learning_level: currentLanguage?.proficiencyLevel || 'beginner',
        };
      } else {
        userProfile = {
          target_language: 'English',
          target_language_code: 'en',
          native_language: 'Polish',
          native_language_code: 'pl',
          learning_level: 'beginner',
        };
      }
    } catch (dbError) {
      console.error('Database error (using defaults):', dbError);
      userProfile = {
        target_language: 'English',
        target_language_code: 'en',
        native_language: 'Polish',
        native_language_code: 'pl',
        learning_level: 'beginner',
      };
    }

    console.log('User profile:', userProfile);

    // Generate AI response
    const aiResponse = await generateLanguageLearningResponse(
      userMessage,
      userProfile
    );

    // Try to save chat history, but don't fail if it doesn't work
    if (user) {
      try {
        await prisma.chatHistory.create({
          data: {
            userId: user.id,
            message: userMessage,
            isUser: true,
          },
        });

        await prisma.chatHistory.create({
          data: {
            userId: user.id,
            message: aiResponse.message,
            isUser: false,
          },
        });
      } catch (historyError) {
        console.error('Failed to save chat history:', historyError);
      }
    }

    return NextResponse.json(aiResponse);
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Przepraszam, wystąpił błąd serwera. Spróbuj ponownie za chwilę.',
        details: process.env.NODE_ENV === 'development' ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}

async function generateLanguageLearningResponse(
  message: string,
  userProfile: UserProfile
): Promise<AIResponse> {
  const systemPrompt = buildChatSystemPrompt(userProfile);

  return await callReplicateChatAPI(systemPrompt, message);
}

async function callReplicateChatAPI(
  systemPrompt: string,
  userMessage: string
): Promise<AIResponse> {
  if (!hasReplicateApiToken()) {
    console.error('REPLICATE_API_TOKEN not found in environment variables');
    return getFallbackResponse();
  }

  try {
    console.log(`Calling Replicate API (${REPLICATE_TEXT_MODEL})...`);

    const aiContent = await runReplicateText({
      system_prompt: systemPrompt,
      prompt: userMessage,
      temperature: 0.3,
      max_completion_tokens: 1500,
      top_p: 0.8,
    });

    if (!aiContent.trim()) {
      console.error('Replicate API returned empty response');
      return getFallbackResponse();
    }

    let parsedResponse: AIResponse;
    try {
      parsedResponse = parseJsonFromModelText<AIResponse>(aiContent);
    } catch (error: unknown) {
      console.error('Failed to parse Replicate response JSON:', aiContent, error);
      return getFallbackResponse();
    }

    if (!parsedResponse.message) {
      console.error('Invalid Replicate response structure:', parsedResponse);
      return getFallbackResponse();
    }

    console.log('Replicate API success');

    return {
      message: parsedResponse.message,
      corrections:
        Array.isArray(parsedResponse.corrections) && parsedResponse.corrections.length > 0
          ? parsedResponse.corrections
          : null,
      suggestions:
        Array.isArray(parsedResponse.suggestions) && parsedResponse.suggestions.length > 0
          ? parsedResponse.suggestions
          : null,
      difficulty_level: parsedResponse.difficulty_level || 'beginner',
      encouragement: parsedResponse.encouragement || null,
    };
  } catch (error: unknown) {
    console.error('Replicate API error:', error);
    return getFallbackResponse();
  }
}

function getFallbackResponse(): AIResponse {
  return {
    message:
      'Cześć! Jestem Twoim asystentem AI do nauki języka. Mogę pomóc Ci w tłumaczeniu, gramatyce i konwersacji. W czym mogę Ci pomóc?',
    corrections: null,
    suggestions: ['Hello, how are you?', 'Can you help me?', 'Thank you very much'],
    difficulty_level: 'beginner',
    encouragement: 'Świetnie, że chcesz uczyć się języka! Każda rozmowa to krok do przodu.',
  };
}
