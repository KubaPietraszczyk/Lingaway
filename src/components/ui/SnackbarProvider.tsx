"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { X, AlertCircle, CheckCircle2, Info } from "lucide-react";

type SnackbarVariant = "default" | "error" | "success";

interface SnackbarItem {
  id: number;
  message: string;
  variant: SnackbarVariant;
}

interface SnackbarContextValue {
  showSnackbar: (message: string, variant?: SnackbarVariant) => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function useSnackbar(): SnackbarContextValue {
  const ctx = useContext(SnackbarContext);
  if (!ctx) {
    throw new Error("useSnackbar must be used within a SnackbarProvider");
  }
  return ctx;
}

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const [snackbar, setSnackbar] = useState<SnackbarItem | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setSnackbar(null);
  }, []);

  const showSnackbar = useCallback(
    (message: string, variant: SnackbarVariant = "default") => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setSnackbar({ id: Date.now(), message, variant });
      timerRef.current = setTimeout(() => {
        setSnackbar(null);
        timerRef.current = null;
      }, 4000);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const variantClasses =
    snackbar?.variant === "error"
      ? "bg-error-container text-on-error-container border border-error/30"
      : snackbar?.variant === "success"
      ? "bg-primary-container text-on-primary-container border border-primary/20"
      : "bg-surface-container-highest text-on-surface border border-outline-variant/60";

  return (
    <SnackbarContext.Provider value={{ showSnackbar }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-24 md:bottom-6 md:left-20 lg:left-24 z-50 flex justify-center px-4"
      >
        {snackbar && (
          <div
            key={snackbar.id}
            role={snackbar.variant === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-center gap-3 max-w-md w-full sm:w-auto min-w-[260px] rounded-xl px-4 py-3 shadow-lg text-sm font-medium transition-all ${variantClasses}`}
          >
            {snackbar.variant === "error" ? (
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : snackbar.variant === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <Info className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span className="flex-1">{snackbar.message}</span>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Zamknij powiadomienie"
              className="m3-state-layer p-1 rounded-full shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </SnackbarContext.Provider>
  );
}
