"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useUser } from "@clerk/nextjs";

export interface AppUserProfile {
  id: string;
  email: string;
  username: string;
  profilePicture?: string | null;
}

interface UserProfileContextValue {
  appUser: AppUserProfile | null;
  loading: boolean;
  displayName: string;
  displayEmail: string;
  avatarSrc: string;
  avatarSeed: string;
  refreshUser: () => Promise<void>;
  setProfilePicture: (url: string | null) => void;
}

const UserProfileContext = createContext<UserProfileContextValue | null>(null);

const USER_PROFILE_CACHE_KEY = "lingaway_offline_user_profile";

function readCachedProfile(): AppUserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_PROFILE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as AppUserProfile) : null;
  } catch {
    return null;
  }
}

export function UserProfileProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: clerkUser, isLoaded } = useUser();
  const [appUser, setAppUser] = useState<AppUserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cached = readCachedProfile();
    if (cached) {
      setAppUser(cached);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const cached = readCachedProfile();
      if (cached) setAppUser(cached);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/user/setup", {
        method: "GET",
        cache: "no-store",
      });
      if (response.ok) {
        const data = (await response.json()) as AppUserProfile;
        setAppUser(data);
        try {
          localStorage.setItem(USER_PROFILE_CACHE_KEY, JSON.stringify(data));
        } catch {
          // Ignore storage quota errors
        }
      } else if (response.status === 401) {
        setAppUser(null);
      }
    } catch (err) {
      console.error("Failed to fetch app user profile:", err);
      const cached = readCachedProfile();
      if (cached) setAppUser(cached);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser, isLoaded, clerkUser?.id]);

  const setProfilePicture = useCallback((url: string | null) => {
    setAppUser((prev) => (prev ? { ...prev, profilePicture: url } : prev));
  }, []);

  const value = useMemo<UserProfileContextValue>(() => {
    const displayName =
      appUser?.username ||
      clerkUser?.username ||
      clerkUser?.firstName ||
      "Użytkownik";
    const displayEmail =
      appUser?.email || clerkUser?.emailAddresses[0]?.emailAddress || "";
    const avatarSrc =
      appUser?.profilePicture ||
      (clerkUser?.hasImage ? clerkUser.imageUrl : "") ||
      "";
    const avatarSeed =
      clerkUser?.id || appUser?.id || displayEmail || displayName;

    return {
      appUser,
      loading,
      displayName,
      displayEmail,
      avatarSrc,
      avatarSeed,
      refreshUser,
      setProfilePicture,
    };
  }, [appUser, clerkUser, loading, refreshUser, setProfilePicture]);

  return (
    <UserProfileContext.Provider value={value}>
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile(): UserProfileContextValue {
  const ctx = useContext(UserProfileContext);
  if (!ctx) {
    throw new Error("useUserProfile must be used inside UserProfileProvider");
  }
  return ctx;
}
