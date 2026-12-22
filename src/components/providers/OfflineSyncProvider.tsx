"use client";

import { useEffect } from "react";
import {
  flushOfflinePracticeQueue,
  warmCoreAppRoutes,
} from "@/lib/offlineStore";
import { useSnackbar } from "@/components/ui/SnackbarProvider";

export function OfflineSyncProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { showSnackbar } = useSnackbar();

  useEffect(() => {
    // Register our custom Offline-First Service Worker and pre-warm core routes
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          if (navigator.onLine) {
            void warmCoreAppRoutes();
          }
        })
        .catch((err) => console.error("SW registration failed:", err));
    }

    const syncQueuedProgress = async () => {
      const syncedCount = await flushOfflinePracticeQueue();
      if (syncedCount > 0) {
        showSnackbar(
          `Zsynchronizowano ${syncedCount} zapisanych wyników z trybu offline.`,
          "success"
        );
      }
    };

    // Sync any pending offline practice results on mount & whenever connectivity returns
    if (typeof navigator !== "undefined" && navigator.onLine) {
      void syncQueuedProgress();
    }

    window.addEventListener("online", syncQueuedProgress);
    return () => {
      window.removeEventListener("online", syncQueuedProgress);
    };
  }, [showSnackbar]);

  return <>{children}</>;
}
