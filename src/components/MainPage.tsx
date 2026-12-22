"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Plane,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { CircleFlag } from "react-circle-flags";
import {
  SUPPORTED_LANGUAGES,
  findLanguage,
  getPolishLanguageName,
} from "@/lib/languages";
import { listAllOfflineCourses } from "@/lib/offlineStore";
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
  targetLanguageCode: string | null;
  targetFlag: React.ReactNode;
  progress: number;
  phrases: number;
}

interface TripInfo {
  id: string;
  destinationLanguageCode: string;
  departureDate: string;
  returnDate: string;
}

interface ReminderItem {
  id: string;
  type: string;
  scheduledAt: string;
  content: string;
  isSent: boolean;
}

function getTripCountdownLabel(trip: TripInfo): {
  badge: string;
  subtitle: string;
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dep = new Date(`${trip.departureDate}T00:00:00`);
  const ret = trip.returnDate ? new Date(`${trip.returnDate}T00:00:00`) : null;
  const daysToDep = Math.round((dep.getTime() - today.getTime()) / 86_400_000);

  if (daysToDep > 1) {
    return {
      badge: `Wylot za ${daysToDep} dni`,
      subtitle: `Planowany wyjazd: ${dep.toLocaleDateString("pl-PL")}`,
    };
  }
  if (daysToDep === 1) {
    return {
      badge: "Wylot już jutro!",
      subtitle: "Ostatni moment na szybką powtórkę zwrotów.",
    };
  }
  if (daysToDep === 0) {
    return {
      badge: "Wylot dzisiaj!",
      subtitle: "Szczęśliwej podróży — najważniejsze zwroty masz pod ręką.",
    };
  }
  if (ret) {
    const daysToRet = Math.round(
      (ret.getTime() - today.getTime()) / 86_400_000
    );
    if (daysToRet >= 0) {
      return {
        badge:
          daysToRet === 0
            ? "Powrót dzisiaj"
            : `W podróży • powrót za ${daysToRet} ${daysToRet === 1 ? "dzień" : "dni"}`,
        subtitle: "Korzystaj z kursu i AI Tutora w terenie!",
      };
    }
  }
  return {
    badge: "Podróż zakończona",
    subtitle: "Możesz zaktualizować kolejny wyjazd w Ustawieniach profilu.",
  };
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
  const [trip, setTrip] = useState<TripInfo | null>(null);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [reviewInfo, setReviewInfo] = useState<{
    count: number;
    missedCount: number;
    staleCount: number;
  }>({ count: 0, missedCount: 0, staleCount: 0 });

  useEffect(() => {
    const mapRawCourses = (data: RawCourse[]): CourseItem[] =>
      data.map((course: RawCourse) => {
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
          targetLanguageCode:
            course.targetLanguageCode ??
            findLanguage(languages.targetLanguage)?.code ??
            null,
          targetFlag: getLanguageFlag(languages.targetLanguage, 44),
          progress: stats.progress,
          phrases: stats.phrases,
        };
      });

    const loadOfflineFallback = (): CourseItem[] => {
      const offline = listAllOfflineCourses();
      return mapRawCourses(
        offline.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          progress: c.progress,
          targetLanguageCode:
            c.targetLanguageCode ?? c.phrases[0]?.language_code ?? null,
          _count: { phrases: c.phrases.length },
        }))
      );
    };

    const isOnline = typeof navigator === "undefined" ? true : navigator.onLine;

    const fetchCourses = async () => {
      if (!isOnline) {
        setCourses(loadOfflineFallback());
        setCoursesLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/courses");
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            setCourses(mapRawCourses(data));
          } else {
            setCourses([]);
          }
        } else {
          setCourses(loadOfflineFallback());
        }
      } catch (error) {
        console.error("Error fetching courses:", error);
        setCourses(loadOfflineFallback());
      } finally {
        setCoursesLoading(false);
      }
    };
    fetchCourses();

    if (!isOnline) return;

    // Fetch planned trip, due reminders, and difficult phrases count in parallel
    void (async () => {
      try {
        const [profileRes, remindersRes, reviewRes] = await Promise.all([
          fetch("/api/user/profile", { cache: "no-store" }),
          fetch("/api/reminders", { cache: "no-store" }),
          fetch("/api/phrases/review", { cache: "no-store" }),
        ]);

        if (profileRes.ok) {
          const pData = await profileRes.json();
          if (pData.trip) setTrip(pData.trip);
        }
        if (remindersRes.ok) {
          const rData = await remindersRes.json();
          if (Array.isArray(rData.reminders)) {
            const nowPlus24h = Date.now() + 24 * 60 * 60 * 1000;
            setReminders(
              rData.reminders.filter(
                (r: ReminderItem) =>
                  !r.isSent && new Date(r.scheduledAt).getTime() <= nowPlus24h
              )
            );
          }
        }
        if (reviewRes.ok) {
          const revData = await reviewRes.json();
          setReviewInfo({
            count: revData.count ?? 0,
            missedCount: revData.missedCount ?? 0,
            staleCount: revData.staleCount ?? 0,
          });
        }
      } catch (err) {
        console.error("Failed to fetch dashboard widgets:", err);
      }
    })();
  }, []);

  const handleCompleteReminder = async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    try {
      await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isSent: true }),
      });
    } catch (err) {
      console.error("Error completing reminder:", err);
    }
  };

  const tripCourse = trip
    ? courses.find(
        (c) =>
          c.targetLanguageCode?.toLowerCase() ===
          trip.destinationLanguageCode.toLowerCase()
      ) ?? null
    : null;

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

        {/* Due Reminders Banner */}
        {reminders.length > 0 && (
          <section aria-label="Przypomnienia" className="flex flex-col gap-2">
            {reminders.slice(0, 2).map((rem) => (
              <div
                key={rem.id}
                className="rounded-2xl bg-tertiary-container/60 border border-tertiary/30 px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-on-surface truncate">
                      {rem.content}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Zaplanowano:{" "}
                      {new Date(rem.scheduledAt).toLocaleString("pl-PL", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteReminder(rem.id)}
                  aria-label="Oznacz przypomnienie jako wykonane"
                  className="m3-state-layer inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface text-on-surface text-xs font-medium shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                  Zrobione
                </button>
              </div>
            ))}
          </section>
        )}

        {/* Trip Countdown Widget */}
        {trip && (
          <section
            aria-label="Odliczanie do podróży"
            className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-5 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-surface-container-lowest flex items-center justify-center shrink-0">
              {getLanguageFlag(trip.destinationLanguageCode, 40)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
                  <Plane className="w-3.5 h-3.5" aria-hidden="true" />
                  {getTripCountdownLabel(trip).badge}
                </span>
                <span className="text-xs font-medium text-on-surface-variant">
                  Kierunek: {getPolishLanguageName(trip.destinationLanguageCode)}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {getTripCountdownLabel(trip).subtitle}
              </p>
              {tripCourse && (
                <div className="mt-2.5 flex items-center gap-3 max-w-xs">
                  <div
                    aria-hidden="true"
                    className="flex-1 h-1.5 rounded-full bg-surface-container-highest overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${tripCourse.progress}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                    Gotowość: {tripCourse.progress}%
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {tripCourse ? (
                <M3Button
                  variant="tonal"
                  size="sm"
                  onClick={() => openCourse(tripCourse)}
                >
                  Poćwicz przed wyjazdem
                </M3Button>
              ) : (
                <M3Button
                  variant="tonal"
                  size="sm"
                  onClick={() => router.push("/onboarding")}
                >
                  Stwórz kurs na wyjazd
                </M3Button>
              )}
            </div>
          </section>
        )}

        {/* Global Difficult Phrases Review Card */}
        {reviewInfo.count > 0 && (
          <section
            aria-label="Powtórka trudnych zwrotów"
            className="rounded-3xl bg-error-container/35 border border-error/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-medium text-on-surface">
                  Do powtórki: {reviewInfo.count}{" "}
                  {reviewInfo.count === 1
                    ? "zwrot"
                    : reviewInfo.count < 5
                      ? "zwroty"
                      : "zwrotów"}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {reviewInfo.missedCount > 0
                    ? `${reviewInfo.missedCount} sprawiło trudność`
                    : ""}
                  {reviewInfo.missedCount > 0 && reviewInfo.staleCount > 0
                    ? " • "
                    : ""}
                  {reviewInfo.staleCount > 0
                    ? `${reviewInfo.staleCount} dawno niepowtarzanych (>7 dni)`
                    : ""}
                </p>
              </div>
            </div>
            <M3Button
              variant="filled"
              size="sm"
              onClick={() => router.push("/review")}
              className="w-full sm:w-auto shrink-0"
            >
              Rozpocznij powtórkę
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </M3Button>
          </section>
        )}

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
