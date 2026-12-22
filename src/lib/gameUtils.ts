// Shared utilities for Lingaway language-learning games

import {
  enqueueOfflinePractice,
  loadCourseOffline,
} from "./offlineStore";

export interface GamePhrase {
  phrase_id: string;
  phrase_text: string;
  translated_text: string;
  phonetic_transcription?: string | null;
  language_code?: string | null;
  audio_url?: string | null;
  image_url?: string | null;
  context?: string | null;
  topic_label?: string | null;
  practiced?: boolean;
  correct?: boolean;
  last_practiced_at?: string | null;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Orders phrases for a practice session: unmastered phrases first (shuffled),
 * followed by already mastered phrases (shuffled) so every session feels fresh
 * while prioritizing items that still need practice.
 */
export function orderPhrasesForSession(phrases: readonly GamePhrase[]): GamePhrase[] {
  const unmastered = phrases.filter((p) => !(p.practiced && p.correct));
  const mastered = phrases.filter((p) => Boolean(p.practiced && p.correct));
  return [...shuffleArray(unmastered), ...shuffleArray(mastered)];
}

export function stripDiacritics(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/Ł/g, "L")
    .replace(/ß/g, "ss");
}

export function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?;:"'()¿¡«»„”\-–—…]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface AnswerComparison {
  isCorrect: boolean;
  exactMatch: boolean;
  accentOnlyDiff: boolean;
}

/**
 * Compares user input against expected answer.
 * Accepts diacritic-stripped matches (e.g. "cafe" == "café") while flagging
 * `accentOnlyDiff` so the UI can show a helpful spelling tip.
 */
export function compareAnswer(input: string, expected: string): AnswerComparison {
  const normInput = normalizeForCompare(input);
  const normExpected = normalizeForCompare(expected);

  if (!normInput || !normExpected) {
    return { isCorrect: false, exactMatch: false, accentOnlyDiff: false };
  }

  if (normInput === normExpected) {
    return { isCorrect: true, exactMatch: true, accentOnlyDiff: false };
  }

  if (stripDiacritics(normInput) === stripDiacritics(normExpected)) {
    return { isCorrect: true, exactMatch: false, accentOnlyDiff: true };
  }

  return { isCorrect: false, exactMatch: false, accentOnlyDiff: false };
}

let lastPracticeTimestamp = Date.now();

export function resetPracticeTimer(): void {
  lastPracticeTimestamp = Date.now();
}

export async function fetchCoursePhrasesWithOfflineFallback(
  courseId: string
): Promise<{ phrases: GamePhrase[]; isOffline: boolean }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const cached = loadCourseOffline(courseId);
    if (cached && cached.phrases.length > 0) {
      return { phrases: cached.phrases as GamePhrase[], isOffline: true };
    }
    throw new Error("Brak połączenia i brak zapisanej wersji offline kursu.");
  }

  try {
    const response = await fetch(`/api/courses/${courseId}`);
    if (!response.ok) {
      throw new Error("Nie udało się pobrać danych kursu");
    }
    const data = await response.json();
    return { phrases: (data.phrases || []) as GamePhrase[], isOffline: false };
  } catch (err) {
    const cached = loadCourseOffline(courseId);
    if (cached && cached.phrases.length > 0) {
      return { phrases: cached.phrases as GamePhrase[], isOffline: true };
    }
    throw err;
  }
}

export async function recordPhrasePractice(
  phraseId: string,
  correct: boolean,
  elapsedSeconds?: number
): Promise<void> {
  const now = Date.now();
  const computedElapsed =
    typeof elapsedSeconds === "number" && elapsedSeconds > 0
      ? Math.min(120, Math.max(1, Math.round(elapsedSeconds)))
      : Math.min(60, Math.max(2, Math.round((now - lastPracticeTimestamp) / 1000)));
  lastPracticeTimestamp = now;

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    enqueueOfflinePractice(phraseId, correct, computedElapsed);
    return;
  }

  try {
    const [practiceRes] = await Promise.all([
      fetch(`/api/phrases/${phraseId}/practice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correct }),
      }),
      fetch("/api/game-results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phraseId,
          score: correct ? 100 : 0,
          timeTaken: computedElapsed,
        }),
      }),
    ]);

    if (!practiceRes.ok) {
      enqueueOfflinePractice(phraseId, correct, computedElapsed);
    }
  } catch {
    enqueueOfflinePractice(phraseId, correct, computedElapsed);
  }
}

export async function recordGameSessionResult(
  phraseId: string,
  accuracyPercent: number,
  timeTakenSeconds: number
): Promise<void> {
  try {
    await fetch("/api/game-results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phraseId,
        score: accuracyPercent,
        timeTaken: Math.max(1, Math.round(timeTakenSeconds)),
      }),
    });
  } catch (err) {
    console.error("Error saving game session result:", err);
  }
}
