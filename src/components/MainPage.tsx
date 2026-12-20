"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  Plus,
  Sparkles,
} from "lucide-react";
import { CircleFlag } from "react-circle-flags";
import {
  SUPPORTED_LANGUAGES,
  findLanguage,
  getPolishLanguageName,
} from "@/lib/languages";
import { AppShell } from "./layout/AppShell";
import { M3Button } from "./ui/M3Button";
import { UserAvatar } from "./ui/UserAvatar";
import { useUserProfile } from "./providers/UserProfileProvider";
import DailyQuote from "./ui/DailyQuote";
import DailyFact from "./ui/DailyFact";

interface RawCourse {
  id: string | number;
  title?: string;
  description?: string;
  source_lang?: string;
  target_lang?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
  targetLanguageCode?: string | null;
  progress?: number;
  userId?: string;
  createdAt?: Date;
  updatedAt?: Date;
  _count?: { phrases?: number };
}

interface CourseItem {
  id: string | number;
  title: string;
  description: string;
  sourceLanguage: string;
  targetLanguage: string;
  targetFlag: React.ReactNode;
  progress: number;
  phrases: number;
}

function getLanguageFlag(language: string, size = 36): React.ReactNode {
  const matched = findLanguage(language);
  if (matched) {
    return (
      <span
        style={{ width: size, height: size }}
        className="rounded-full overflow-hidden inline-flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <CircleFlag countryCode={matched.countryCode} height={size} alt="" />
      </span>
    );
  }
  const lang = language?.trim();
  return (
    <div
      style={{ width: size, height: size }}
      className="bg-surface-container-highest text-on-surface-variant rounded-full flex items-center justify-center font-semibold text-xs shrink-0"
    >
      {lang ? lang.slice(0, 2).toUpperCase() : "??"}
    </div>
  );
}

function extractLanguagesFromCourse(course: RawCourse): {
  sourceLanguage: string;
  targetLanguage: string;
} {
  const title = course.title || "";
  const description = course.description || "";

  if (course.targetLanguageCode) {
    return {
      sourceLanguage: "Polish",
      targetLanguage: course.targetLanguageCode,
    };
  }

  if (course.source_lang && course.target_lang) {
    return { sourceLanguage: course.source_lang, targetLanguage: course.target_lang };
  }
  if (course.sourceLanguage && course.targetLanguage) {
    return {
      sourceLanguage: course.sourceLanguage,
      targetLanguage: course.targetLanguage,
    };
  }

  const titleMatch = title.match(/^(\w+)\s+to\s+(\w+)/i);
  if (titleMatch) {
    return { sourceLanguage: titleMatch[1], targetLanguage: titleMatch[2] };
  }

  const titleDashMatch = title.match(/^(\w+)[-–—→]\s*(\w+)/i);
  if (titleDashMatch) {
    return { sourceLanguage: titleDashMatch[1], targetLanguage: titleDashMatch[2] };
  }

  const descMatch = description.match(/(\w+)\s+to\s+(\w+)/i);
  if (descMatch) {
    return { sourceLanguage: descMatch[1], targetLanguage: descMatch[2] };
  }

  const essentialMatch = description.match(/Essential\s+(\w+)\s+phrases/i);
  if (essentialMatch) {
    return { sourceLanguage: "Polish", targetLanguage: essentialMatch[1] };
  }

  const found = SUPPORTED_LANGUAGES.filter((lang) => {
    const haystack = `${title} ${description}`.toLowerCase();
    return (
      haystack.includes(lang.englishName.toLowerCase()) ||
      haystack.includes(lang.polishName.toLowerCase()) ||
      haystack.includes(lang.nativeName.toLowerCase())
    );
  });

  if (found.length >= 2) {
    return { sourceLanguage: found[0].englishName, targetLanguage: found[1].englishName };
  }
  if (found.length === 1) {
    return { sourceLanguage: "Polish", targetLanguage: found[0].englishName };
  }

  return { sourceLanguage: "Polish", targetLanguage: "English" };
}

function calculateCourseStats(course: RawCourse): { progress: number; phrases: number } {
  return {
    progress: typeof course.progress === "number" ? course.progress : 0,
    phrases: course._count?.phrases ?? 0,
  };
}

const MainPage = () => {
  const router = useRouter();
  const {
    displayName,
    avatarSrc,
    avatarSeed,
    loading: userLoading,
  } = useUserProfile();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await fetch("/api/courses");
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            const formatted: CourseItem[] = data.map((course: RawCourse) => {
              const languages = extractLanguagesFromCourse(course);
              const stats = calculateCourseStats(course);
              const sourcePl = getPolishLanguageName(languages.sourceLanguage);
              const targetPl = getPolishLanguageName(languages.targetLanguage);
              return {
                id: course.id,
                title: course.title || `${sourcePl} → ${targetPl}`,
                description: course.description || "Spersonalizowany kurs językowy",
                sourceLanguage: sourcePl,
                targetLanguage: targetPl,
                targetFlag: getLanguageFlag(languages.targetLanguage, 44),
                progress: stats.progress,
                phrases: stats.phrases,
              };
            });
            setCourses(formatted);
          } else {
            setCourses([]);
          }
        } else {
          setCourses([]);
        }
      } catch (error) {
        console.error("Error fetching courses:", error);
        setCourses([]);
      } finally {
        setCoursesLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const heroCourse = courses[0] ?? null;

  const openCourse = (course: CourseItem) => {
    router.push(
      `/course/${course.id}?targetLang=${encodeURIComponent(course.targetLanguage)}`
    );
  };

  return (
    <AppShell
      title="Lingaway"
      actions={
        <Link
          href="/profile"
          aria-label="Przejdź do profilu"
          className="m3-state-layer rounded-full inline-flex items-center justify-center"
        >
          <UserAvatar
            src={avatarSrc}
            name={displayName || "Użytkownik"}
            seed={avatarSeed}
            size="sm"
          />
        </Link>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Greeting & quick action */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            {userLoading ? (
              <div className="h-9 w-48 rounded-lg bg-surface-container-highest animate-pulse" />
            ) : (
              <h2 className="text-2xl sm:text-[28px] leading-9 font-medium text-on-surface">
                {displayName ? `Cześć, ${displayName}!` : "Witaj ponownie!"}
              </h2>
            )}
            <p className="text-sm text-on-surface-variant mt-0.5">
              Kontynuuj naukę lub stwórz nowy kurs dopasowany do Twojej podróży.
            </p>
          </div>
          <M3Button
            variant="tonal"
            onClick={() => router.push("/onboarding")}
            className="self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nowy kurs
          </M3Button>
        </section>

        {/* Hero Continue Learning Card or Empty State */}
        {coursesLoading ? (
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-6 animate-pulse h-44" />
        ) : heroCourse ? (
          <section
            aria-label="Kontynuuj naukę"
            className="rounded-3xl bg-primary-container/50 border border-primary/20 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5"
          >
            <div className="w-16 h-16 rounded-2xl bg-surface-container-lowest flex items-center justify-center shrink-0 shadow-xs">
              {getLanguageFlag(heroCourse.targetLanguage, 44)}
            </div>
            <div className="flex-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary mb-1">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Kontynuuj naukę
              </span>
              <h3 className="text-xl font-medium text-on-surface truncate">
                {heroCourse.sourceLanguage} → {heroCourse.targetLanguage}
              </h3>
              <p className="text-sm text-on-surface-variant line-clamp-2 mt-0.5">
                {heroCourse.description}
              </p>
              <div className="mt-3 flex items-center gap-3 max-w-sm">
                <progress
                  className="sr-only"
                  value={heroCourse.progress}
                  max={100}
                  aria-label={`Postęp kursu: ${heroCourse.progress}%`}
                />
                <div
                  aria-hidden="true"
                  className="flex-1 h-2 rounded-full bg-surface-container-highest overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${heroCourse.progress}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
                  {heroCourse.progress}%
                </span>
              </div>
            </div>
            <M3Button
              variant="filled"
              size="lg"
              onClick={() => openCourse(heroCourse)}
              className="w-full sm:w-auto shrink-0"
            >
              Ucz się dalej
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </M3Button>
          </section>
        ) : (
          <section className="rounded-3xl bg-surface-container-low border border-outline-variant/50 p-8 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center">
              <Sparkles className="w-8 h-8" aria-hidden="true" />
            </div>
            <div className="max-w-md">
              <h3 className="text-xl font-medium text-on-surface">
                Stwórz swój pierwszy kurs
              </h3>
              <p className="text-sm text-on-surface-variant mt-1">
                Wybierz język docelowy, cel podróży i czas nauki, a AI przygotuje
                dla Ciebie zestaw zwrotów z wymową i ilustracjami.
              </p>
            </div>
            <M3Button
              variant="filled"
              size="lg"
              onClick={() => router.push("/onboarding")}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Stwórz kurs
            </M3Button>
          </section>
        )}

        {/* Courses Grid */}
        {!coursesLoading && courses.length > 0 && (
          <section aria-labelledby="courses-heading">
            <div className="flex items-center justify-between mb-3">
              <h2
                id="courses-heading"
                className="text-lg font-medium text-on-surface"
              >
                Twoje kursy
              </h2>
              <span className="text-xs font-medium text-on-surface-variant">
                {courses.length}{" "}
                {courses.length === 1
                  ? "kurs"
                  : courses.length < 5
                  ? "kursy"
                  : "kursów"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/course/${course.id}?targetLang=${encodeURIComponent(course.targetLanguage)}`}
                  className="m3-state-layer group bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 rounded-2xl p-5 flex flex-col gap-4 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-surface-container-lowest flex items-center justify-center shrink-0 overflow-hidden">
                      {course.targetFlag}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-on-surface font-medium text-sm">
                        <span className="truncate">{course.sourceLanguage}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0" aria-hidden="true" />
                        <span className="truncate text-primary">
                          {course.targetLanguage}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {course.phrases} zwrotów
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-on-surface-variant line-clamp-2 flex-1">
                    {course.description}
                  </p>

                  <div>
                    <div className="flex justify-between text-xs text-on-surface-variant mb-1.5">
                      <span>Postęp</span>
                      <span className="font-medium tabular-nums">
                        {course.progress}%
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${course.progress}%` }}
                      />
                    </div>
                  </div>

                  <span className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium group-hover:brightness-95 transition-all">
                    Otwórz kurs
                  </span>
                </Link>
              ))}

              <button
                type="button"
                onClick={() => router.push("/onboarding")}
                className="m3-state-layer min-h-[196px] rounded-2xl border border-dashed border-outline bg-transparent hover:bg-surface-container-low/60 p-5 flex flex-col items-center justify-center gap-2 text-primary cursor-pointer transition-colors"
              >
                <span className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                  <Plus className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-medium">Dodaj nowy kurs</span>
                <span className="text-xs text-on-surface-variant">
                  Wygeneruj zestaw z AI
                </span>
              </button>
            </div>
          </section>
        )}

        {/* Daily Inspiration */}
        <section aria-labelledby="daily-heading">
          <h2
            id="daily-heading"
            className="text-lg font-medium text-on-surface mb-3"
          >
            Codzienna inspiracja
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DailyQuote />
            <DailyFact />
          </div>
        </section>
      </div>
    </AppShell>
  );
};

export default MainPage;
