// lib/replicate.ts
// Replicate HTTP client using exact OpenAPI schemas for:
// - Text:  openai/gpt-4.1-mini       (https://replicate.com/openai/gpt-4.1-mini/api)
// - Image: prunaai/flux-fast         (https://replicate.com/prunaai/flux-fast/api)
// - TTS:   minimax/speech-2.8-turbo   (https://replicate.com/minimax/speech-2.8-turbo/api)

export const REPLICATE_TEXT_MODEL = "openai/gpt-4.1-mini";
export const REPLICATE_IMAGE_MODEL = "prunaai/flux-fast";
export const REPLICATE_TTS_MODEL = "minimax/speech-2.8-turbo";

const REPLICATE_API_BASE = "https://api.replicate.com/v1";

interface ReplicatePrediction<TOutput = unknown> {
  id: string;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output: TOutput | null;
  error: string | null;
  urls?: {
    get?: string;
    cancel?: string;
  };
}

export interface Gpt41MiniInput {
  prompt?: string;
  system_prompt?: string;
  messages?: Array<Record<string, unknown>>;
  image_input?: string[];
  temperature?: number;
  max_completion_tokens?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
}

export interface FluxFastInput {
  prompt: string;
  speed_mode?:
    | "Lightly Juiced 🍊 (more consistent)"
    | "Juiced 🔥 (default)"
    | "Extra Juiced 🔥 (more speed)"
    | "Blink of an eye 👁️";
  num_inference_steps?: number;
  guidance?: number;
  seed?: number | null;
  aspect_ratio?:
    | "1:1"
    | "16:9"
    | "21:9"
    | "3:2"
    | "2:3"
    | "4:5"
    | "5:4"
    | "3:4"
    | "4:3"
    | "9:16"
    | "9:21";
  image_size?: number;
  output_format?: "png" | "jpg" | "webp";
  output_quality?: number;
  enable_safety_filter?: boolean;
}

export interface MinimaxSpeech28TurboInput {
  text: string;
  voice_id?: string;
  speed?: number;
  volume?: number;
  pitch?: number;
  emotion?:
    | "auto"
    | "happy"
    | "sad"
    | "angry"
    | "fearful"
    | "disgusted"
    | "surprised"
    | "calm"
    | "fluent"
    | "neutral";
  english_normalization?: boolean;
  sample_rate?: 8000 | 16000 | 22050 | 24000 | 32000 | 44100;
  bitrate?: 32000 | 64000 | 128000 | 256000;
  channel?: "mono" | "stereo";
  language_boost?: string;
  audio_format?: "mp3" | "wav" | "flac" | "pcm";
}

export function hasReplicateApiToken(): boolean {
  return Boolean(process.env.REPLICATE_API_TOKEN);
}

function getReplicateApiToken(): string {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) {
    throw new Error("Missing REPLICATE_API_TOKEN in environment variables");
  }
  return token;
}

export async function mapWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;
  let nextIndex = 0;
  const workerCount = Math.max(1, Math.min(limit, items.length));
  const runners = Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++;
      await worker(items[currentIndex], currentIndex);
    }
  });
  await Promise.all(runners);
}

export async function runReplicatePrediction<TOutput = unknown>(
  model: string,
  input: object,
  options?: {
    waitSeconds?: number;
    pollIntervalMs?: number;
    maxWaitMs?: number;
  }
): Promise<TOutput> {
  const token = getReplicateApiToken();
  const waitSeconds = Math.min(60, Math.max(1, options?.waitSeconds ?? 60));
  const pollIntervalMs = options?.pollIntervalMs ?? 1500;
  const maxWaitMs = options?.maxWaitMs ?? 120_000;

  const createResponse = await fetch(
    `${REPLICATE_API_BASE}/models/${model}/predictions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: `wait=${waitSeconds}`,
      },
      body: JSON.stringify({ input }),
    }
  );

  if (!createResponse.ok) {
    const errorText = await createResponse.text();
    throw new Error(
      `Replicate API error (${model}): HTTP ${createResponse.status} - ${errorText}`
    );
  }

  let prediction = (await createResponse.json()) as ReplicatePrediction<TOutput>;
  const deadline = Date.now() + maxWaitMs;

  while (
    (prediction.status === "starting" || prediction.status === "processing") &&
    prediction.urls?.get &&
    Date.now() < deadline
  ) {
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    const pollResponse = await fetch(prediction.urls.get, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!pollResponse.ok) {
      const errorText = await pollResponse.text();
      throw new Error(
        `Replicate poll error (${model}): HTTP ${pollResponse.status} - ${errorText}`
      );
    }

    prediction = (await pollResponse.json()) as ReplicatePrediction<TOutput>;
  }

  if (prediction.status !== "succeeded") {
    throw new Error(
      `Replicate prediction did not succeed (${model}): status=${prediction.status}, error=${prediction.error ?? "none"}`
    );
  }

  if (prediction.output === null || prediction.output === undefined) {
    throw new Error(`Replicate prediction returned empty output (${model})`);
  }

  return prediction.output;
}

/**
 * Calls openai/gpt-4.1-mini on Replicate and concatenates its string[] output.
 */
export async function runReplicateText(input: Gpt41MiniInput): Promise<string> {
  const output = await runReplicatePrediction<string[] | string>(
    REPLICATE_TEXT_MODEL,
    input
  );

  if (Array.isArray(output)) {
    return output.join("");
  }
  return typeof output === "string" ? output : "";
}

/**
 * Calls prunaai/flux-fast on Replicate and returns the generated image URI.
 */
export async function runReplicateImage(input: FluxFastInput): Promise<string | null> {
  const output = await runReplicatePrediction<string | string[]>(
    REPLICATE_IMAGE_MODEL,
    input
  );

  if (typeof output === "string" && output.length > 0) {
    return output;
  }
  if (Array.isArray(output) && typeof output[0] === "string" && output[0].length > 0) {
    return output[0];
  }
  return null;
}

const MINIMAX_LANGUAGE_BOOST_MAP: Record<string, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  nl: "Dutch",
  pl: "Polish",
  cs: "Czech",
  sk: "Slovak",
  uk: "Ukrainian",
  ru: "Russian",
  sv: "Swedish",
  no: "Norwegian",
  da: "Danish",
  fi: "Finnish",
  hu: "Hungarian",
  ro: "Romanian",
  bg: "Bulgarian",
  hr: "Croatian",
  sl: "Slovenian",
  el: "Greek",
  tr: "Turkish",
  ar: "Arabic",
  he: "Hebrew",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
  th: "Thai",
  vi: "Vietnamese",
  id: "Indonesian",
  ms: "Malay",
  hi: "Hindi",
  tl: "Filipino",
};

/**
 * Maps a language code or locale (e.g. "es", "es-ES") to a valid MiniMax
 * `language_boost` enum value, defaulting to "Automatic" for all other languages.
 */
export function resolveMinimaxLanguageBoost(lang?: string | null): string {
  if (!lang) return "Automatic";
  const base = lang.trim().toLowerCase().split(/[-_]/)[0];
  return MINIMAX_LANGUAGE_BOOST_MAP[base] ?? "Automatic";
}

/**
 * Calls minimax/speech-2.8-turbo on Replicate and returns the generated audio URI.
 */
export async function runReplicateTTS(
  input: MinimaxSpeech28TurboInput
): Promise<string | null> {
  const output = await runReplicatePrediction<string | string[]>(
    REPLICATE_TTS_MODEL,
    input,
    { waitSeconds: 60, pollIntervalMs: 1000, maxWaitMs: 90_000 }
  );

  if (typeof output === "string" && output.length > 0) {
    return output;
  }
  if (Array.isArray(output) && typeof output[0] === "string" && output[0].length > 0) {
    return output[0];
  }
  return null;
}

/**
 * Extracts and parses a JSON object from model text output (handles optional markdown fences).
 */
export function parseJsonFromModelText<T>(rawText: string): T {
  const trimmed = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error("Could not parse JSON object from Replicate model output");
  }
}
