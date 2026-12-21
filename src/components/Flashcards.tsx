"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Volume2,
  X,
  Turtle,
} from "lucide-react";
import { GameShell } from "./layout/GameShell";
import { GameSummary } from "./layout/GameSummary";
import { M3Button } from "./ui/M3Button";
import PhraseImage from "./PhraseImage";
import { speakText, stopSpeaking } from "@/lib/speech";
import { orderPhrasesForSession, type GamePhrase } from "@/lib/gameUtils";

interface FlashcardsProps {
  phrases?: GamePhrase[];
  onGoBack?: () => void;
  onRecordResult?: (phraseId: string, correct: boolean) => void;
}

const Flashcards: React.FC<FlashcardsProps> = ({
  phrases = [],
  onGoBack,
  onRecordResult,
}) => {
  const [deck, setDeck] = useState<GamePhrase[]>(() =>
    orderPhrasesForSession(phrases)
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedPhrases, setMissedPhrases] = useState<GamePhrase[]>([]);
  const [sessionDone, setSessionDone] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const sessionStartRef = useRef<number>(Date.now());

  useEffect(() => {
    setDeck(orderPhrasesForSession(phrases));
    setCurrentIndex(0);
    setIsFlipped(false);
    setCorrectCount(0);
    setMissedPhrases([]);
    setSessionDone(false);
    setElapsedSeconds(0);
    sessionStartRef.current = Date.now();
  }, [phrases]);

  useEffect(() => () => stopSpeaking(), []);

  const startNewRound = useCallback((nextDeck: GamePhrase[]) => {
    stopSpeaking();
    setDeck(nextDeck);
    setCurrentIndex(0);
    setIsFlipped(false);
    setCorrectCount(0);
    setMissedPhrases([]);
    setSessionDone(false);
    setElapsedSeconds(0);
    sessionStartRef.current = Date.now();
  }, []);

  if (!deck.length) {
    return (
      <GameShell title="Fiszki" onExit={onGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-8 text-center max-w-sm w-full">
            <p className="text-on-surface mb-4">
              Brak dostępnych fiszek do nauki.
            </p>
            {onGoBack && (
              <M3Button variant="filled" onClick={onGoBack}>
                Powrót do kursu
              </M3Button>
            )}
          </div>
        </div>
      </GameShell>
    );
  }

  if (sessionDone) {
    return (
      <GameShell title="Fiszki" onExit={onGoBack}>
        <GameSummary
          totalCount={deck.length}
          correctCount={correctCount}
          elapsedSeconds={elapsedSeconds}
          sessionPhraseId={deck[0]?.phrase_id}
          missedPhrases={missedPhrases}
          retryMissedLabel={`Powtórz nieopanowane (${missedPhrases.length})`}
          onRetryMissed={
            missedPhrases.length > 0
              ? () => startNewRound(orderPhrasesForSession(missedPhrases))
              : undefined
          }
          onPlayAgain={() => startNewRound(orderPhrasesForSession(phrases))}
          onBackToCourse={() => onGoBack?.()}
        />
      </GameShell>
    );
  }

  const currentCard = deck[currentIndex];

  const handleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  const handlePreviousCard = () => {
    if (currentIndex > 0) {
      stopSpeaking();
      setIsFlipped(false);
      setCurrentIndex((i) => i - 1);
    }
  };

  const handleNextCard = () => {
    if (currentIndex < deck.length - 1) {
      stopSpeaking();
      setIsFlipped(false);
      setCurrentIndex((i) => i + 1);
    }
  };

  const advanceAfterGrade = (correct: boolean) => {
    stopSpeaking();
    onRecordResult?.(currentCard.phrase_id, correct);

    if (correct) {
      setCorrectCount((c) => c + 1);
    } else {
      setMissedPhrases((prev) =>
        prev.some((p) => p.phrase_id === currentCard.phrase_id)
          ? prev
          : [...prev, currentCard]
      );
    }

    if (currentIndex < deck.length - 1) {
      setIsFlipped(false);
      setCurrentIndex((i) => i + 1);
    } else {
      setElapsedSeconds(Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000)));
      setSessionDone(true);
    }
  };

  return (
    <GameShell
      title="Fiszki"
      current={currentIndex + 1}
      total={deck.length}
      score={correctCount}
      onExit={onGoBack}
    >
      <div className="flex-1 flex flex-col justify-between gap-5 py-2">
        {/* Flashcard */}
        <button
          type="button"
          onClick={handleFlip}
          aria-label={
            isFlipped
              ? "Pokaż przód fiszki"
              : "Odwróć fiszkę i zobacz tłumaczenie"
          }
          className={`m3-state-layer flex-1 min-h-[320px] sm:min-h-[380px] rounded-3xl border p-6 sm:p-10 flex flex-col items-center justify-center text-center gap-4 transition-colors cursor-pointer ${
            isFlipped
              ? "bg-primary-container text-on-primary-container border-primary/30"
              : "bg-surface-container-low text-on-surface border-outline-variant/50"
          }`}
        >
          <span
            className={`text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full ${
              isFlipped
                ? "bg-primary text-on-primary"
                : "bg-surface-container-high text-on-surface-variant"
            }`}
          >
            {isFlipped ? "Tłumaczenie" : "Przetłumacz w myślach"}
          </span>

          {isFlipped && (
            <PhraseImage
              phrase={currentCard}
              hideIfMissing
              className="w-56 h-56 sm:w-64 sm:h-64 shadow-md"
              alt={currentCard.phrase_text}
            />
          )}

          <p className="text-2xl sm:text-3xl font-medium leading-snug max-w-md">
            {isFlipped ? currentCard.translated_text : currentCard.phrase_text}
          </p>

          {isFlipped && currentCard.phonetic_transcription && (
            <p className="text-sm font-mono opacity-80">
              /{currentCard.phonetic_transcription}/
            </p>
          )}

          {!isFlipped && currentCard.context && (
            <p className="text-sm text-on-surface-variant max-w-md">
              {currentCard.context}
            </p>
          )}

          {isFlipped && currentCard.context && (
            <p className="text-xs opacity-75 max-w-md">{currentCard.context}</p>
          )}

          <span className="mt-2 inline-flex items-center gap-1.5 text-xs opacity-70">
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            {isFlipped ? "Dotknij, aby wrócić na przód" : "Dotknij, aby odkryć odpowiedź"}
          </span>
        </button>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {isFlipped && (
            <div className="flex items-center justify-center gap-2">
              <M3Button
                variant="tonal"
                size="sm"
                onClick={() =>
                  speakText(
                    currentCard.translated_text,
                    currentCard.language_code,
                    1.0
                  )
                }
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                Odsłuchaj wymowę
              </M3Button>
              <M3Button
                variant="outlined"
                size="sm"
                onClick={() =>
                  speakText(
                    currentCard.translated_text,
                    currentCard.language_code,
                    0.75
                  )
                }
              >
                <Turtle className="w-4 h-4" aria-hidden="true" />
                Wolniej
              </M3Button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => advanceAfterGrade(false)}
              className="m3-state-layer min-h-12 rounded-2xl bg-error-container text-on-error-container font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
              Do powtórki
            </button>
            <button
              type="button"
              onClick={() => advanceAfterGrade(true)}
              className="m3-state-layer min-h-12 rounded-2xl bg-primary text-on-primary font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
              Umiem to
            </button>
          </div>

          <div className="flex items-center justify-between pt-1">
            <M3Button
              variant="text"
              size="sm"
              onClick={handlePreviousCard}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              Poprzednia
            </M3Button>
            <M3Button
              variant="text"
              size="sm"
              onClick={handleNextCard}
              disabled={currentIndex === deck.length - 1}
            >
              Pomiń
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </M3Button>
          </div>
        </div>
      </div>
    </GameShell>
  );
};

export default Flashcards;
