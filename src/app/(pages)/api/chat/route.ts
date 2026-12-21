// app/api/chat/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { ensureDbUser } from "@/lib/ensureUser";
import {
  REPLICATE_TEXT_MODEL,
  hasReplicateApiToken,
  parseJsonFromModelText,
  runReplicateText,
} from "@/lib/replicate";
import { buildChatSystemPrompt } from "@/prompts";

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

interface HistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export async function GET() {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);

    const rows = await prisma.chatHistory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const messages = rows.reverse().map((row) => ({
      id: row.id,
      type: row.isUser ? "user" : "ai",
      content: row.message,
      timestamp: row.createdAt.toISOString(),
    }));

    return NextResponse.json({ messages });
  } catch (error) {
    console.error("GET /api/chat error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await ensureDbUser(clerkUserId);
    await prisma.chatHistory.deleteMany({
      where: { userId: user.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/chat error:", error);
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
      return NextResponse.json(
        { error: "Unauthorized - please log in" },
        { status: 401 }
      );
    }

    let body: ChatRequest;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    if (!body.message || !body.message.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const userMessage = body.message.trim();

    let user = null;
    let userProfile: UserProfile = {
      target_language: "English",
      target_language_code: "en",
      native_language: "Polish",
      native_language_code: "pl",
      learning_level: "beginner",
    };
    let recentHistory: HistoryTurn[] = [];

    try {
      const dbUser = await ensureDbUser(clerkUserId);
      user = await prisma.user.findUnique({
        where: { id: dbUser.id },
        include: { languages: true },
      });

      if (user) {
        if (user.languages.length > 0) {
          const currentLanguage = user.languages.find((ul) => ul.isCurrent);
          const nativeLanguage = user.languages.find(
            (ul) => ul.proficiencyLevel === "native"
          );

          const [targetLanguageDetails, nativeLanguageDetails] =
            await Promise.all([
              currentLanguage
                ? prisma.language.findUnique({
                    where: { languageCode: currentLanguage.languageCode },
                  })
                : Promise.resolve(null),
              nativeLanguage
                ? prisma.language.findUnique({
                    where: { languageCode: nativeLanguage.languageCode },
                  })
                : Promise.resolve(null),
            ]);

          userProfile = {
            target_language: targetLanguageDetails?.name || "English",
            target_language_code: currentLanguage?.languageCode || "en",
            native_language: nativeLanguageDetails?.name || "Polish",
            native_language_code: nativeLanguage?.languageCode || "pl",
            learning_level: currentLanguage?.proficiencyLevel || "beginner",
          };
        }

        // Load last 14 turns from ChatHistory so the model remembers previous messages
        const historyRows = await prisma.chatHistory.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 14,
        });

        recentHistory = historyRows.reverse().map((row) => ({
          role: row.isUser ? "user" : "assistant",
          content: row.message,
        }));
      }
    } catch (dbError) {
      console.error("Database error in chat (using defaults):", dbError);
    }

    const aiResponse = await generateLanguageLearningResponse(
      userMessage,
      userProfile,
      recentHistory
    );

    if (user) {
      try {
        await prisma.chatHistory.createMany({
          data: [
            {
              userId: user.id,
              message: userMessage,
              isUser: true,
            },
            {
              userId: user.id,
              message: aiResponse.message,
              isUser: false,
            },
          ],
        });
      } catch (historyError) {
        console.error("Failed to save chat history:", historyError);
      }
    }

    return NextResponse.json(aiResponse);
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message:
          "Przepraszam, wystąpił błąd serwera. Spróbuj ponownie za chwilę.",
        details:
          process.env.NODE_ENV === "development" ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}

async function generateLanguageLearningResponse(
  message: string,
  userProfile: UserProfile,
  history: HistoryTurn[]
): Promise<AIResponse> {
  const systemPrompt = buildChatSystemPrompt(userProfile);
  return await callReplicateChatAPI(systemPrompt, message, history);
}

async function callReplicateChatAPI(
  systemPrompt: string,
  userMessage: string,
  history: HistoryTurn[]
): Promise<AIResponse> {
  if (!hasReplicateApiToken()) {
    console.error("REPLICATE_API_TOKEN not found in environment variables");
    return getFallbackResponse();
  }

  try {
    const formattedPrompt =
      history.length > 0
        ? [
            "RECENT CONVERSATION HISTORY (oldest to newest):",
            ...history.map(
              (turn) =>
                `${turn.role === "user" ? "User" : "Tutor"}: ${turn.content}`
            ),
            "",
            "LATEST USER MESSAGE (reply to this message in its exact language, keeping the conversation history above in mind):",
            userMessage,
          ].join("\n")
        : userMessage;

    const aiContent = await runReplicateText({
      system_prompt: systemPrompt,
      prompt: formattedPrompt,
      temperature: 0.3,
      max_completion_tokens: 1500,
      top_p: 0.8,
    });

    if (!aiContent.trim()) {
      console.error(`Replicate API (${REPLICATE_TEXT_MODEL}) returned empty response`);
      return getFallbackResponse();
    }

    let parsedResponse: AIResponse;
    try {
      parsedResponse = parseJsonFromModelText<AIResponse>(aiContent);
    } catch (error: unknown) {
      console.error("Failed to parse Replicate response JSON, using raw text:", error);
      return {
        message: aiContent.trim(),
        corrections: null,
        suggestions: null,
        difficulty_level: "beginner",
        encouragement: null,
      };
    }

    if (!parsedResponse.message) {
      return getFallbackResponse();
    }

    return {
      message: parsedResponse.message,
      corrections:
        Array.isArray(parsedResponse.corrections) &&
        parsedResponse.corrections.length > 0
          ? parsedResponse.corrections
          : null,
      suggestions:
        Array.isArray(parsedResponse.suggestions) &&
        parsedResponse.suggestions.length > 0
          ? parsedResponse.suggestions
          : null,
      difficulty_level: parsedResponse.difficulty_level || "beginner",
      encouragement: parsedResponse.encouragement || null,
    };
  } catch (error: unknown) {
    console.error("Replicate API error:", error);
    return getFallbackResponse();
  }
}

function getFallbackResponse(): AIResponse {
  return {
    message:
      "Cześć! Jestem Twoim asystentem AI do nauki języka. Mogę pomóc Ci w tłumaczeniu, gramatyce i konwersacji. W czym mogę Ci pomóc?",
    corrections: null,
    suggestions: [
      "Hello, how are you?",
      "Can you help me?",
      "Thank you very much",
    ],
    difficulty_level: "beginner",
    encouragement:
      "Świetnie, że chcesz uczyć się języka! Każda rozmowa to krok do przodu.",
  };
}
