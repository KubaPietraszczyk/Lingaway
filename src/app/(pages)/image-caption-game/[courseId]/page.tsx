"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { Check, Flame, Link2, Volume2 } from "lucide-react";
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

const PAIRS_PER_ROUND = 5;

function chunkIntoRounds(phrases: GamePhrase[]): GamePhrase[][] {
  const rounds: GamePhrase[][] = [];
  for (let i = 0; i < phrases.length; i += PAIRS_PER_ROUND) {
    rounds.push(phrases.slice(i, i + PAIRS_PER_ROUND));
  }
  return rounds;
}

export default function MatchPairsGamePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const courseId = params.courseId as string;

  const [allPhrases, setAllPhrases] = useState<GamePhrase[]>([]);
  const [sessionPhrases, setSessionPhrases] = useState<GamePhrase[]>([]);
  const [rounds, setRounds] = useState<GamePhrase[][]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [leftItems, setLeftItems] = useState<GamePhrase[]>([]);
  const [rightItems, setRightItems] = useState<GamePhrase[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mismatchPair, setMismatchPair] = useState<{
    leftId: string;
    rightId: string;
  } | null>(null);
  const [erroredIds, setErroredIds] = useState<Set<string>>(() => new Set());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedPhrases, setMissedPhrases] = useState<GamePhrase[]>([]);
  const [sessionDone, setSessionDone] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const sessionStartRef = useRef<number>(Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const mismatchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (mismatchTimerRef.current) {
      clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    if (roundTimerRef.current) {
      clearTimeout(roundTimerRef.current);
      roundTimerRef.current = null;
    }
  }, []);

  const setupRound = useCallback((roundPhrases: GamePhrase[]) => {
    setLeftItems(shuffleArray(roundPhrases));
    setRightItems(shuffleArray(roundPhrases));
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setMatchedIds([]);
    setMismatchPair(null);
  }, []);

  const startSession = useCallback(
    (source: GamePhrase[]) => {
      clearTimers();
      stopSpeaking();
      const ordered = orderPhrasesForSession(source);
      const nextRounds = chunkIntoRounds(ordered);
      setSessionPhrases(ordered);
      setRounds(nextRounds);
      setRoundIndex(0);
      setErroredIds(new Set());
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setMissedPhrases([]);
      setSessionDone(false);
      setElapsedSeconds(0);
      sessionStartRef.current = Date.now();
      if (nextRounds.length > 0) {
        setupRound(nextRounds[0]);
      }
    },
    [clearTimers, setupRound]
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

  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeaking();
    };
  }, [clearTimers]);

  const handleGoBack = () => {
    clearTimers();
    stopSpeaking();
    router.push(`/course/${courseId}`);
  };

  const evaluatePair = (leftId: string, rightId: string) => {
    const currentRound = rounds[roundIndex] ?? [];
    if (leftId === rightId) {
      const matchedPhrase = currentRound.find((p) => p.phrase_id === leftId);
      if (matchedPhrase) {
        speakText(matchedPhrase.translated_text, matchedPhrase.language_code);
      }

      const hadErrorBefore = erroredIds.has(leftId);
      if (!hadErrorBefore) {
        setScore((prev) => prev + 1);
      }
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((best) => Math.max(best, next));
        return next;
      });

      void recordPhrasePractice(leftId, !hadErrorBefore);

      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setSelectedRightId(null);

      if (nextMatched.length === currentRound.length) {
        roundTimerRef.current = setTimeout(() => {
          if (roundIndex < rounds.length - 1) {
            const nextIdx = roundIndex + 1;
            setRoundIndex(nextIdx);
            setupRound(rounds[nextIdx]);
          } else {
            setElapsedSeconds(Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000)));
            setSessionDone(true);
          }
        }, 650);
      }
    } else {
      // Mismatch
      setStreak(0);
      setMismatchPair({ leftId, rightId });
      setErroredIds((prev) => {
        const next = new Set(prev);
        next.add(leftId);
        return next;
      });
      const leftPhrase = currentRound.find((p) => p.phrase_id === leftId);
      if (leftPhrase) {
        setMissedPhrases((prev) =>
          prev.some((p) => p.phrase_id === leftPhrase.phrase_id)
            ? prev
            : [...prev, leftPhrase]
        );
      }

      mismatchTimerRef.current = setTimeout(() => {
        setMismatchPair(null);
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }, 600);
    }
  };

  const handleSelectLeft = (phraseId: string) => {
    if (matchedIds.includes(phraseId) || mismatchPair) return;
    if (selectedLeftId === phraseId) {
      setSelectedLeftId(null);
      return;
    }
    setSelectedLeftId(phraseId);
    if (selectedRightId) {
      evaluatePair(phraseId, selectedRightId);
    }
  };

  const handleSelectRight = (phraseId: string) => {
    if (matchedIds.includes(phraseId) || mismatchPair) return;
    if (selectedRightId === phraseId) {
      setSelectedRightId(null);
      return;
    }
    setSelectedRightId(phraseId);
    if (selectedLeftId) {
      evaluatePair(selectedLeftId, phraseId);
    }
  };

  if (loading) {
    return (
      <GameShell title="Połącz pary" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </GameShell>
    );
  }

  if (error || sessionPhrases.length === 0) {
    return (
      <GameShell title="Połącz pary" onExit={handleGoBack}>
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
      <GameShell title="Połącz pary" onExit={handleGoBack}>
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

  const completedBeforeThisRound = rounds
    .slice(0, roundIndex)
    .reduce((acc, r) => acc + r.length, 0);
  const currentTotalMatched = completedBeforeThisRound + matchedIds.length;

  return (
    <GameShell
      title="Połącz pary"
      current={Math.min(sessionPhrases.length, currentTotalMatched + 1)}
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
        <div className="text-center space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container">
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            Runda {roundIndex + 1} z {rounds.length}
          </span>
          <p className="text-sm text-on-surface-variant pt-1">
            Dopasuj polski zwrot do jego tłumaczenia. Poprawne dopasowanie odtworzy wymowę.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Left column: native Polish */}
          <div className="flex flex-col gap-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant text-center">
              Po polsku
            </p>
            {leftItems.map((phrase) => {
              const isMatched = matchedIds.includes(phrase.phrase_id);
              const isSelected = selectedLeftId === phrase.phrase_id;
              const isMismatch = mismatchPair?.leftId === phrase.phrase_id;

              let style =
                "bg-surface-container-low border-outline-variant/50 text-on-surface hover:border-primary/60";
              if (isMatched) {
                style =
                  "bg-primary-container/60 border-primary/30 text-on-primary-container opacity-60";
              } else if (isMismatch) {
                style =
                  "bg-error-container border-error text-on-error-container";
              } else if (isSelected) {
                style =
                  "bg-secondary-container border-primary text-on-secondary-container ring-2 ring-primary/40";
              }

              return (
                <button
                  key={phrase.phrase_id}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleSelectLeft(phrase.phrase_id)}
                  className={`m3-state-layer min-h-16 px-3.5 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${style}`}
                >
                  <span className="leading-snug">{phrase.phrase_text}</span>
                  {isMatched && (
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right column: target language */}
          <div className="flex flex-col gap-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant text-center">
              Tłumaczenie
            </p>
            {rightItems.map((phrase) => {
              const isMatched = matchedIds.includes(phrase.phrase_id);
              const isSelected = selectedRightId === phrase.phrase_id;
              const isMismatch = mismatchPair?.rightId === phrase.phrase_id;

              let style =
                "bg-surface-container-low border-outline-variant/50 text-on-surface hover:border-primary/60";
              if (isMatched) {
                style =
                  "bg-primary-container/60 border-primary/30 text-on-primary-container opacity-60";
              } else if (isMismatch) {
                style =
                  "bg-error-container border-error text-on-error-container";
              } else if (isSelected) {
                style =
                  "bg-secondary-container border-primary text-on-secondary-container ring-2 ring-primary/40";
              }

              return (
                <button
                  key={phrase.phrase_id}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleSelectRight(phrase.phrase_id)}
                  className={`m3-state-layer min-h-16 px-3.5 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${style}`}
                >
                  <span className="leading-snug">{phrase.translated_text}</span>
                  {isMatched && (
                    <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GameShell>
  );
}
