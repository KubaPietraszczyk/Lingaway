"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { Check, Flame, Volume2, X } from "lucide-react";
import { GameShell } from "@/components/layout/GameShell";
import { GameSummary } from "@/components/layout/GameSummary";
import { M3Button } from "@/components/ui/M3Button";
import { speakText, stopSpeaking } from "@/lib/speech";
import {
  orderPhrasesForSession,
  recordPhrasePractice,
  shuffleArray,
  type GamePhrase,
} from "@/lib/gameUtils";

type QuizDirectionMode = "native-to-target" | "target-to-native" | "mixed";
type TurnDirection = "native-to-target" | "target-to-native";

interface QuizQuestion {
  phrase: GamePhrase;
  direction: TurnDirection;
  prompt: string;
  correctOption: string;
  options: string[];
}

function buildQuizQuestion(
  phrase: GamePhrase,
  allPhrases: GamePhrase[],
  mode: QuizDirectionMode
): QuizQuestion {
  const direction: TurnDirection =
    mode === "mixed"
      ? Math.random() < 0.5
        ? "native-to-target"
        : "target-to-native"
      : mode;

  const isNativeToTarget = direction === "native-to-target";
  const prompt = isNativeToTarget ? phrase.phrase_text : phrase.translated_text;
  const correctOption = isNativeToTarget
    ? phrase.translated_text
    : phrase.phrase_text;

  const distractorCandidates = shuffleArray(
    allPhrases.filter((p) => p.phrase_id !== phrase.phrase_id)
  )
    .map((p) => (isNativeToTarget ? p.translated_text : p.phrase_text))
    .filter((text) => text !== correctOption);

  const uniqueDistractors: string[] = [];
  for (const candidate of distractorCandidates) {
    if (!uniqueDistractors.includes(candidate)) {
      uniqueDistractors.push(candidate);
    }
    if (uniqueDistractors.length === 3) break;
  }

  return {
    phrase,
    direction,
    prompt,
    correctOption,
    options: shuffleArray([correctOption, ...uniqueDistractors]),
  };
}

const DIRECTION_OPTIONS: { value: QuizDirectionMode; label: string }[] = [
  { value: "native-to-target", label: "PL → Obcy" },
  { value: "target-to-native", label: "Obcy → PL" },
  { value: "mixed", label: "Mieszany" },
];

export default function TranslationGamePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const courseId = params.courseId as string;

  const [allPhrases, setAllPhrases] = useState<GamePhrase[]>([]);
  const [sessionPhrases, setSessionPhrases] = useState<GamePhrase[]>([]);
  const [directionMode, setDirectionMode] =
    useState<QuizDirectionMode>("native-to-target");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedPhrases, setMissedPhrases] = useState<GamePhrase[]>([]);
  const [sessionDone, setSessionDone] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const sessionStartRef = useRef<number>(Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const startSession = useCallback(
    (
      source: GamePhrase[],
      fullPool: GamePhrase[],
      mode: QuizDirectionMode
    ) => {
      stopSpeaking();
      const ordered = orderPhrasesForSession(source);
      setSessionPhrases(ordered);
      setCurrentIndex(0);
      setQuestion(
        ordered.length > 0 ? buildQuizQuestion(ordered[0], fullPool, mode) : null
      );
      setSelectedOption(null);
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
      startSession(coursePhrases, coursePhrases, "native-to-target");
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

  const handleDirectionChange = (nextMode: QuizDirectionMode) => {
    if (nextMode === directionMode) return;
    setDirectionMode(nextMode);
    if (allPhrases.length > 0) {
      startSession(allPhrases, allPhrases, nextMode);
    }
  };

  const handleSelectOption = (option: string) => {
    if (answered || !question) return;

    const correct = option === question.correctOption;
    setSelectedOption(option);
    setIsCorrect(correct);
    setAnswered(true);

    if (correct) {
      setScore((prev) => prev + 1);
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((best) => Math.max(best, next));
        return next;
      });
    } else {
      setStreak(0);
      setMissedPhrases((prev) =>
        prev.some((p) => p.phrase_id === question.phrase.phrase_id)
          ? prev
          : [...prev, question.phrase]
      );
    }

    void recordPhrasePractice(question.phrase.phrase_id, correct);
  };

  const nextQuestion = () => {
    stopSpeaking();
    if (currentIndex < sessionPhrases.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setQuestion(
        buildQuizQuestion(sessionPhrases[nextIdx], allPhrases, directionMode)
      );
      setSelectedOption(null);
      setAnswered(false);
      setIsCorrect(null);
    } else {
      setElapsedSeconds(Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000)));
      setSessionDone(true);
    }
  };

  if (loading) {
    return (
      <GameShell title="Szybki quiz" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </GameShell>
    );
  }

  if (error || sessionPhrases.length === 0 || !question) {
    return (
      <GameShell title="Szybki quiz" onExit={handleGoBack}>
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
      <GameShell title="Szybki quiz" onExit={handleGoBack}>
        <GameSummary
          totalCount={sessionPhrases.length}
          correctCount={score}
          bestStreak={bestStreak}
          elapsedSeconds={elapsedSeconds}
          sessionPhraseId={sessionPhrases[0]?.phrase_id}
          missedPhrases={missedPhrases}
          onRetryMissed={
            missedPhrases.length > 0
              ? () => startSession(missedPhrases, allPhrases, directionMode)
              : undefined
          }
          onPlayAgain={() => startSession(allPhrases, allPhrases, directionMode)}
          onBackToCourse={handleGoBack}
        />
      </GameShell>
    );
  }

  const isTargetToNative = question.direction === "target-to-native";

  return (
    <GameShell
      title="Szybki quiz"
      current={currentIndex + 1}
      total={sessionPhrases.length}
      score={score}
      onExit={handleGoBack}
      actions={
        streak >= 2 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-xs font-semibold tabular-nums">
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            {streak}
          </span>
        ) : undefined
      }
    >
      <div className="flex-1 flex flex-col gap-5 justify-center">
        {/* Direction segmented control */}
        <div
          role="group"
          aria-label="Kierunek tłumaczenia"
          className="inline-flex self-center rounded-full bg-surface-container p-1 border border-outline-variant/40"
        >
          {DIRECTION_OPTIONS.map((opt) => {
            const active = directionMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => handleDirectionChange(opt.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Prompt card */}
        <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-6 text-center space-y-3">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container">
            {isTargetToNative
              ? "Wybierz polskie znaczenie"
              : "Wybierz tłumaczenie"}
          </span>

          <p className="text-2xl sm:text-3xl font-medium text-on-surface leading-snug">
            {question.prompt}
          </p>

          {!isTargetToNative && question.phrase.context && (
            <p className="text-xs text-on-surface-variant max-w-md mx-auto">
              {question.phrase.context}
            </p>
          )}

          {isTargetToNative && (
            <div className="pt-1 flex justify-center">
              <M3Button
                variant="tonal"
                size="sm"
                onClick={() =>
                  speakText(
                    question.phrase.translated_text,
                    question.phrase.language_code
                  )
                }
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                Odsłuchaj
              </M3Button>
            </div>
          )}
        </div>

        {/* Answer choices */}
        <div className="grid grid-cols-1 gap-2.5">
          {question.options.map((option) => {
            const isSelected = selectedOption === option;
            const isRightOption = option === question.correctOption;

            let optionStyle =
              "bg-surface-container-low border-outline-variant/50 text-on-surface hover:border-primary/60";
            if (answered) {
              if (isRightOption) {
                optionStyle =
                  "bg-primary-container border-primary text-on-primary-container";
              } else if (isSelected && !isRightOption) {
                optionStyle =
                  "bg-error-container border-error text-on-error-container";
              } else {
                optionStyle =
                  "bg-surface-container-low border-outline-variant/30 text-on-surface-variant opacity-60";
              }
            }

            return (
              <button
                key={option}
                type="button"
                disabled={answered}
                onClick={() => handleSelectOption(option)}
                className={`m3-state-layer min-h-14 px-5 py-3.5 rounded-2xl border text-left text-base font-medium transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${optionStyle}`}
              >
                <span>{option}</span>
                {answered && isRightOption && (
                  <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
                {answered && isSelected && !isRightOption && (
                  <X className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback + listen */}
        {answered && (
          <div className="flex flex-col gap-3">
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
                  ? "Poprawna odpowiedź!"
                  : `Prawidłowa odpowiedź: „${question.correctOption}”`}
              </p>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      question.phrase.translated_text,
                      question.phrase.language_code
                    )
                  }
                  className="m3-state-layer inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/80 text-on-surface text-xs font-medium cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Odsłuchaj wymowę
                </button>
              </div>
            </div>

            <M3Button
              variant="filled"
              size="lg"
              fullWidth
              onClick={nextQuestion}
            >
              {currentIndex === sessionPhrases.length - 1
                ? "Zobacz podsumowanie"
                : "Następne pytanie"}
            </M3Button>
          </div>
        )}
      </div>
    </GameShell>
  );
}
