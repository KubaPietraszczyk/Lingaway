"use client";

import React from "react";
import { RotateCcw, Trophy, Volume2, ArrowLeft, Flame, Clock } from "lucide-react";
import { M3Button } from "@/components/ui/M3Button";
import { speakText } from "@/lib/speech";
import type { GamePhrase } from "@/lib/gameUtils";

interface GameSummaryProps {
  totalCount: number;
  correctCount: number;
  bestStreak?: number;
  elapsedSeconds?: number;
  sessionPhraseId?: string;
  missedPhrases: GamePhrase[];
  onRetryMissed?: () => void;
  onPlayAgain: () => void;
  onBackToCourse: () => void;
  retryMissedLabel?: string;
}

function formatDuration(seconds: number): string {
  const s = Math.max(1, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${mins} min ${rem} s` : `${mins} min`;
}

export function GameSummary({
  totalCount,
  correctCount,
  bestStreak,
  elapsedSeconds,
  missedPhrases,
  onRetryMissed,
  onPlayAgain,
  onBackToCourse,
  retryMissedLabel,
}: GameSummaryProps) {
  const accuracy =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const heading =
    accuracy === 100
      ? "Bezbłędny wynik!"
      : accuracy >= 80
        ? "Świetna robota!"
        : accuracy >= 50
          ? "Dobra sesja powtórkowa"
          : "Warto powtórzyć ten zestaw";

  return (
    <div className="flex-1 flex flex-col gap-6 py-4 justify-center">
      <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-6 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center">
          <Trophy className="w-7 h-7" aria-hidden="true" />
        </div>

        <div>
          <h2 className="text-2xl font-medium text-on-surface">{heading}</h2>
          <p className="text-sm text-on-surface-variant mt-1">
            Podsumowanie sesji ćwiczeniowej
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
          <div className="rounded-2xl bg-surface-container p-3.5">
            <p className="text-xs text-on-surface-variant">Skuteczność</p>
            <p className="text-2xl font-semibold text-primary tabular-nums mt-0.5">
              {accuracy}%
            </p>
          </div>
          <div className="rounded-2xl bg-surface-container p-3.5">
            <p className="text-xs text-on-surface-variant">Poprawne</p>
            <p className="text-2xl font-semibold text-on-surface tabular-nums mt-0.5">
              {correctCount}/{totalCount}
            </p>
          </div>
          {typeof bestStreak === "number" && (
            <div className="rounded-2xl bg-surface-container p-3.5">
              <p className="text-xs text-on-surface-variant">Najlepsza seria</p>
              <p className="text-2xl font-semibold text-tertiary tabular-nums mt-0.5 inline-flex items-center gap-1">
                <Flame className="w-5 h-5" aria-hidden="true" />
                {bestStreak}
              </p>
            </div>
          )}
          {typeof elapsedSeconds === "number" && elapsedSeconds > 0 && (
            <div className="rounded-2xl bg-surface-container p-3.5">
              <p className="text-xs text-on-surface-variant">Czas sesji</p>
              <p className="text-2xl font-semibold text-on-surface tabular-nums mt-0.5 inline-flex items-center gap-1">
                <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
                {formatDuration(elapsedSeconds)}
              </p>
            </div>
          )}
        </div>
      </div>

      {missedPhrases.length > 0 && (
        <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-on-surface">
            Do powtórki ({missedPhrases.length})
          </h3>
          <ul className="divide-y divide-outline-variant/30 max-h-72 overflow-y-auto">
            {missedPhrases.map((phrase) => (
              <li
                key={phrase.phrase_id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-on-surface">
                    {phrase.translated_text}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {phrase.phrase_text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakText(phrase.translated_text, phrase.language_code)
                  }
                  aria-label={`Odsłuchaj wymowę: ${phrase.translated_text}`}
                  className="m3-state-layer p-2 rounded-full bg-surface-container-high text-on-surface shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {missedPhrases.length > 0 && onRetryMissed && (
          <M3Button
            variant="filled"
            size="lg"
            fullWidth
            onClick={onRetryMissed}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            {retryMissedLabel || `Powtórz błędne (${missedPhrases.length})`}
          </M3Button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <M3Button
            variant={missedPhrases.length > 0 && onRetryMissed ? "tonal" : "filled"}
            size="lg"
            fullWidth
            onClick={onPlayAgain}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Zagraj ponownie
          </M3Button>
          <M3Button
            variant="outlined"
            size="lg"
            fullWidth
            onClick={onBackToCourse}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Powrót do kursu
          </M3Button>
        </div>
      </div>
    </div>
  );
}
