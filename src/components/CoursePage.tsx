"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleFlag } from "react-circle-flags";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudOff,
  Download,
  HelpCircle,
  Languages,
  Layers,
  Link2,
  Loader2,
  Plus,
  Puzzle,
  Search,
  Sparkles,
  TextCursorInput,
  Trash2,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import { AppShell } from "./layout/AppShell";
import { M3Button } from "./ui/M3Button";
import { useSnackbar } from "./ui/SnackbarProvider";
import { resolveSpeechLang, speakText, stopSpeaking } from "@/lib/speech";
import { getCountryCodeForLanguage } from "@/lib/languages";

interface Phrase {
  phrase_id: string;
  phrase_text: string;
  translated_text: string;
  phonetic_transcription?: string;
  language_code?: string;
  audio_url?: string | null;
  image_url?: string;
  context?: string;
  topic_label?: string;
  practiced?: boolean;
  correct?: boolean;
  last_practiced_at?: string;
}

interface CourseData {
  id: string;
  title: string;
  description?: string;
  bannerUrl?: string | null;
  phrases: Phrase[];
  progress: number;
}

interface CoursePageProps {
  courseId?: string;
  courseName?: string;
  courseTitle?: string;
  progress?: number;
  phrases?: Phrase[];
  onGoBack?: () => void;
  onOpenFlashcards?: () => void;
  onOpenImageCaptionGame?: () => void;
  onMarkAsPracticed?: (phraseId: string, correct?: boolean) => void;
  onPlayAudio?: (text: string, language?: string) => void;
}

type PhraseFilter = "all" | "todo" | "mastered";

const PRIORITY_LABELS: Record<string, string> = {
  critical: "Kluczowe",
  high: "Ważne",
  medium: "Średnie",
  low: "Dodatkowe",
};

function formatTopicLabel(label?: string): string | null {
  if (!label) return null;
  const key = label.trim().toLowerCase();
  return PRIORITY_LABELS[key] ?? label;
}

const OFFLINE_CACHE_KEY = "course_offline_cache";

const saveToOfflineCache = async (courseData: CourseData, courseId: string) => {
  try {
    const offlineData = {
      courseId,
      courseData,
      timestamp: Date.now(),
    };

    localStorage.setItem(`${OFFLINE_CACHE_KEY}_${courseId}`, JSON.stringify(offlineData));
    return true;
  } catch (error) {
    console.error("Błąd podczas zapisywania do cache:", error);
    return false;
  }
};

const loadFromOfflineCache = (courseId: string): CourseData | null => {
  try {
    const cachedData = localStorage.getItem(`${OFFLINE_CACHE_KEY}_${courseId}`);
    if (!cachedData) return null;
    const parsed = JSON.parse(cachedData);
    return parsed.courseData ?? null;
  } catch {
    return null;
  }
};

const isOfflineDataAvailable = (courseId: string): boolean =>
  typeof window !== "undefined" &&
  localStorage.getItem(`${OFFLINE_CACHE_KEY}_${courseId}`) !== null;

const CoursePage: React.FC<CoursePageProps> = ({
  courseId,
  courseName: propCourseName,
  progress: propProgress,
  phrases: propPhrases,
  onGoBack,
  onOpenFlashcards,
  onOpenImageCaptionGame,
  onMarkAsPracticed: propOnMarkAsPracticed,
  onPlayAudio,
}) => {
  const { user } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showSnackbar } = useSnackbar();
  const targetLang = searchParams?.get("targetLang") || "en";

  const [courseData, setCourseData] = useState<CourseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedPhrases, setExpandedPhrases] = useState<Set<string>>(new Set());
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [isSavingForOffline, setIsSavingForOffline] = useState(false);
  const [offlineDataSaved, setOfflineDataSaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<PhraseFilter>("all");

  // Course continuation modal state
  const [showContinueModal, setShowContinueModal] = useState(false);
  const [continueTopic, setContinueTopic] = useState("Restauracja i jedzenie");
  const [continueLevel, setContinueLevel] = useState("intermediate");
  const [continueCount, setContinueCount] = useState<number>(10);
  const [isContinuing, setIsContinuing] = useState(false);

  // Course deletion confirmation modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleGenerateContinuation = async () => {
    if (!courseId || !continueTopic.trim() || isContinuing) return;
    setIsContinuing(true);
    try {
      const response = await fetch(`/api/courses/${courseId}/continue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: continueTopic.trim(),
          proficiency_level: continueLevel,
          count: continueCount,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.error || "Nie udało się wygenerować kontynuacji kursu."
        );
      }
      const newPhrases: Phrase[] = Array.isArray(data.phrases)
        ? data.phrases
        : [];
      setCourseData((prev) => {
        if (!prev) return prev;
        const merged = [...prev.phrases, ...newPhrases];
        return { ...prev, phrases: merged };
      });
      setShowContinueModal(false);
      showSnackbar(
        `Dodano ${newPhrases.length} nowych zwrotów do kursu.`,
        "success"
      );
    } catch (err) {
      showSnackbar(
        err instanceof Error
          ? err.message
          : "Błąd podczas generowania kontynuacji.",
        "error"
      );
    } finally {
      setIsContinuing(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!courseId || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/courses/${courseId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Nie udało się usunąć kursu.");
      }
      try {
        localStorage.removeItem(`${OFFLINE_CACHE_KEY}_${courseId}`);
      } catch {
        // Ignore storage errors
      }
      showSnackbar("Kurs został usunięty.", "success");
      router.push("/main-page");
    } catch (err) {
      showSnackbar(
        err instanceof Error ? err.message : "Błąd podczas usuwania kursu.",
        "error"
      );
      setIsDeleting(false);
    }
  };

  const calculateProgress = useCallback((phrases: Phrase[]): number => {
    if (phrases.length === 0) return 0;
    const practicedCount = phrases.filter((p) => p.practiced).length;
    return Math.round((practicedCount / phrases.length) * 100);
  }, []);

  const fetchCourseData = useCallback(async () => {
    if (!courseId) return;

    setLoading(true);
    setError(null);

    if (!navigator.onLine || isOfflineMode) {
      const cached = loadFromOfflineCache(courseId);
      if (cached) {
        setCourseData(cached);
        setIsOfflineMode(true);
        setLoading(false);
        return;
      }
      if (!navigator.onLine) {
        setError("Brak połączenia z internetem i brak zapisanych danych offline.");
        setLoading(false);
        return;
      }
    }

    if (!user?.id) return;

    try {
      const response = await fetch(`/api/courses/${courseId}`);
      if (!response.ok) {
        throw new Error("Nie udało się pobrać danych kursu.");
      }

      const data = await response.json();
      setCourseData({
        id: data.course.id,
        title: data.course.title,
        description: data.course.description,
        bannerUrl: data.course.bannerUrl ?? null,
        phrases: data.phrases,
        progress: data.course.progress,
      });
      setOfflineDataSaved(isOfflineDataAvailable(courseId));
    } catch (err) {
      const cached = loadFromOfflineCache(courseId);
      if (cached) {
        setCourseData(cached);
        setIsOfflineMode(true);
        showSnackbar("Używasz zapisanej wersji offline tego kursu.", "default");
      } else {
        setError(err instanceof Error ? err.message : "Wystąpił nieoczekiwany błąd.");
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id, courseId, isOfflineMode, showSnackbar]);

  const updatePhraseProgress = useCallback(
    async (phraseId: string, correct: boolean = true) => {
      try {
        const response = await fetch(`/api/phrases/${phraseId}/practice`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ correct }),
        });

        if (!response.ok) {
          throw new Error("Nie udało się zaktualizować postępu");
        }

        setCourseData((prev) => {
          if (!prev) return prev;
          const updatedPhrases = prev.phrases.map((phrase) =>
            phrase.phrase_id === phraseId
              ? {
                  ...phrase,
                  practiced: true,
                  correct,
                  last_practiced_at: new Date().toISOString(),
                }
              : phrase
          );
          return {
            ...prev,
            phrases: updatedPhrases,
            progress: calculateProgress(updatedPhrases),
          };
        });

        showSnackbar(
          correct ? "Oznaczono jako opanowane!" : "Zapisano do powtórki.",
          correct ? "success" : "default"
        );
        propOnMarkAsPracticed?.(phraseId, correct);
      } catch (err) {
        console.error("Error updating phrase progress:", err);
        showSnackbar("Nie udało się zaktualizować postępu frazy.", "error");
      }
    },
    [propOnMarkAsPracticed, calculateProgress, showSnackbar]
  );

  useEffect(() => {
    const handleOnline = () => setIsOfflineMode(false);
    const handleOffline = () => setIsOfflineMode(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (user === undefined) return;
    if (courseId && user?.id) {
      fetchCourseData();
    }
  }, [fetchCourseData, courseId, user]);

  useEffect(() => {
    setLoading(true);
  }, [courseId]);

  const toggleTranslation = useCallback((phraseId: string) => {
    setExpandedPhrases((prev) => {
      const next = new Set(prev);
      if (next.has(phraseId)) next.delete(phraseId);
      else next.add(phraseId);
      return next;
    });
  }, []);

  const effectiveTargetLang =
    courseData?.phrases[0]?.language_code ||
    propPhrases?.[0]?.language_code ||
    targetLang;

  useEffect(() => () => stopSpeaking(), []);

  const handlePlayAudio = useCallback(
    (text: string, language?: string) => {
      const resolvedLang = resolveSpeechLang(language || effectiveTargetLang);
      if (onPlayAudio) {
        onPlayAudio(text, resolvedLang);
        return;
      }

      const spoken = speakText(text, resolvedLang);
      if (!spoken) {
        showSnackbar(
          "Twoja przeglądarka nie obsługuje syntezatora mowy (Web Speech API).",
          "error"
        );
      }
    },
    [onPlayAudio, effectiveTargetLang, showSnackbar]
  );

  const handleSaveForOffline = useCallback(async () => {
    if (!courseData || !courseId) return;
    setIsSavingForOffline(true);
    const success = await saveToOfflineCache(courseData, courseId);
    if (success) {
      setOfflineDataSaved(true);
      showSnackbar("Kurs został zapisany do trybu offline.", "success");
    } else {
      showSnackbar("Nie udało się zapisać kursu offline.", "error");
    }
    setIsSavingForOffline(false);
  }, [courseData, courseId, showSnackbar]);

  const courseName = propCourseName || courseData?.title || "Kurs językowy";
  const progress = propProgress ?? courseData?.progress ?? 0;
  const phrases = useMemo(
    () => propPhrases || courseData?.phrases || [],
    [propPhrases, courseData?.phrases]
  );

  const filteredPhrases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return phrases.filter((phrase) => {
      if (filter === "mastered" && !(phrase.practiced && phrase.correct)) {
        return false;
      }
      if (filter === "todo" && phrase.practiced && phrase.correct) {
        return false;
      }
      if (!q) return true;
      return (
        phrase.phrase_text.toLowerCase().includes(q) ||
        phrase.translated_text.toLowerCase().includes(q) ||
        (phrase.topic_label?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [phrases, searchQuery, filter]);

  const practicedCount = phrases.filter((p) => p.practiced && p.correct).length;
  const computedProgress =
    phrases.length > 0
      ? Math.round((practicedCount / phrases.length) * 100)
      : (propProgress ?? 0);

  const practiceModes = useMemo(
    () => [
      {
        id: "flashcards",
        title: "Fiszki",
        description: "Aktywne powtórki z wymową",
        href: courseId ? `/flashcards/${courseId}` : "/flashcards",
        icon: Layers,
        tone: "bg-primary-container text-on-primary-container",
        onClick: onOpenFlashcards,
      },
      {
        id: "gap-filler",
        title: "Uzupełnij luki i słuchaj",
        description: "Słuchaj wymowy i wpisz brakujące słowo",
        href: courseId ? `/gap-filler/${courseId}` : "/gap-filler",
        icon: TextCursorInput,
        tone: "bg-secondary-container text-on-secondary-container",
      },
      {
        id: "image-caption",
        title: "Połącz pary",
        description: "Dopasuj zwroty w parach z wymową",
        href: courseId ? `/image-caption-game/${courseId}` : "/image-caption-game",
        icon: Link2,
        tone: "bg-tertiary-container text-on-tertiary-container",
        onClick: onOpenImageCaptionGame,
      },
      {
        id: "sentence-translator",
        title: "Ułóż zdanie",
        description: "Zbuduj zdanie z rozsypanki z pułapkami",
        href: courseId ? `/sentence-translator/${courseId}` : "/sentence-translator",
        icon: Puzzle,
        tone: "bg-primary-container text-on-primary-container",
      },
      {
        id: "translation-game",
        title: "Szybki quiz",
        description: "Wybierz tłumaczenie (PL → Obcy / Obcy → PL)",
        href: courseId ? `/translation-game/${courseId}` : "/translation-game",
        icon: Languages,
        tone: "bg-secondary-container text-on-secondary-container",
      },
    ],
    [courseId, onOpenFlashcards, onOpenImageCaptionGame]
  );

  return (
    <AppShell
      title={courseName}
      subtitle={`${phrases.length} zwrotów`}
      showBack
      onBack={onGoBack ?? (() => router.push("/main-page"))}
    >
      {loading ? (
        <div className="flex flex-col gap-4">
          <div className="h-32 rounded-3xl bg-surface-container-low animate-pulse" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-surface-container-low animate-pulse" />
            ))}
          </div>
          <div className="h-20 rounded-2xl bg-surface-container-low animate-pulse" />
        </div>
      ) : error ? (
        <div className="rounded-3xl bg-error-container text-on-error-container p-6 text-center max-w-md mx-auto">
          <p className="font-medium mb-4">{error}</p>
          <M3Button variant="filled" onClick={fetchCourseData}>
            Spróbuj ponownie
          </M3Button>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Course Overview Card */}
          <section className="relative overflow-hidden rounded-3xl bg-surface-container-low border border-outline-variant/40 p-5 sm:p-6 flex flex-col gap-5">
            {courseData?.bannerUrl && (
              <>
                <img
                  src={courseData.bannerUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none opacity-55 dark:opacity-40"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-surface-container-low/95 via-surface-container-low/80 to-surface-container-low/25 pointer-events-none"
                />
              </>
            )}
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-surface-container-lowest flex items-center justify-center shrink-0">
                <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center">
                  <CircleFlag
                    countryCode={getCountryCodeForLanguage(effectiveTargetLang)}
                    height={40}
                  />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="text-lg font-medium text-on-surface">
                    {courseName}
                  </h2>
                  {isOfflineMode && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-xs font-medium">
                      <CloudOff className="w-3 h-3" aria-hidden="true" />
                      Offline
                    </span>
                  )}
                </div>
                {courseData?.description && (
                  <p className="text-sm text-on-surface-variant mb-3">
                    {courseData.description}
                  </p>
                )}
                <div className="flex items-center gap-3 max-w-md">
                  <progress
                    className="sr-only"
                    value={computedProgress}
                    max={100}
                    aria-label={`Opanowanie kursu: ${computedProgress}%`}
                  />
                  <div
                    aria-hidden="true"
                    className="flex-1 h-2 rounded-full bg-surface-container-highest overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${computedProgress}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
                    {practicedCount}/{phrases.length} ({computedProgress}%)
                  </span>
                </div>
              </div>
            </div>

            {courseId && (
              <div className="relative z-10 pt-4 border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <M3Button
                    variant="filled"
                    size="sm"
                    onClick={() => setShowContinueModal(true)}
                    disabled={isOfflineMode}
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Kontynuuj kurs
                  </M3Button>
                  <M3Button
                    variant={offlineDataSaved ? "tonal" : "outlined"}
                    size="sm"
                    onClick={handleSaveForOffline}
                    disabled={isSavingForOffline}
                  >
                    {isOfflineMode ? (
                      <WifiOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Download className="w-4 h-4" aria-hidden="true" />
                    )}
                    {isSavingForOffline
                      ? "Zapisywanie..."
                      : offlineDataSaved
                      ? "Zapisano offline"
                      : "Zapisz offline"}
                  </M3Button>
                </div>

                <M3Button
                  variant="text"
                  size="sm"
                  onClick={() => setShowDeleteModal(true)}
                  className="!text-error hover:!bg-error-container/40"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Usuń kurs
                </M3Button>
              </div>
            )}
          </section>

          {/* Direct Practice Modes Grid */}
          <section aria-labelledby="practice-heading">
            <h2
              id="practice-heading"
              className="text-lg font-medium text-on-surface mb-3"
            >
              Tryby nauki
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {practiceModes.map((mode) => {
                const Icon = mode.icon;
                const cardClass =
                  "m3-state-layer flex items-start gap-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 p-4 text-left transition-colors cursor-pointer";

                if (mode.onClick) {
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={mode.onClick}
                      className={cardClass}
                    >
                      <span
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${mode.tone}`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-on-surface">
                          {mode.title}
                        </span>
                        <span className="block text-xs text-on-surface-variant mt-0.5">
                          {mode.description}
                        </span>
                      </span>
                    </button>
                  );
                }

                return (
                  <Link key={mode.id} href={mode.href} className={cardClass}>
                    <span
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${mode.tone}`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-on-surface">
                        {mode.title}
                      </span>
                      <span className="block text-xs text-on-surface-variant mt-0.5">
                        {mode.description}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Phrasebook Section */}
          <section aria-labelledby="phrases-heading">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h2
                id="phrases-heading"
                className="text-lg font-medium text-on-surface"
              >
                Słowniczek zwrotów
              </h2>

              <div className="relative w-full sm:w-64">
                <label htmlFor="phrase-search" className="sr-only">
                  Szukaj zwrotu
                </label>
                <Search
                  className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="phrase-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Szukaj zwrotu lub tematu..."
                  className="w-full h-10 pl-10 pr-4 rounded-full bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {/* M3 Filter Chips */}
            <div
              role="group"
              aria-label="Filtruj zwroty"
              className="flex flex-wrap gap-2 mb-4"
            >
              {(
                [
                  { id: "all", label: `Wszystkie (${phrases.length})` },
                  {
                    id: "todo",
                    label: `Do nauki (${phrases.length - practicedCount})`,
                  },
                  { id: "mastered", label: `Opanowane (${practicedCount})` },
                ] as const
              ).map((chip) => {
                const selected = filter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFilter(chip.id)}
                    className={`m3-state-layer h-8 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? "bg-secondary-container text-on-secondary-container"
                        : "bg-transparent border border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3" role="list">
              {filteredPhrases.length === 0 ? (
                <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-8 text-center text-on-surface-variant text-sm">
                  Brak zwrotów spełniających wybrane kryteria.
                </div>
              ) : (
                filteredPhrases.map((phrase, index) => {
                  const isExpanded = expandedPhrases.has(phrase.phrase_id);
                  const isMastered = Boolean(phrase.practiced && phrase.correct);

                  return (
                    <div
                      key={phrase.phrase_id || `phrase-${index}`}
                      role="listitem"
                      className="rounded-2xl bg-surface-container-low border border-outline-variant/40 overflow-hidden"
                    >
                      <div className="p-4 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            handlePlayAudio(
                              phrase.translated_text,
                              phrase.language_code || targetLang
                            )
                          }
                          aria-label={`Odsłuchaj: ${phrase.translated_text}`}
                          className="m3-state-layer w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-5 h-5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleTranslation(phrase.phrase_id)}
                          aria-expanded={isExpanded}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-on-surface">
                              {phrase.translated_text}
                            </span>
                            {formatTopicLabel(phrase.topic_label) && (
                              <span className="px-2 py-0.5 rounded-md bg-surface-container-high text-on-surface-variant text-[11px] font-medium">
                                {formatTopicLabel(phrase.topic_label)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {phrase.phrase_text}
                          </p>
                          {phrase.phonetic_transcription && (
                            <p className="text-xs text-primary/80 mt-0.5 font-mono">
                              /{phrase.phonetic_transcription}/
                            </p>
                          )}
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updatePhraseProgress(phrase.phrase_id, !isMastered)
                            }
                            aria-label={
                              isMastered
                                ? "Oznacz jako do powtórki"
                                : "Oznacz jako opanowane"
                            }
                            className={`m3-state-layer p-2 rounded-full cursor-pointer ${
                              isMastered
                                ? "text-primary"
                                : "text-on-surface-variant"
                            }`}
                          >
                            {isMastered ? (
                              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                            ) : (
                              <HelpCircle className="w-5 h-5" aria-hidden="true" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleTranslation(phrase.phrase_id)}
                            aria-label={isExpanded ? "Zwiń szczegóły" : "Rozwiń szczegóły"}
                            aria-expanded={isExpanded}
                            className="m3-state-layer p-2 rounded-full text-on-surface-variant cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-5 h-5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-5 h-5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-outline-variant/40 bg-surface-container/60 flex flex-col sm:flex-row gap-4">
                          {phrase.image_url && (
                            <img
                              src={phrase.image_url}
                              alt={phrase.translated_text}
                              className="w-full sm:w-28 h-28 object-cover rounded-xl shrink-0"
                            />
                          )}
                          <div className="flex-1 flex flex-col gap-2 text-sm">
                            {phrase.context && (
                              <p className="text-on-surface-variant">
                                <strong className="font-medium text-on-surface">
                                  Kontekst:{" "}
                                </strong>
                                {phrase.context}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-2 mt-auto pt-1">
                              <M3Button
                                variant="tonal"
                                size="sm"
                                onClick={() =>
                                  handlePlayAudio(
                                    phrase.translated_text,
                                    phrase.language_code || targetLang
                                  )
                                }
                              >
                                <Volume2 className="w-4 h-4" aria-hidden="true" />
                                Wymowa
                              </M3Button>
                              <M3Button
                                variant="outlined"
                                size="sm"
                                onClick={() =>
                                  updatePhraseProgress(phrase.phrase_id, true)
                                }
                              >
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                Umiem to
                              </M3Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {courseId && !isOfflineMode && (
              <div className="mt-5 flex justify-center">
                <M3Button
                  variant="tonal"
                  size="md"
                  onClick={() => setShowContinueModal(true)}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Dodaj kolejne zwroty do kursu
                </M3Button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Course Continuation Modal */}
      {showContinueModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="continue-course-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="rounded-3xl bg-surface-container-high border border-outline-variant/50 p-6 max-w-md w-full space-y-5 shadow-xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="continue-course-title"
                  className="text-lg font-medium text-on-surface flex items-center gap-2"
                >
                  <Sparkles className="w-5 h-5 text-primary" aria-hidden="true" />
                  Kontynuacja kursu
                </h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Wygeneruj nowe, niepowtarzające się zwroty i dopisz je do tego kursu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isContinuing && setShowContinueModal(false)}
                aria-label="Zamknij"
                className="m3-state-layer p-1.5 rounded-full text-on-surface-variant cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Topic */}
            <div className="space-y-2">
              <label
                htmlFor="continue-topic-input"
                className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
              >
                Temat nowych słówek
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Restauracja i jedzenie",
                  "Hotel i nocleg",
                  "Transport i lotnisko",
                  "Zakupy",
                  "Small talk",
                  "Nagłe wypadki",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isContinuing}
                    onClick={() => setContinueTopic(preset)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      continueTopic === preset
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                id="continue-topic-input"
                type="text"
                value={continueTopic}
                onChange={(e) => setContinueTopic(e.target.value)}
                disabled={isContinuing}
                placeholder="Lub wpisz własny temat (np. u lekarza, na plaży)..."
                className="w-full h-11 px-4 rounded-2xl bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none"
              />
            </div>

            {/* Proficiency Level */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Poziom zaawansowania
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "beginner", label: "A1" },
                  { id: "elementary", label: "A2" },
                  { id: "intermediate", label: "B1" },
                  { id: "upper-intermediate", label: "B2" },
                  { id: "advanced", label: "C1" },
                  { id: "proficiency", label: "C2" },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={isContinuing}
                    onClick={() => setContinueLevel(lvl.id)}
                    className={`py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                      continueLevel === lvl.id
                        ? "bg-primary-container border-primary text-on-primary-container"
                        : "bg-surface-container border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Count */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Liczba nowych zwrotów
              </p>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 15, 20].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={isContinuing}
                    onClick={() => setContinueCount(n)}
                    className={`py-2 rounded-xl text-sm font-medium border tabular-nums transition-colors cursor-pointer ${
                      continueCount === n
                        ? "bg-secondary-container border-primary text-on-secondary-container"
                        : "bg-surface-container border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <M3Button
                variant="text"
                size="sm"
                onClick={() => setShowContinueModal(false)}
                disabled={isContinuing}
              >
                Anuluj
              </M3Button>
              <M3Button
                variant="filled"
                size="md"
                onClick={handleGenerateContinuation}
                disabled={isContinuing || !continueTopic.trim()}
              >
                {isContinuing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Generowanie...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    Wygeneruj ({continueCount})
                  </>
                )}
              </M3Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Course Confirmation Modal */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-course-dialog-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="rounded-3xl bg-surface-container-high border border-outline-variant/50 p-6 max-w-sm w-full space-y-4 shadow-xl">
            <h2
              id="delete-course-dialog-title"
              className="text-lg font-medium text-on-surface"
            >
              Usunąć ten kurs?
            </h2>
            <p className="text-sm text-on-surface-variant">
              Kurs „{courseName}” wraz ze wszystkimi zwrotami i postępem nauki
              zostanie trwale usunięty. Tej operacji nie można cofnąć.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <M3Button
                variant="text"
                size="sm"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
              >
                Anuluj
              </M3Button>
              <M3Button
                variant="filled"
                size="sm"
                onClick={handleDeleteCourse}
                disabled={isDeleting}
                className="!bg-error !text-on-error"
              >
                {isDeleting ? "Usuwanie..." : "Usuń kurs"}
              </M3Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default CoursePage;
