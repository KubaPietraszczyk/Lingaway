"use client";

import React, { useEffect, useRef, useState } from "react";
import { SignOutButton, useUser } from "@clerk/nextjs";
import { CircleFlag } from "react-circle-flags";
import {
  Bell,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Globe,
  HardDrive,
  History,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Plane,
  Plus,
  Repeat,
  Save,
  Sun,
  Target,
  Trash2,
  Trophy,
  User as UserIcon,
} from "lucide-react";
import { AppShell } from "./layout/AppShell";
import { M3Button } from "./ui/M3Button";
import { UserAvatar } from "./ui/UserAvatar";
import { useSnackbar } from "./ui/SnackbarProvider";
import { useUserProfile } from "./providers/UserProfileProvider";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";

type ProfileTab = "overview" | "settings" | "appearance";
type Theme = "system" | "light" | "dark";

interface UserStats {
  coursesCount: number;
  languagesCount: number;
  totalPhrases: number;
  practicedPhrases: number;
  learnedPhrases: number;
  totalAttempts: number;
  totalStudySeconds: number;
  masteryPercent: number;
  accuracy: number;
  streak: number;
  weeklyPracticed: number;
  weeklyMastered: number;
  dailyActivity: Array<{
    date: string;
    label: string;
    count: number;
  }>;
  languageProgress: Array<{
    code: string;
    polishName: string;
    countryCode: string;
    learned: number;
    total: number;
    percent: number;
  }>;
  recentActivity: Array<{
    id: string;
    type: "course" | "game";
    title: string;
    subtitle: string;
    createdAt: string;
  }>;
  achievements: Array<{
    id: string;
    name: string;
    icon: string;
    description: string;
    unlocked: boolean;
  }>;
}

interface ReminderRow {
  id: string;
  type: string;
  scheduledAt: string;
  content: string;
  isSent: boolean;
}

interface OfflineCourseEntry {
  storageKey: string;
  courseId: string;
  title: string;
  bytes: number;
  timestamp: number | null;
}

interface ServerStorageStats {
  images: { count: number; bytes: number };
  audio: { count: number; bytes: number };
  avatars: { count: number; bytes: number };
  totalFiles: number;
  totalBytes: number;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readOfflineCacheEntries(): OfflineCourseEntry[] {
  if (typeof window === "undefined") return [];
  const entries: OfflineCourseEntry[] = [];
  const prefix = "course_offline_cache_";
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const raw = localStorage.getItem(key) ?? "";
      const bytes = new Blob([raw]).size;
      let title = key.slice(prefix.length);
      let timestamp: number | null = null;
      try {
        const parsed = JSON.parse(raw) as {
          courseData?: { title?: string };
          timestamp?: number;
        };
        if (parsed.courseData?.title) title = parsed.courseData.title;
        if (typeof parsed.timestamp === "number") timestamp = parsed.timestamp;
      } catch {
        // Keep fallback title
      }
      entries.push({
        storageKey: key,
        courseId: key.slice(prefix.length),
        title,
        bytes,
        timestamp,
      });
    }
  } catch {
    return [];
  }
  return entries.toSorted((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
}

function formatTotalStudyTime(seconds: number): string {
  if (seconds <= 0) return "0 min";
  if (seconds < 60) return `${seconds} s`;
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs} h ${rem} min` : `${hrs} h`;
}

const EMPTY_STATS: UserStats = {
  coursesCount: 0,
  languagesCount: 0,
  totalPhrases: 0,
  practicedPhrases: 0,
  learnedPhrases: 0,
  totalAttempts: 0,
  totalStudySeconds: 0,
  masteryPercent: 0,
  accuracy: 0,
  streak: 0,
  weeklyPracticed: 0,
  weeklyMastered: 0,
  dailyActivity: [],
  languageProgress: [],
  recentActivity: [],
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

const SORTED_LANGUAGES = SUPPORTED_LANGUAGES.toSorted((a, b) =>
  a.polishName.localeCompare(b.polishName, "pl")
);

const CEFR_LEVELS = [
  { id: "beginner", label: "A1" },
  { id: "elementary", label: "A2" },
  { id: "intermediate", label: "B1" },
  { id: "upper-intermediate", label: "B2" },
  { id: "advanced", label: "C1" },
  { id: "proficiency", label: "C2" },
] as const;

const Profile: React.FC = () => {
  const { user, isLoaded } = useUser();
  const {
    appUser,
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

  // Settings form state (backed by User, UserLanguage, Flight + Clerk firstName/lastName)
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [firstNameInput, setFirstNameInput] = useState("");
  const [lastNameInput, setLastNameInput] = useState("");
  const [createdAtLabel, setCreatedAtLabel] = useState<string | null>(null);
  const [nativeLang, setNativeLang] = useState("pl");
  const [learningLang, setLearningLang] = useState("en");
  const [proficiencyLevel, setProficiencyLevel] = useState("beginner");
  const [tripLang, setTripLang] = useState("");
  const [tripDeparture, setTripDeparture] = useState("");
  const [tripReturn, setTripReturn] = useState("");

  // Reminders state (backed by Reminder table)
  const [reminders, setReminders] = useState<ReminderRow[]>([]);
  const [newReminderText, setNewReminderText] = useState("");
  const [newReminderDate, setNewReminderDate] = useState("");
  const [addingReminder, setAddingReminder] = useState(false);

  // Storage & offline cache state
  const [offlineCourses, setOfflineCourses] = useState<OfflineCourseEntry[]>(
    []
  );
  const [serverStorage, setServerStorage] = useState<ServerStorageStats | null>(
    null
  );
  const [cleaningServer, setCleaningServer] = useState(false);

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

  useEffect(() => {
    const fetchProfileSettings = async () => {
      if (!isLoaded || !user?.id) return;
      setFirstNameInput(user.firstName ?? "");
      setLastNameInput(user.lastName ?? "");

      setOfflineCourses(readOfflineCacheEntries());
      try {
        const [res, remRes, storageRes] = await Promise.all([
          fetch("/api/user/profile", { cache: "no-store" }),
          fetch("/api/reminders", { cache: "no-store" }),
          fetch("/api/storage/cleanup", { cache: "no-store" }),
        ]);
        if (storageRes.ok) {
          setServerStorage(await storageRes.json());
        }
        if (remRes.ok) {
          const remData = await remRes.json();
          if (Array.isArray(remData.reminders)) {
            setReminders(remData.reminders);
          }
        }
        if (res.ok) {
          const data = (await res.json()) as {
            username?: string;
            createdAt?: string;
            nativeLanguageCode?: string;
            learningLanguageCode?: string;
            proficiencyLevel?: string;
            trip?: {
              destinationLanguageCode?: string;
              departureDate?: string;
              returnDate?: string;
            } | null;
          };
          if (data.username) setUsernameInput(data.username);
          if (data.createdAt) {
            setCreatedAtLabel(
              new Date(data.createdAt).toLocaleDateString("pl-PL", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })
            );
          }
          if (data.nativeLanguageCode) setNativeLang(data.nativeLanguageCode);
          if (data.learningLanguageCode)
            setLearningLang(data.learningLanguageCode);
          if (data.proficiencyLevel)
            setProficiencyLevel(data.proficiencyLevel);
          if (data.trip) {
            setTripLang(data.trip.destinationLanguageCode ?? "");
            setTripDeparture(data.trip.departureDate ?? "");
            setTripReturn(data.trip.returnDate ?? "");
          }
        }
      } catch (err) {
        console.error("Error fetching profile settings:", err);
      } finally {
        setSettingsLoaded(true);
      }
    };
    fetchProfileSettings();
  }, [isLoaded, user?.id, user?.firstName, user?.lastName]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSettings) return;

    const trimmedUsername = usernameInput.trim();
    if (trimmedUsername.length < 2 || trimmedUsername.length > 30) {
      showSnackbar(
        "Nazwa użytkownika musi mieć od 2 do 30 znaków.",
        "error"
      );
      return;
    }

    if (nativeLang === learningLang) {
      showSnackbar(
        "Język ojczysty i domyślny język nauki powinny być różne.",
        "error"
      );
      return;
    }

    if ((tripLang && !tripDeparture) || (!tripLang && tripDeparture)) {
      showSnackbar(
        "Dla planowanej podróży podaj jednocześnie język docelowy i datę wylotu.",
        "error"
      );
      return;
    }

    setSavingSettings(true);
    try {
      const tripPayload =
        tripLang && tripDeparture
          ? {
              destinationLanguageCode: tripLang,
              departureDate: tripDeparture,
              returnDate: tripReturn || undefined,
            }
          : null;

      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: trimmedUsername,
          nativeLanguageCode: nativeLang,
          learningLanguageCode: learningLang,
          proficiencyLevel,
          trip: tripPayload,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Nie udało się zapisać ustawień.");
      }

      // Sync firstName / lastName with Clerk account if changed
      if (user) {
        const nextFirst = firstNameInput.trim();
        const nextLast = lastNameInput.trim();
        if (
          nextFirst !== (user.firstName ?? "") ||
          nextLast !== (user.lastName ?? "")
        ) {
          await user
            .update({ firstName: nextFirst, lastName: nextLast })
            .catch((err) => console.error("Clerk name update error:", err));
        }
      }

      await refreshUser();
      showSnackbar("Ustawienia profilu zostały zapisane.", "success");
    } catch (err) {
      showSnackbar(
        err instanceof Error
          ? err.message
          : "Błąd podczas zapisywania ustawień.",
        "error"
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (removingAvatar) return;
    setRemovingAvatar(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ removeProfilePicture: true }),
      });
      if (!res.ok) {
        throw new Error("Nie udało się usunąć zdjęcia.");
      }
      setProfilePicture(null);
      showSnackbar("Zdjęcie profilowe zostało usunięte.", "success");
    } catch (err) {
      showSnackbar(
        err instanceof Error ? err.message : "Błąd usuwania zdjęcia.",
        "error"
      );
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleAddReminder = async () => {
    const content = newReminderText.trim();
    if (!content || addingReminder) return;
    setAddingReminder(true);
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          scheduledAt: newReminderDate
            ? new Date(newReminderDate).toISOString()
            : new Date().toISOString(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Nie udało się dodać przypomnienia.");
      }
      if (data.reminder) {
        setReminders((prev) => [data.reminder, ...prev]);
      }
      setNewReminderText("");
      setNewReminderDate("");
      showSnackbar("Przypomnienie zostało dodane.", "success");
    } catch (err) {
      showSnackbar(
        err instanceof Error ? err.message : "Błąd dodawania przypomnienia.",
        "error"
      );
    } finally {
      setAddingReminder(false);
    }
  };

  const handleToggleReminder = async (rem: ReminderRow) => {
    const nextState = !rem.isSent;
    setReminders((prev) =>
      prev.map((r) => (r.id === rem.id ? { ...r, isSent: nextState } : r))
    );
    await fetch("/api/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rem.id, isSent: nextState }),
    }).catch(() => {});
  };

  const handleDeleteReminder = async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    await fetch(`/api/reminders?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const handleRemoveOfflineCourse = (storageKey: string) => {
    try {
      localStorage.removeItem(storageKey);
      setOfflineCourses((prev) =>
        prev.filter((item) => item.storageKey !== storageKey)
      );
      showSnackbar("Usunięto kurs z pamięci offline urządzenia.", "success");
    } catch {
      showSnackbar("Nie udało się usunąć wpisu offline.", "error");
    }
  };

  const handleClearAllOfflineCache = () => {
    try {
      for (const item of offlineCourses) {
        localStorage.removeItem(item.storageKey);
      }
      localStorage.removeItem("userOnboardingData");
      setOfflineCourses([]);
      showSnackbar("Wyczyszczono całą pamięć offline urządzenia.", "success");
    } catch {
      showSnackbar("Nie udało się wyczyścić pamięci offline.", "error");
    }
  };

  const handleRunServerCleanup = async () => {
    if (cleaningServer) return;
    setCleaningServer(true);
    try {
      const res = await fetch("/api/storage/cleanup", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Błąd czyszczenia plików serwera.");
      }
      if (data.stats) {
        setServerStorage(data.stats);
      }
      const deleted = Number(data.deletedFiles ?? 0);
      const freed = Number(data.freedBytes ?? 0);
      showSnackbar(
        deleted > 0
          ? `Usunięto ${deleted} osieroconych plików (zwolniono ${formatBytes(freed)}).`
          : "Wszystkie pliki na serwerze są aktualne — brak zbędnych plików.",
        "success"
      );
    } catch (err) {
      showSnackbar(
        err instanceof Error ? err.message : "Błąd podczas czyszczenia plików.",
        "error"
      );
    } finally {
      setCleaningServer(false);
    }
  };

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
              className="m3-state-layer absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary text-on-primary ring-2 ring-surface-container-low flex items-center justify-center shadow-sm cursor-pointer disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:opacity-75"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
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
              { id: "settings", label: "Ustawienia" },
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

            {/* Real 7-day activity & bar chart */}
            <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" aria-hidden="true" />
                  <h3 className="text-sm font-medium text-on-surface">
                    Aktywność z ostatnich 7 dni
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                  Czas w grach: {formatTotalStudyTime(userStats.totalStudySeconds)}
                </span>
              </div>

              {userStats.dailyActivity.length > 0 && (
                <div className="flex items-end justify-between gap-2 h-28 pt-3 px-1">
                  {(() => {
                    const maxCount = Math.max(
                      1,
                      ...userStats.dailyActivity.map((d) => d.count)
                    );
                    return userStats.dailyActivity.map((day) => {
                      const heightPct =
                        day.count > 0
                          ? Math.max(14, Math.round((day.count / maxCount) * 100))
                          : 6;
                      return (
                        <div
                          key={day.date}
                          className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                        >
                          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
                            {day.count > 0 ? day.count : ""}
                          </span>
                          <div className="w-full max-w-[34px] flex-1 flex items-end">
                            <div
                              title={`${day.date}: ${day.count} ćwiczonych zwrotów`}
                              className={`w-full rounded-t-lg transition-all duration-300 ${
                                day.count > 0
                                  ? "bg-primary"
                                  : "bg-surface-container-highest"
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-on-surface-variant">
                            {day.label}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center pt-1">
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

            {/* Per-language progress breakdown */}
            {userStats.languageProgress.length > 0 && (
              <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" aria-hidden="true" />
                  <h3 className="text-sm font-medium text-on-surface">
                    Postęp według języków
                  </h3>
                </div>
                <div className="space-y-3">
                  {userStats.languageProgress.map((lp) => (
                    <div key={lp.code} className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full overflow-hidden shrink-0 flex items-center justify-center">
                        <CircleFlag countryCode={lp.countryCode} height={28} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-on-surface truncate">
                            {lp.polishName}
                          </span>
                          <span className="text-on-surface-variant tabular-nums">
                            {lp.learned}/{lp.total} ({lp.percent}%)
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-1.5 rounded-full bg-surface-container-highest overflow-hidden"
                        >
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${lp.percent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recent activity timeline */}
            {userStats.recentActivity.length > 0 && (
              <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-tertiary" aria-hidden="true" />
                  <h3 className="text-sm font-medium text-on-surface">
                    Ostatnia aktywność
                  </h3>
                </div>
                <ul className="divide-y divide-outline-variant/30">
                  {userStats.recentActivity.map((item) => (
                    <li
                      key={item.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="text-xs text-on-surface-variant shrink-0 tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString("pl-PL", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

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

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <form
            role="tabpanel"
            onSubmit={handleSaveSettings}
            className="flex flex-col gap-6"
          >
            {/* Account Data */}
            <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-primary" aria-hidden="true" />
                  <h3 className="text-sm font-medium text-on-surface">
                    Dane konta
                  </h3>
                </div>
                {createdAtLabel && (
                  <span className="text-xs text-on-surface-variant">
                    Dołączono: {createdAtLabel}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="profile-username"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Nazwa użytkownika (wyświetlana w aplikacji)
                  </label>
                  <input
                    id="profile-username"
                    type="text"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    disabled={!settingsLoaded || savingSettings}
                    minLength={2}
                    maxLength={30}
                    required
                    className="w-full h-11 px-4 rounded-xl bg-surface-container-highest text-on-surface text-sm border border-transparent focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-first-name"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Imię
                  </label>
                  <input
                    id="profile-first-name"
                    type="text"
                    value={firstNameInput}
                    onChange={(e) => setFirstNameInput(e.target.value)}
                    disabled={savingSettings}
                    placeholder="np. Jan"
                    className="w-full h-11 px-4 rounded-xl bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-last-name"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Nazwisko
                  </label>
                  <input
                    id="profile-last-name"
                    type="text"
                    value={lastNameInput}
                    onChange={(e) => setLastNameInput(e.target.value)}
                    disabled={savingSettings}
                    placeholder="np. Kowalski"
                    className="w-full h-11 px-4 rounded-xl bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>

              {appUser?.profilePicture && (
                <div className="pt-2 border-t border-outline-variant/30 flex items-center justify-between gap-3">
                  <p className="text-xs text-on-surface-variant">
                    Masz ustawione własne zdjęcie profilowe.
                  </p>
                  <M3Button
                    type="button"
                    variant="text"
                    size="sm"
                    onClick={handleRemoveAvatar}
                    disabled={removingAvatar}
                    className="!text-error hover:!bg-error-container/40"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    {removingAvatar ? "Usuwanie..." : "Usuń zdjęcie"}
                  </M3Button>
                </div>
              )}
            </section>

            {/* Language Preferences */}
            <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-medium text-on-surface">
                  Preferencje językowe (domyślne dla AI Tutora)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-native-lang"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Język ojczysty
                  </label>
                  <select
                    id="profile-native-lang"
                    value={nativeLang}
                    onChange={(e) => setNativeLang(e.target.value)}
                    disabled={!settingsLoaded || savingSettings}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-highest text-on-surface text-sm border border-transparent focus:border-primary focus:outline-none"
                  >
                    {SORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.flagEmoji} {lang.polishName} ({lang.nativeName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-learning-lang"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Domyślny język nauki
                  </label>
                  <select
                    id="profile-learning-lang"
                    value={learningLang}
                    onChange={(e) => setLearningLang(e.target.value)}
                    disabled={!settingsLoaded || savingSettings}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-highest text-on-surface text-sm border border-transparent focus:border-primary focus:outline-none"
                  >
                    {SORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.flagEmoji} {lang.polishName} ({lang.nativeName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-on-surface-variant">
                  Poziom zaawansowania (CEFR)
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {CEFR_LEVELS.map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={!settingsLoaded || savingSettings}
                      onClick={() => setProficiencyLevel(lvl.id)}
                      className={`py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                        proficiencyLevel === lvl.id
                          ? "bg-primary-container border-primary text-on-primary-container"
                          : "bg-surface-container border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Planned Trip (Flight table) */}
            <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Plane className="w-4 h-4 text-tertiary" aria-hidden="true" />
                  <h3 className="text-sm font-medium text-on-surface">
                    Planowana podróż (opcjonalnie)
                  </h3>
                </div>
                {(tripLang || tripDeparture || tripReturn) && (
                  <button
                    type="button"
                    onClick={() => {
                      setTripLang("");
                      setTripDeparture("");
                      setTripReturn("");
                    }}
                    className="text-xs font-medium text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    Wyczyść
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-trip-lang"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Język kierunku
                  </label>
                  <select
                    id="profile-trip-lang"
                    value={tripLang}
                    onChange={(e) => setTripLang(e.target.value)}
                    disabled={!settingsLoaded || savingSettings}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-highest text-on-surface text-sm border border-transparent focus:border-primary focus:outline-none"
                  >
                    <option value="">— Brak —</option>
                    {SORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.flagEmoji} {lang.polishName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-trip-departure"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Data wylotu
                  </label>
                  <input
                    id="profile-trip-departure"
                    type="date"
                    value={tripDeparture}
                    onChange={(e) => setTripDeparture(e.target.value)}
                    disabled={!settingsLoaded || savingSettings}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-highest text-on-surface text-sm border border-transparent focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-trip-return"
                    className="block text-xs font-medium text-on-surface-variant"
                  >
                    Data powrotu
                  </label>
                  <input
                    id="profile-trip-return"
                    type="date"
                    value={tripReturn}
                    min={tripDeparture || undefined}
                    onChange={(e) => setTripReturn(e.target.value)}
                    disabled={!settingsLoaded || savingSettings}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-highest text-on-surface text-sm border border-transparent focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </section>

            <div className="flex justify-end">
              <M3Button
                type="submit"
                variant="filled"
                size="lg"
                disabled={!settingsLoaded || savingSettings}
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Zapisywanie...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" aria-hidden="true" />
                    Zapisz ustawienia
                  </>
                )}
              </M3Button>
            </div>

            {/* Study Reminders (Reminder table) */}
            <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-tertiary" aria-hidden="true" />
                <h3 className="text-sm font-medium text-on-surface">
                  Przypomnienia o nauce
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={newReminderText}
                  onChange={(e) => setNewReminderText(e.target.value)}
                  placeholder="np. Powtórka zwrotów na lotnisko"
                  maxLength={160}
                  className="flex-1 h-11 px-4 rounded-xl bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-transparent focus:border-primary focus:outline-none"
                />
                <input
                  type="datetime-local"
                  value={newReminderDate}
                  onChange={(e) => setNewReminderDate(e.target.value)}
                  aria-label="Data i godzina przypomnienia"
                  className="h-11 px-3.5 rounded-xl bg-surface-container-highest text-on-surface text-sm border border-transparent focus:border-primary focus:outline-none"
                />
                <M3Button
                  type="button"
                  variant="tonal"
                  size="md"
                  onClick={handleAddReminder}
                  disabled={addingReminder || !newReminderText.trim()}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Dodaj
                </M3Button>
              </div>

              {reminders.length > 0 && (
                <ul className="divide-y divide-outline-variant/30">
                  {reminders.map((rem) => (
                    <li
                      key={rem.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleReminder(rem)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            rem.isSent
                              ? "bg-primary border-primary text-on-primary"
                              : "border-outline text-transparent"
                          }`}
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block text-sm truncate ${
                              rem.isSent
                                ? "line-through text-on-surface-variant"
                                : "text-on-surface"
                            }`}
                          >
                            {rem.content}
                          </span>
                          <span className="block text-xs text-on-surface-variant">
                            {new Date(rem.scheduledAt).toLocaleString("pl-PL", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReminder(rem.id)}
                        aria-label="Usuń przypomnienie"
                        className="m3-state-layer p-1.5 rounded-full text-on-surface-variant hover:text-error cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Storage & Offline Files Management */}
            <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-5">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-medium text-on-surface">
                  Pamięć i pliki
                </h3>
              </div>

              {/* Browser Offline Cache */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-on-surface">
                      Kursy zapisane offline na tym urządzeniu
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {offlineCourses.length > 0
                        ? `${offlineCourses.length} zapisanych • łącznie ${formatBytes(
                            offlineCourses.reduce((s, c) => s + c.bytes, 0)
                          )}`
                        : "Brak kursów zapisanych w pamięci przeglądarki"}
                    </p>
                  </div>
                  {offlineCourses.length > 0 && (
                    <M3Button
                      type="button"
                      variant="text"
                      size="sm"
                      onClick={handleClearAllOfflineCache}
                      className="!text-error hover:!bg-error-container/40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      Wyczyść wszystko
                    </M3Button>
                  )}
                </div>

                {offlineCourses.length > 0 && (
                  <ul className="divide-y divide-outline-variant/30 rounded-xl bg-surface-container px-3.5 py-1">
                    {offlineCourses.map((entry) => (
                      <li
                        key={entry.storageKey}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm text-on-surface truncate">
                            {entry.title}
                          </p>
                          <p className="text-xs text-on-surface-variant tabular-nums">
                            {formatBytes(entry.bytes)}
                            {entry.timestamp
                              ? ` • ${new Date(entry.timestamp).toLocaleDateString("pl-PL")}`
                              : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveOfflineCourse(entry.storageKey)
                          }
                          aria-label={`Usuń z pamięci offline: ${entry.title}`}
                          className="m3-state-layer p-1.5 rounded-full text-on-surface-variant hover:text-error cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Server Uploads Cleanup */}
              <div className="pt-4 border-t border-outline-variant/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-on-surface">
                      Pliki na serwerze (ilustracje, cache audio TTS, avatary)
                    </p>
                    <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                      {serverStorage
                        ? `${serverStorage.totalFiles} plików • ${formatBytes(serverStorage.totalBytes)} (ilustracje: ${formatBytes(serverStorage.images.bytes)}, audio: ${formatBytes(serverStorage.audio.bytes)}, avatary: ${formatBytes(serverStorage.avatars.bytes)})`
                        : "Sprawdzanie zajętości dysku..."}
                    </p>
                  </div>
                  <M3Button
                    type="button"
                    variant="outlined"
                    size="sm"
                    onClick={handleRunServerCleanup}
                    disabled={cleaningServer}
                  >
                    {cleaningServer ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        Sprzątanie...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        Posprzątaj osierocone pliki
                      </>
                    )}
                  </M3Button>
                </div>
                <p className="text-[11px] text-on-surface-variant">
                  Pliki usuniętych kursów i stare avatary są kasowane automatycznie.
                  Cache audio TTS ma automatyczny limit LRU 200 MB / 30 dni.
                </p>
              </div>
            </section>
          </form>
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
