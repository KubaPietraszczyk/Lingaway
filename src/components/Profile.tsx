"use client";

import React, { useEffect, useRef, useState } from "react";
import { SignOutButton, useUser } from "@clerk/nextjs";
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Flame,
  LogOut,
  Monitor,
  Moon,
  Repeat,
  Sun,
  Target,
  Trophy,
} from "lucide-react";
import { AppShell } from "./layout/AppShell";
import { M3Button } from "./ui/M3Button";
import { UserAvatar } from "./ui/UserAvatar";
import { useSnackbar } from "./ui/SnackbarProvider";
import { useUserProfile } from "./providers/UserProfileProvider";

type ProfileTab = "overview" | "appearance";
type Theme = "system" | "light" | "dark";

interface UserStats {
  coursesCount: number;
  languagesCount: number;
  totalPhrases: number;
  practicedPhrases: number;
  learnedPhrases: number;
  totalAttempts: number;
  masteryPercent: number;
  accuracy: number;
  streak: number;
  weeklyPracticed: number;
  weeklyMastered: number;
  achievements: Array<{
    id: string;
    name: string;
    icon: string;
    description: string;
    unlocked: boolean;
  }>;
}

const EMPTY_STATS: UserStats = {
  coursesCount: 0,
  languagesCount: 0,
  totalPhrases: 0,
  practicedPhrases: 0,
  learnedPhrases: 0,
  totalAttempts: 0,
  masteryPercent: 0,
  accuracy: 0,
  streak: 0,
  weeklyPracticed: 0,
  weeklyMastered: 0,
  achievements: [
    {
      id: "first-course",
      name: "Pierwszy krok",
      icon: "🚀",
      description: "Utwórz swój pierwszy kurs",
      unlocked: false,
    },
    {
      id: "ten-phrases",
      name: "Rozgrzewka",
      icon: "⚡",
      description: "Opanuj 10 zwrotów",
      unlocked: false,
    },
    {
      id: "twenty-five-attempts",
      name: "Konsekwencja",
      icon: "🔁",
      description: "Wykonaj 25 powtórek w grach",
      unlocked: false,
    },
    {
      id: "accuracy-90",
      name: "Celny strzał",
      icon: "🎯",
      description: "Osiągnij min. 90% skuteczności (min. 5 ćwiczonych zwrotów)",
      unlocked: false,
    },
    {
      id: "streak-3",
      name: "W rytmie",
      icon: "🔥",
      description: "Ćwicz przez 3 dni z rzędu",
      unlocked: false,
    },
  ],
};

const Profile: React.FC = () => {
  const { user, isLoaded } = useUser();
  const {
    displayName,
    displayEmail,
    avatarSrc,
    avatarSeed,
    loading: userLoading,
    setProfilePicture,
    refreshUser,
  } = useUserProfile();
  const { showSnackbar } = useSnackbar();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [userStats, setUserStats] = useState<UserStats>(EMPTY_STATS);
  const [statsLoading, setStatsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== "undefined") {
      try {
        const stored =
          localStorage.getItem("color-scheme") ?? localStorage.getItem("theme");
        if (stored === "light" || stored === "dark") return stored;
      } catch {
        // Ignore storage errors
      }
    }
    return "system";
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemPrefersDark(mediaQuery.matches);
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === "color-scheme") {
        setTheme(
          event.newValue === "light" || event.newValue === "dark"
            ? event.newValue
            : "system"
        );
      }
    };
    mediaQuery.addEventListener("change", handleMediaChange);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      mediaQuery.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );
    if (meta) {
      meta.content = theme === "system" ? "light dark" : theme;
    }

    try {
      if (theme === "system") {
        localStorage.removeItem("color-scheme");
        localStorage.removeItem("theme");
      } else {
        localStorage.setItem("color-scheme", theme);
      }
    } catch {
      // Ignore storage persistence errors
    }
  }, [theme]);

  useEffect(() => {
    const fetchStats = async () => {
      if (!isLoaded) return;
      if (!user?.id) {
        setStatsLoading(false);
        return;
      }
      try {
        const statsResponse = await fetch("/api/user/stats", {
          method: "GET",
          cache: "no-store",
        });
        if (statsResponse.ok) {
          setUserStats(await statsResponse.json());
        }
      } catch (error) {
        console.error("Error fetching profile stats:", error);
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStats();
  }, [user?.id, isLoaded]);

  const handleProfilePictureUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showSnackbar("Plik jest za duży. Maksymalny rozmiar to 5 MB.", "error");
      return;
    }
    if (!file.type.startsWith("image/")) {
      showSnackbar("Proszę wybrać plik obrazu.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("profilePicture", file);

    setUploading(true);
    try {
      const response = await fetch("/api/update-profile-picture", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (response.ok) {
        const updated = (await response.json()) as {
          profilePicture?: string | null;
        };
        if (updated.profilePicture) {
          setProfilePicture(updated.profilePicture);
        } else {
          await refreshUser();
        }
        showSnackbar(
          "Zdjęcie profilowe zostało zaktualizowane w całej aplikacji.",
          "success"
        );
      } else {
        const err = await response.json().catch(() => ({}));
        showSnackbar(err.error || "Błąd aktualizacji zdjęcia.", "error");
      }
    } catch (error) {
      console.error("Error uploading profile picture:", error);
      showSnackbar("Błąd przesyłania zdjęcia. Spróbuj ponownie.", "error");
    } finally {
      setUploading(false);
    }
  };

  const loading = !isLoaded || userLoading || statsLoading;

  return (
    <AppShell
      title="Profil"
      actions={
        <SignOutButton>
          <M3Button variant="text" size="sm" aria-label="Wyloguj się">
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Wyloguj</span>
          </M3Button>
        </SignOutButton>
      }
    >
      <div className="flex flex-col gap-6">
        {/* User Header Card */}
        <section className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative w-20 h-20 shrink-0">
            <UserAvatar
              src={avatarSrc}
              name={displayName}
              seed={avatarSeed}
              size="lg"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || !isLoaded}
              aria-label="Zmień zdjęcie profilowe"
              title="Zmień zdjęcie profilowe"
              className="m3-state-layer absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm cursor-pointer disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:opacity-75"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleProfilePictureUpload}
            />
          </div>

          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="h-7 w-40 rounded-lg bg-surface-container-highest animate-pulse" />
            ) : (
              <h2 className="text-xl font-medium text-on-surface truncate">
                {displayName}
              </h2>
            )}
            {displayEmail && (
              <p className="text-sm text-on-surface-variant truncate">
                {displayEmail}
              </p>
            )}
            <div className="mt-3 max-w-sm">
              <div className="flex items-center justify-between text-xs text-on-surface-variant mb-1">
                <span className="font-medium text-primary">
                  Opanowanie wszystkich kursów
                </span>
                <span className="tabular-nums">
                  {userStats.learnedPhrases} / {userStats.totalPhrases} zwrotów ({userStats.masteryPercent}%)
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2 rounded-full bg-surface-container-highest overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${userStats.masteryPercent}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Sekcje profilu"
          className="inline-flex rounded-full border border-outline bg-surface-container-low p-1 self-start w-full sm:w-auto"
        >
          {(
            [
              { id: "overview", label: "Statystyki" },
              { id: "appearance", label: "Wygląd" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`m3-state-layer flex-1 sm:flex-none px-6 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  selected
                    ? "bg-secondary-container text-on-secondary-container"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div role="tabpanel" className="flex flex-col gap-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-4">
                <Flame className="w-5 h-5 text-primary mb-2" aria-hidden="true" />
                <p className="text-2xl font-semibold text-on-surface tabular-nums">
                  {userStats.streak}
                </p>
                <p className="text-xs text-on-surface-variant">Dni z rzędu</p>
              </div>
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-4">
                <CheckCircle2 className="w-5 h-5 text-primary mb-2" aria-hidden="true" />
                <p className="text-2xl font-semibold text-on-surface tabular-nums">
                  {userStats.learnedPhrases}
                  <span className="text-sm font-normal text-on-surface-variant">
                    {" "}
                    / {userStats.totalPhrases}
                  </span>
                </p>
                <p className="text-xs text-on-surface-variant">
                  Opanowanych zwrotów
                </p>
              </div>
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-4">
                <Target className="w-5 h-5 text-tertiary mb-2" aria-hidden="true" />
                <p className="text-2xl font-semibold text-on-surface tabular-nums">
                  {userStats.practicedPhrases > 0
                    ? `${userStats.accuracy}%`
                    : "—"}
                </p>
                <p className="text-xs text-on-surface-variant">
                  Skuteczność ({userStats.practicedPhrases} ćwicz.)
                </p>
              </div>
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-4">
                <Repeat className="w-5 h-5 text-tertiary mb-2" aria-hidden="true" />
                <p className="text-2xl font-semibold text-on-surface tabular-nums">
                  {userStats.totalAttempts}
                </p>
                <p className="text-xs text-on-surface-variant">
                  Powtórek w grach
                </p>
              </div>
            </div>

            {/* Real 7-day activity & courses summary */}
            <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-medium text-on-surface">
                  Podsumowanie nauki (ostatnie 7 dni)
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="rounded-xl bg-surface-container p-3">
                  <p className="text-lg font-semibold text-on-surface tabular-nums">
                    {userStats.coursesCount}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Aktywnych kursów
                  </p>
                </div>
                <div className="rounded-xl bg-surface-container p-3">
                  <p className="text-lg font-semibold text-on-surface tabular-nums">
                    {userStats.languagesCount}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Nauczanych języków
                  </p>
                </div>
                <div className="rounded-xl bg-surface-container p-3">
                  <p className="text-lg font-semibold text-on-surface tabular-nums">
                    {userStats.weeklyPracticed}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Ćwiczonych (7 dni)
                  </p>
                </div>
                <div className="rounded-xl bg-surface-container p-3">
                  <p className="text-lg font-semibold text-primary tabular-nums">
                    {userStats.weeklyMastered}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Opanowanych (7 dni)
                  </p>
                </div>
              </div>
            </section>

            {/* Achievements */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-5 h-5 text-primary" aria-hidden="true" />
                <h3 className="text-lg font-medium text-on-surface">
                  Osiągnięcia
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {userStats.achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`rounded-2xl border p-4 flex items-start gap-3 ${
                      ach.unlocked
                        ? "bg-surface-container-low border-primary/30"
                        : "bg-surface-container-low/50 border-outline-variant/30 opacity-60"
                    }`}
                  >
                    <span className="text-2xl shrink-0" aria-hidden="true">
                      {ach.icon}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-on-surface">
                        {ach.name}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Appearance Tab */}
        {activeTab === "appearance" && (
          <section role="tabpanel" className="w-full flex flex-col gap-3">
            <p className="text-sm text-on-surface-variant mb-1">
              Wybierz schemat kolorów. Tryb systemowy automatycznie dopasowuje
              wygląd do ustawień Twojego urządzenia.
            </p>
            {(
              [
                {
                  id: "system",
                  label: "Systemowy",
                  description: `Dopasuj do urządzenia (obecnie ${
                    systemPrefersDark ? "ciemny" : "jasny"
                  })`,
                  icon: Monitor,
                },
                {
                  id: "light",
                  label: "Jasny",
                  description: "Zawsze używaj jasnego motywu aplikacji",
                  icon: Sun,
                },
                {
                  id: "dark",
                  label: "Ciemny",
                  description: "Zawsze używaj ciemnego motywu aplikacji",
                  icon: Moon,
                },
              ] as const
            ).map(({ id, label, description, icon: Icon }) => {
              const selected = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTheme(id)}
                  className={`m3-state-layer w-full p-4 rounded-2xl border text-left flex items-center gap-4 transition-colors cursor-pointer ${
                    selected
                      ? "bg-secondary-container text-on-secondary-container border-primary"
                      : "bg-surface-container-low text-on-surface border-outline-variant/40 hover:bg-surface-container"
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      selected
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="block text-xs opacity-80 mt-0.5">
                      {description}
                    </span>
                  </span>
                  {selected && (
                    <CheckCircle2
                      className="w-5 h-5 text-primary shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </section>
        )}
      </div>
    </AppShell>
  );
};

export default Profile;
