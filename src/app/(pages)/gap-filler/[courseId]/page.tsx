"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { Volume2, Turtle, Headphones, Lightbulb } from "lucide-react";
import { GameShell } from "@/components/layout/GameShell";
import { GameSummary } from "@/components/layout/GameSummary";
import { M3Button } from "@/components/ui/M3Button";
import { speakText, stopSpeaking } from "@/lib/speech";
import {
  compareAnswer,
  normalizeForCompare,
  orderPhrasesForSession,
  recordPhrasePractice,
  type GamePhrase,
} from "@/lib/gameUtils";

interface GapQuestion {
  isDictation: boolean;
  beforeGap: string;
  afterGap: string;
  missingWord: string;
}

function generateGapQuestion(phrase: GamePhrase): GapQuestion {
  const tokens = phrase.translated_text.trim().split(/\s+/).filter(Boolean);

  // Single-word phrases automatically use Listening Dictation mode
  if (tokens.length <= 1) {
    const raw = tokens[0] ?? phrase.translated_text.trim();
    const leadingPunct = raw.match(/^[¿¡"'(\[]+/)?.[0] ?? "";
    const trailingPunct = raw.match(/[.,!?;:"')\]]+$/)?.[0] ?? "";
    const coreWord = raw.slice(
      leadingPunct.length,
      trailingPunct.length ? -trailingPunct.length : undefined
    );
    return {
      isDictation: true,
      beforeGap: "",
      afterGap: "",
      missingWord: coreWord || raw,
    };
  }

  const candidateIndices = tokens
    .map((token, idx) => ({ idx, clean: normalizeForCompare(token) }))
    .filter((item) => item.clean.length >= 3)
    .map((item) => item.idx);

  const pool =
    candidateIndices.length > 0
      ? candidateIndices
      : tokens.map((_, idx) => idx);
  const gapIndex = pool[Math.floor(Math.random() * pool.length)] ?? 0;

  const targetToken = tokens[gapIndex] ?? "";
  const leadingPunct = targetToken.match(/^[¿¡"'(\[]+/)?.[0] ?? "";
  const trailingPunct = targetToken.match(/[.,!?;:"')\]]+$/)?.[0] ?? "";
  const coreWord = targetToken.slice(
    leadingPunct.length,
    trailingPunct.length ? -trailingPunct.length : undefined
  );

  const beforeTokens = tokens.slice(0, gapIndex).join(" ");
  const afterTokens = tokens.slice(gapIndex + 1).join(" ");

  return {
    isDictation: false,
    beforeGap: (beforeTokens ? `${beforeTokens} ` : "") + leadingPunct,
    afterGap: trailingPunct + (afterTokens ? ` ${afterTokens}` : ""),
    missingWord: coreWord || targetToken,
  };
}

export default function GapFillerPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const courseId = params.courseId as string;

  const [allPhrases, setAllPhrases] = useState<GamePhrase[]>([]);
  const [sessionPhrases, setSessionPhrases] = useState<GamePhrase[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<GapQuestion | null>(
    null
  );
  const [userInput, setUserInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [accentTip, setAccentTip] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedPhrases, setMissedPhrases] = useState<GamePhrase[]>([]);
  const [sessionDone, setSessionDone] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const sessionStartRef = useRef<number>(Date.now());

  const inputRef = useRef<HTMLInputElement | null>(null);

  const startSession = useCallback((source: GamePhrase[]) => {
    stopSpeaking();
    const ordered = orderPhrasesForSession(source);
    setSessionPhrases(ordered);
    setCurrentIndex(0);
    setCurrentQuestion(ordered.length > 0 ? generateGapQuestion(ordered[0]) : null);
    setUserInput("");
    setShowHint(false);
    setAnswered(false);
    setIsCorrect(null);
    setAccentTip(false);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setMissedPhrases([]);
    setSessionDone(false);
    setElapsedSeconds(0);
    sessionStartRef.current = Date.now();
  }, []);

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
      startSession(coursePhrases);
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

  useEffect(() => {
    if (!answered && !sessionDone && !loading) {
      inputRef.current?.focus();
    }
  }, [currentIndex, answered, sessionDone, loading]);

  const handleGoBack = () => {
    stopSpeaking();
    router.push(`/course/${courseId}`);
  };

  const checkAnswer = () => {
    if (!userInput.trim() || !currentQuestion || answered) return;

    const currentPhrase = sessionPhrases[currentIndex];
    const comparison = compareAnswer(userInput, currentQuestion.missingWord);

    setIsCorrect(comparison.isCorrect);
    setAccentTip(comparison.accentOnlyDiff);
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
      setCurrentQuestion(generateGapQuestion(sessionPhrases[nextIdx]));
      setUserInput("");
      setShowHint(false);
      setAnswered(false);
      setIsCorrect(null);
      setAccentTip(false);
    } else {
      setElapsedSeconds(Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000)));
      setSessionDone(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (answered) {
        nextQuestion();
      } else if (userInput.trim()) {
        checkAnswer();
      }
    }
  };

  if (loading) {
    return (
      <GameShell title="Uzupełnij luki i słuchaj" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </GameShell>
    );
  }

  if (error || sessionPhrases.length === 0) {
    return (
      <GameShell title="Uzupełnij luki i słuchaj" onExit={handleGoBack}>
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
      <GameShell title="Uzupełnij luki i słuchaj" onExit={handleGoBack}>
        <GameSummary
          totalCount={sessionPhrases.length}
          correctCount={score}
          bestStreak={bestStreak}
          elapsedSeconds={elapsedSeconds}
          sessionPhraseId={sessionPhrases[0]?.phrase_id}
          missedPhrases={missedPhrases}
          onRetryMissed={
            missedPhrases.length > 0
              ? () => startSession(missedPhrases)
              : undefined
          }
          onPlayAgain={() => startSession(allPhrases)}
          onBackToCourse={handleGoBack}
        />
      </GameShell>
    );
  }

  const currentPhrase = sessionPhrases[currentIndex];
  const hintText = currentQuestion
    ? `${currentQuestion.missingWord.charAt(0)}${"_".repeat(
        Math.max(0, currentQuestion.missingWord.length - 1)
      )} (${currentQuestion.missingWord.length} lit.)`
    : "";

  return (
    <GameShell
      title="Uzupełnij luki i słuchaj"
      current={currentIndex + 1}
      total={sessionPhrases.length}
      score={score}
      onExit={handleGoBack}
    >
      <div className="flex-1 flex flex-col gap-5 justify-center">
        {/* Audio controls */}
        <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-5 flex flex-col items-center gap-3 text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container">
            <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
            {currentQuestion?.isDictation
              ? "Dyktando ze słuchu"
              : "Słuchaj i uzupełnij lukę"}
          </span>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <M3Button
              variant="filled"
              size="md"
              onClick={() =>
                speakText(
                  currentPhrase.translated_text,
                  currentPhrase.language_code,
                  1.0
                )
              }
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              Odsłuchaj
            </M3Button>
            <M3Button
              variant="tonal"
              size="md"
              onClick={() =>
                speakText(
                  currentPhrase.translated_text,
                  currentPhrase.language_code,
                  0.75
                )
              }
            >
              <Turtle className="w-4 h-4" aria-hidden="true" />
              Wolniej (0.75×)
            </M3Button>
          </div>

          <div className="pt-1">
            <p className="text-base sm:text-lg font-medium text-on-surface">
              „{currentPhrase.phrase_text}”
            </p>
            {currentPhrase.context && (
              <p className="text-xs text-on-surface-variant mt-1 max-w-md mx-auto">
                {currentPhrase.context}
              </p>
            )}
          </div>
        </div>

        {/* Sentence with gap or dictation prompt */}
        {currentQuestion && !currentQuestion.isDictation && (
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-6 text-center">
            <p className="text-xl sm:text-2xl font-medium leading-relaxed text-on-surface">
              {currentQuestion.beforeGap}
              <span
                className={`inline-block min-w-[4.5rem] mx-1 px-2.5 py-0.5 rounded-lg underline decoration-2 ${
                  answered
                    ? isCorrect
                      ? "bg-primary-container text-on-primary-container"
                      : "bg-error-container text-on-error-container"
                    : "bg-secondary-container text-on-secondary-container"
                }`}
              >
                {userInput.trim() || "_____"}
              </span>
              {currentQuestion.afterGap}
            </p>
          </div>
        )}

        {/* Input + hint */}
        <div className="space-y-2">
          <label htmlFor="gap-answer-input" className="sr-only">
            {currentQuestion?.isDictation
              ? "Wpisz usłyszane słowo"
              : "Wpisz brakujące słowo"}
          </label>
          <input
            ref={inputRef}
            id="gap-answer-input"
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              currentQuestion?.isDictation
                ? "Wpisz usłyszane słowo..."
                : "Wpisz brakujące słowo..."
            }
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={answered}
            className="w-full h-12 px-4 rounded-2xl bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-base border border-transparent focus:border-primary focus:outline-none disabled:opacity-75"
          />

          <div className="flex items-center justify-between">
            <M3Button
              variant="text"
              size="sm"
              onClick={() => setShowHint((prev) => !prev)}
              disabled={answered}
            >
              <Lightbulb className="w-4 h-4" aria-hidden="true" />
              {showHint ? "Ukryj podpowiedź" : "Podpowiedź"}
            </M3Button>
            {showHint && (
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container">
                {hintText}
              </span>
            )}
          </div>
        </div>

        {/* Feedback */}
        {answered && (
          <div
            role="status"
            className={`rounded-2xl p-4 text-center text-sm font-medium space-y-1 ${
              isCorrect
                ? "bg-primary-container text-on-primary-container"
                : "bg-error-container text-on-error-container"
            }`}
          >
            {isCorrect ? (
              accentTip ? (
                <p>
                  Poprawnie! Zwróć uwagę na pisownię:{" "}
                  <strong className="font-semibold">
                    {currentQuestion?.missingWord}
                  </strong>
                </p>
              ) : (
                <p>Poprawna odpowiedź!</p>
              )
            ) : (
              <p>
                Niepoprawnie. Prawidłowe słowo:{" "}
                <strong className="font-semibold">
                  „{currentQuestion?.missingWord}”
                </strong>
              </p>
            )}
            <p className="text-xs opacity-85">{currentPhrase.translated_text}</p>
          </div>
        )}

        <M3Button
          variant="filled"
          size="lg"
          fullWidth
          onClick={answered ? nextQuestion : checkAnswer}
          disabled={!userInput.trim() && !answered}
        >
          {answered
            ? currentIndex === sessionPhrases.length - 1
              ? "Zobacz podsumowanie"
              : "Następne pytanie"
            : "Sprawdź"}
        </M3Button>
      </div>
    </GameShell>
  );
}
