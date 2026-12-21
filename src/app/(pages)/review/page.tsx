"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import Flashcards from "@/components/Flashcards";
import { GameShell } from "@/components/layout/GameShell";
import { M3Button } from "@/components/ui/M3Button";
import { recordPhrasePractice, type GamePhrase } from "@/lib/gameUtils";

export default function GlobalReviewPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const [phrases, setPhrases] = useState<GamePhrase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;
    if (!user?.id) {
      setLoading(false);
      return;
    }

    const loadReview = async () => {
      try {
        const res = await fetch("/api/phrases/review", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setPhrases(Array.isArray(data.phrases) ? data.phrases : []);
        }
      } catch (err) {
        console.error("Failed to fetch review phrases:", err);
      } finally {
        setLoading(false);
      }
    };

    loadReview();
  }, [isLoaded, user?.id]);

  const handleGoBack = () => router.push("/main-page");

  if (loading) {
    return (
      <GameShell title="Powtórka trudnych zwrotów" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </GameShell>
    );
  }

  if (phrases.length === 0) {
    return (
      <GameShell title="Powtórka trudnych zwrotów" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-8 text-center max-w-sm w-full space-y-4">
            <h2 className="text-lg font-medium text-on-surface">
              Wszystko opanowane!
            </h2>
            <p className="text-sm text-on-surface-variant">
              Nie masz obecnie żadnych błędnych ani przeterminowanych zwrotów do
              powtórki.
            </p>
            <M3Button variant="filled" onClick={handleGoBack}>
              Powrót na stronę główną
            </M3Button>
          </div>
        </div>
      </GameShell>
    );
  }

  return (
    <Flashcards
      phrases={phrases}
      onGoBack={handleGoBack}
      onRecordResult={(phraseId, correct) => {
        void recordPhrasePractice(phraseId, correct);
      }}
    />
  );
}
