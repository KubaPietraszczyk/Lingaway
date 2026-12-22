"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { CircleFlag } from "react-circle-flags";
import { ArrowRight, BookOpen, Plus, Search } from "lucide-react";
import CoursePage from "@/components/CoursePage";
import { AppShell } from "@/components/layout/AppShell";
import { SUPPORTED_LANGUAGES, findLanguage } from "@/lib/languages";
import { listAllOfflineCourses } from "@/lib/offlineStore";

interface CourseSummary {
  id: string;
  title: string;
  description?: string | null;
  progress?: number;
  targetLanguageCode?: string | null;
  _count?: { phrases?: number };
  phrases?: Array<{ phrase?: { languageCode?: string } }> | number;
  phraseCount?: number;
}

function getTargetCountryForCourse(course: CourseSummary): string {
  if (course.targetLanguageCode) {
    return findLanguage(course.targetLanguageCode)?.countryCode ?? "us";
  }
  if (Array.isArray(course.phrases) && course.phrases[0]?.phrase?.languageCode) {
    return (
      findLanguage(course.phrases[0].phrase.languageCode)?.countryCode ?? "us"
    );
  }
  const haystack = `${course.title} ${course.description ?? ""}`.toLowerCase();
  const arrowMatch = course.title.match(/(?:→|->|to)\s+([^\s•-]+)/i);
  if (arrowMatch?.[1]) {
    const matched = findLanguage(arrowMatch[1]);
    if (matched) return matched.countryCode;
  }
  const found = SUPPORTED_LANGUAGES.filter(
    (lang) =>
      haystack.includes(lang.polishName.toLowerCase()) ||
      haystack.includes(lang.englishName.toLowerCase()) ||
      haystack.includes(lang.nativeName.toLowerCase())
  );
  if (found.length >= 2) return found[1].countryCode;
  if (found.length === 1) return found[0].countryCode;
  return "us";
}

const CoursesDirectoryContent = () => {
  const { user, isLoaded } = useUser();
  const searchParams = useSearchParams();
  const explicitCourseId = searchParams.get("courseId");

  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedLang, setSelectedLang] = useState<string>("all");

  useEffect(() => {
    if (explicitCourseId) return;

    const loadOfflineFallback = (): CourseSummary[] =>
      listAllOfflineCourses().map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description ?? null,
        progress: c.progress,
        targetLanguageCode:
          c.targetLanguageCode ?? c.phrases[0]?.language_code ?? null,
        _count: { phrases: c.phrases.length },
        phraseCount: c.phrases.length,
      }));

    const isOnline = typeof navigator === "undefined" ? true : navigator.onLine;
    if (!isOnline) {
      setCourses(loadOfflineFallback());
      setLoading(false);
      return;
    }

    const fetchCourses = async () => {
      try {
        const res = await fetch("/api/courses");
        if (res.ok) {
          const data = await res.json();
          setCourses(Array.isArray(data) ? data : []);
        } else {
          setCourses(loadOfflineFallback());
        }
      } catch (err) {
        console.error("Error fetching courses:", err);
        setCourses(loadOfflineFallback());
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [explicitCourseId, user?.id]);

  const availableLanguages = useMemo(() => {
    const map = new Map<string, { code: string; polishName: string; flagEmoji: string }>();
    for (const c of courses) {
      const code = c.targetLanguageCode?.toLowerCase();
      if (!code || map.has(code)) continue;
      const def = findLanguage(code);
      if (def) {
        map.set(code, {
          code: def.code,
          polishName: def.polishName,
          flagEmoji: def.flagEmoji,
        });
      }
    }
    return Array.from(map.values()).toSorted((a, b) =>
      a.polishName.localeCompare(b.polishName, "pl")
    );
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesLang =
        selectedLang === "all" ||
        c.targetLanguageCode?.toLowerCase() === selectedLang;
      if (!matchesLang) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [courses, query, selectedLang]);

  if (explicitCourseId) {
    return <CoursePage courseId={explicitCourseId} />;
  }

  return (
    <AppShell
      title="Moje kursy"
      subtitle={loading ? undefined : `${courses.length} kursów`}
      actions={
        <Link
          href="/onboarding"
          className="m3-state-layer inline-flex items-center gap-1.5 min-h-9 px-4 rounded-full bg-primary text-on-primary text-xs font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Nowy kurs</span>
        </Link>
      }
    >
      <div className="flex flex-col gap-6">
        {courses.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="relative max-w-md">
              <label htmlFor="courses-search" className="sr-only">
                Szukaj kursu
              </label>
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="courses-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Szukaj kursu..."
                className="w-full h-11 pl-11 pr-4 rounded-full bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none"
              />
            </div>

            {availableLanguages.length >= 2 && (
              <div
                role="group"
                aria-label="Filtruj kursy według języka"
                className="flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  onClick={() => setSelectedLang("all")}
                  aria-pressed={selectedLang === "all"}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    selectedLang === "all"
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-low border border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Wszystkie ({courses.length})
                </button>
                {availableLanguages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setSelectedLang(lang.code)}
                    aria-pressed={selectedLang === lang.code}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      selectedLang === lang.code
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-low border border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {lang.flagEmoji} {lang.polishName}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 rounded-3xl bg-surface-container-low animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-10 text-center flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center">
              <BookOpen className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="max-w-sm">
              <h2 className="text-lg font-medium text-on-surface">
                {courses.length === 0
                  ? "Nie masz jeszcze żadnych kursów"
                  : "Brak pasujących kursów"}
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                {courses.length === 0
                  ? "Utwórz swój pierwszy kurs językowy dopasowany do celu podróży."
                  : `Nie znaleziono kursu dla frazy „${query}”.`}
              </p>
            </div>
            {courses.length === 0 && (
              <Link
                href="/onboarding"
                className="m3-state-layer inline-flex items-center gap-2 min-h-11 px-6 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Utwórz pierwszy kurs
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((course) => {
              const countryCode = getTargetCountryForCourse(course);
              const phraseCount =
                course._count?.phrases ??
                (Array.isArray(course.phrases)
                  ? course.phrases.length
                  : typeof course.phrases === "number"
                    ? course.phrases
                    : (course.phraseCount ?? 0));
              const progress = course.progress ?? 0;

              return (
                <Link
                  key={course.id}
                  href={`/course/${course.id}`}
                  className="m3-state-layer group rounded-3xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 p-5 flex flex-col gap-4 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-surface-container-lowest">
                      <CircleFlag countryCode={countryCode} height={44} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-base font-medium text-on-surface line-clamp-2">
                        {course.title}
                      </h2>
                      {course.description && (
                        <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">
                          {course.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-auto pt-2 flex items-center justify-between text-xs text-on-surface-variant">
                    <span className="tabular-nums">
                      {phraseCount > 0 ? `${phraseCount} zwrotów` : "Otwórz kurs"}
                      {` • ${progress}%`}
                    </span>
                    <span className="inline-flex items-center gap-1 text-primary font-medium group-hover:translate-x-0.5 transition-transform">
                      Ucz się
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default function CoursesDirectoryPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Moje kursy">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 rounded-3xl bg-surface-container-low animate-pulse"
              />
            ))}
          </div>
        </AppShell>
      }
    >
      <CoursesDirectoryContent />
    </Suspense>
  );
}
