"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { Lightbulb, RotateCcw, Volume2, Puzzle } from "lucide-react";
import { GameShell } from "@/components/layout/GameShell";
import { GameSummary } from "@/components/layout/GameSummary";
import { M3Button } from "@/components/ui/M3Button";
import { speakText, stopSpeaking } from "@/lib/speech";
import {
  compareAnswer,
  normalizeForCompare,
  orderPhrasesForSession,
  recordPhrasePractice,
  shuffleArray,
  type GamePhrase,
} from "@/lib/gameUtils";

interface Tile {
  id: string;
  label: string;
  isDistractor: boolean;
}

interface BuilderQuestion {
  isLetterMode: boolean;
  expectedTokens: string[];
  tiles: Tile[];
}

function cleanTokenForTile(token: string): string {
  return token.replace(/^[¿¡"'(\[]+|[.,!?;:"')\]]+$/g, "");
}

function buildQuestion(
  phrase: GamePhrase,
  allPhrases: GamePhrase[]
): BuilderQuestion {
  const rawWords = phrase.translated_text
    .trim()
    .split(/\s+/)
    .map(cleanTokenForTile)
    .filter(Boolean);

  // Single-word phrases use letter-tile anagram mode
  if (rawWords.length <= 1) {
    const word = rawWords[0] ?? phrase.translated_text.trim();
    const letters = Array.from(word);
    const tiles: Tile[] = shuffleArray(
      letters.map((ch, idx) => ({
        id: `char-${idx}-${ch}`,
        label: ch,
        isDistractor: false,
      }))
    );

    return {
      isLetterMode: true,
      expectedTokens: letters,
      tiles,
    };
  }

  const targetNormalizedSet = new Set(
    rawWords.map((w) => normalizeForCompare(w))
  );

  // Collect candidate distractor words from other phrases in the course
  const distractorPool: string[] = [];
  for (const other of allPhrases) {
    if (other.phrase_id === phrase.phrase_id) continue;
    const otherWords = other.translated_text
      .trim()
      .split(/\s+/)
      .map(cleanTokenForTile)
      .filter((w) => w.length >= 2);
    for (const w of otherWords) {
      const norm = normalizeForCompare(w);
      if (
        norm.length >= 2 &&
        !targetNormalizedSet.has(norm) &&
        !distractorPool.some((d) => normalizeForCompare(d) === norm)
      ) {
        distractorPool.push(w.toLowerCase());
      }
    }
  }

  const distractorCount = Math.min(2, distractorPool.length);
  const chosenDistractors = shuffleArray(distractorPool).slice(
    0,
    distractorCount
  );

  const answerTiles: Tile[] = rawWords.map((word, idx) => ({
    id: `word-${idx}-${word}`,
    label: word,
    isDistractor: false,
  }));

  const distractorTiles: Tile[] = chosenDistractors.map((word, idx) => ({
    id: `dist-${idx}-${word}`,
    label: word,
    isDistractor: true,
  }));

  return {
    isLetterMode: false,
    expectedTokens: rawWords,
    tiles: shuffleArray([...answerTiles, ...distractorTiles]),
  };
}

export default function SentenceTranslatorPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const courseId = params.courseId as string;

  const [allPhrases, setAllPhrases] = useState<GamePhrase[]>([]);
  const [sessionPhrases, setSessionPhrases] = useState<GamePhrase[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [question, setQuestion] = useState<BuilderQuestion | null>(null);
  const [selectedTileIds, setSelectedTileIds] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedPhrases, setMissedPhrases] = useState<GamePhrase[]>([]);
  const [sessionDone, setSessionDone] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const sessionStartRef = useRef<number>(Date.now());

  const startSession = useCallback(
    (source: GamePhrase[], fullPool: GamePhrase[]) => {
      stopSpeaking();
      const ordered = orderPhrasesForSession(source);
      setSessionPhrases(ordered);
      setCurrentIndex(0);
      setQuestion(
        ordered.length > 0 ? buildQuestion(ordered[0], fullPool) : null
      );
      setSelectedTileIds([]);
      setShowHint(false);
      setAnswered(false);
      setIsCorrect(null);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setMissedPhrases([]);
      setSessionDone(false);
      setElapsedSeconds(0);
      sessionStartRef.current = Date.now();
    },
    []
  );

  const fetchCourseData = useCallback(async () => {
    if (!user?.id || !courseId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/courses/${courseId}`);
      if (!response.ok) {
        throw new Error("Nie udało się pobrać danych kursu");
      }

      const data = await response.json();
      const coursePhrases: GamePhrase[] = data.phrases || [];
      setAllPhrases(coursePhrases);
      startSession(coursePhrases, coursePhrases);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Wystąpił nieoczekiwany błąd"
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id, courseId, startSession]);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  useEffect(() => () => stopSpeaking(), []);

  const handleGoBack = () => {
    stopSpeaking();
    router.push(`/course/${courseId}`);
  };

  const handleTileClick = (tileId: string) => {
    if (answered) return;
    setSelectedTileIds((prev) =>
      prev.includes(tileId)
        ? prev.filter((id) => id !== tileId)
        : [...prev, tileId]
    );
  };

  const checkAnswer = () => {
    if (!question || selectedTileIds.length === 0 || answered) return;

    const currentPhrase = sessionPhrases[currentIndex];
    const tileMap = new Map(question.tiles.map((t) => [t.id, t]));
    const selectedLabels = selectedTileIds
      .map((id) => tileMap.get(id)?.label ?? "")
      .filter(Boolean);

    const userAnswer = question.isLetterMode
      ? selectedLabels.join("")
      : selectedLabels.join(" ");
    const expectedAnswer = question.isLetterMode
      ? question.expectedTokens.join("")
      : question.expectedTokens.join(" ");

    const comparison = compareAnswer(userAnswer, expectedAnswer);
    setIsCorrect(comparison.isCorrect);
    setAnswered(true);

    if (comparison.isCorrect) {
      setScore((prev) => prev + 1);
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((best) => Math.max(best, next));
        return next;
      });
    } else {
      setStreak(0);
      setMissedPhrases((prev) =>
        prev.some((p) => p.phrase_id === currentPhrase.phrase_id)
          ? prev
          : [...prev, currentPhrase]
      );
    }

    void recordPhrasePractice(currentPhrase.phrase_id, comparison.isCorrect);
  };

  const nextQuestion = () => {
    stopSpeaking();
    if (currentIndex < sessionPhrases.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setQuestion(buildQuestion(sessionPhrases[nextIdx], allPhrases));
      setSelectedTileIds([]);
      setShowHint(false);
      setAnswered(false);
      setIsCorrect(null);
    } else {
      setElapsedSeconds(Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000)));
      setSessionDone(true);
    }
  };

  if (loading) {
    return (
      <GameShell title="Ułóż zdanie" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </GameShell>
    );
  }

  if (error || sessionPhrases.length === 0 || !question) {
    return (
      <GameShell title="Ułóż zdanie" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-8 text-center max-w-sm w-full">
            <p className="text-on-surface mb-4">
              {error || "Brak dostępnych fraz do gry."}
            </p>
            <M3Button variant="filled" onClick={handleGoBack}>
              Powrót do kursu
            </M3Button>
          </div>
        </div>
      </GameShell>
    );
  }

  if (sessionDone) {
    return (
      <GameShell title="Ułóż zdanie" onExit={handleGoBack}>
        <GameSummary
          totalCount={sessionPhrases.length}
          correctCount={score}
          bestStreak={bestStreak}
          elapsedSeconds={elapsedSeconds}
          sessionPhraseId={sessionPhrases[0]?.phrase_id}
          missedPhrases={missedPhrases}
          onRetryMissed={
            missedPhrases.length > 0
              ? () => startSession(missedPhrases, allPhrases)
              : undefined
          }
          onPlayAgain={() => startSession(allPhrases, allPhrases)}
          onBackToCourse={handleGoBack}
        />
      </GameShell>
    );
  }

  const currentPhrase = sessionPhrases[currentIndex];
  const tileMap = new Map(question.tiles.map((t) => [t.id, t]));
  const selectedTiles = selectedTileIds
    .map((id) => tileMap.get(id))
    .filter((t): t is Tile => Boolean(t));
  const availableTiles = question.tiles.filter(
    (t) => !selectedTileIds.includes(t.id)
  );

  const hintText = question.isLetterMode
    ? `Zaczyna się od: „${question.expectedTokens.slice(0, 2).join("")}...” (${question.expectedTokens.length} lit.)`
    : `Początek zdania: „${question.expectedTokens.slice(0, 2).join(" ")}...” (${question.expectedTokens.length} słów)`;

  return (
    <GameShell
      title="Ułóż zdanie"
      current={currentIndex + 1}
      total={sessionPhrases.length}
      score={score}
      onExit={handleGoBack}
    >
      <div className="flex-1 flex flex-col gap-5 justify-center">
        {/* Prompt card (no spoiler image!) */}
        <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-6 text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container">
            <Puzzle className="w-3.5 h-3.5" aria-hidden="true" />
            {question.isLetterMode
              ? "Rozsypanka literowa"
              : "Rozsypanka wyrazowa z pułapkami"}
          </span>
          <p className="text-xl sm:text-2xl font-medium text-on-surface pt-1">
            „{currentPhrase.phrase_text}”
          </p>
          {currentPhrase.context && (
            <p className="text-xs text-on-surface-variant max-w-md mx-auto">
              {currentPhrase.context}
            </p>
          )}
        </div>

        {/* Selected tiles drop zone */}
        <div className="rounded-3xl bg-surface-container-low border border-outline-variant/50 p-4 min-h-[84px] flex flex-wrap items-center justify-center gap-2">
          {selectedTiles.length === 0 ? (
            <p className="text-sm text-on-surface-variant">
              {question.isLetterMode
                ? "Kliknij litery poniżej, aby ułożyć słowo..."
                : "Kliknij słowa poniżej, aby ułożyć tłumaczenie..."}
            </p>
          ) : (
            selectedTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                disabled={answered}
                onClick={() => handleTileClick(tile.id)}
                className={`m3-state-layer px-3.5 py-2 rounded-xl text-sm sm:text-base font-medium transition-transform active:scale-95 cursor-pointer disabled:cursor-default ${
                  answered
                    ? isCorrect
                      ? "bg-primary-container text-on-primary-container"
                      : "bg-error-container text-on-error-container"
                    : "bg-primary text-on-primary"
                }`}
              >
                {tile.label}
              </button>
            ))
          )}
        </div>

        {/* Available tiles bank */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {availableTiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              disabled={answered}
              onClick={() => handleTileClick(tile.id)}
              className="m3-state-layer px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/50 text-on-surface text-sm sm:text-base font-medium transition-transform active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-default"
            >
              {tile.label}
            </button>
          ))}
        </div>

        {/* Utility row: hint & clear */}
        <div className="flex items-center justify-between gap-2">
          <M3Button
            variant="text"
            size="sm"
            onClick={() => setShowHint((prev) => !prev)}
            disabled={answered}
          >
            <Lightbulb className="w-4 h-4" aria-hidden="true" />
            {showHint ? "Ukryj podpowiedź" : "Podpowiedź"}
          </M3Button>

          <M3Button
            variant="text"
            size="sm"
            onClick={() => setSelectedTileIds([])}
            disabled={answered || selectedTileIds.length === 0}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Wyczyść
          </M3Button>
        </div>

        {showHint && !answered && (
          <div className="rounded-2xl bg-tertiary-container text-on-tertiary-container px-4 py-2.5 text-xs font-medium text-center">
            {hintText}
          </div>
        )}

        {/* Feedback */}
        {answered && (
          <div
            role="status"
            className={`rounded-2xl p-4 text-center text-sm font-medium space-y-2 ${
              isCorrect
                ? "bg-primary-container text-on-primary-container"
                : "bg-error-container text-on-error-container"
            }`}
          >
            <p>
              {isCorrect
                ? "Świetnie ułożone!"
                : `Poprawna odpowiedź: „${currentPhrase.translated_text}”`}
            </p>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() =>
                  speakText(
                    currentPhrase.translated_text,
                    currentPhrase.language_code
                  )
                }
                className="m3-state-layer inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/80 text-on-surface text-xs font-medium cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                Odsłuchaj wymowę
              </button>
            </div>
          </div>
        )}

        <M3Button
          variant="filled"
          size="lg"
          fullWidth
          onClick={answered ? nextQuestion : checkAnswer}
          disabled={!answered && selectedTileIds.length === 0}
        >
          {answered
            ? currentIndex === sessionPhrases.length - 1
              ? "Zobacz podsumowanie"
              : "Następne zdanie"
            : "Sprawdź"}
        </M3Button>
      </div>
    </GameShell>
  );
}
