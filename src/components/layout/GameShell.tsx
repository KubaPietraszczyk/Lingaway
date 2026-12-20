"use client";

import React from "react";
import { ArrowLeft } from "lucide-react";

interface GameShellProps {
  title: string;
  current?: number;
  total?: number;
  score?: number;
  onExit?: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function GameShell({
  title,
  current,
  total,
  score,
  onExit,
  actions,
  children,
}: GameShellProps) {
  const hasProgress =
    typeof current === "number" && typeof total === "number" && total > 0;
  const percent = hasProgress
    ? Math.min(100, Math.max(0, Math.round((current / total) * 100)))
    : 0;

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex flex-col">
      <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-outline-variant/40">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center gap-3">
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              aria-label="Wyjdź z ćwiczenia"
              className="m3-state-layer -ml-2 p-2.5 rounded-full text-on-surface shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="text-base sm:text-lg font-medium text-on-surface truncate">
              {title}
            </h1>
            {hasProgress && (
              <div className="flex items-center gap-2 mt-1">
                <progress
                  className="sr-only"
                  value={current}
                  max={total}
                  aria-label={`Postęp: ${current} z ${total}`}
                />
                <div
                  aria-hidden="true"
                  className="flex-1 h-1.5 rounded-full bg-surface-container-highest overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                  {current}/{total}
                </span>
              </div>
            )}
          </div>
          {typeof score === "number" && (
            <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold tabular-nums">
              {score} pkt
            </span>
          )}
          {actions}
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 flex flex-col"
      >
        {children}
      </main>
    </div>
  );
}
