"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/nextjs";
import Flashcards from "@/components/Flashcards";
import { GameShell } from "@/components/layout/GameShell";
import { M3Button } from "@/components/ui/M3Button";
import { recordPhrasePractice, type GamePhrase } from "@/lib/gameUtils";

export default function FlashcardsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const courseId = params.courseId as string;

  const [phrases, setPhrases] = useState<GamePhrase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      setPhrases(data.phrases || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Wystąpił nieoczekiwany błąd"
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id, courseId]);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  const handleGoBack = () => {
    router.push(`/course/${courseId}`);
  };

  const handleRecordResult = (phraseId: string, correct: boolean) => {
    void recordPhrasePractice(phraseId, correct);
  };

  if (loading) {
    return (
      <GameShell title="Fiszki" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </GameShell>
    );
  }

  if (error || phrases.length === 0) {
    return (
      <GameShell title="Fiszki" onExit={handleGoBack}>
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-8 text-center max-w-sm w-full">
            <p className="text-on-surface mb-4">
              {error || "Brak dostępnych fraz do nauki."}
            </p>
            <M3Button variant="filled" onClick={handleGoBack}>
              Powrót do kursu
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
      onRecordResult={handleRecordResult}
    />
  );
}
