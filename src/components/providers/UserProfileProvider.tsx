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

export function UserProfileProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: clerkUser, isLoaded } = useUser();
  const [appUser, setAppUser] = useState<AppUserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!clerkUser?.id) {
      setAppUser(null);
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
      }
    } catch (err) {
      console.error("Failed to fetch app user profile:", err);
    } finally {
      setLoading(false);
    }
  }, [clerkUser?.id]);

  useEffect(() => {
    if (!isLoaded) return;
    refreshUser();
  }, [isLoaded, refreshUser]);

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
