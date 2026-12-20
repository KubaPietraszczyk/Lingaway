"use client";

import { ClerkLoaded, ClerkLoading, SignIn } from "@clerk/nextjs";
import Link from "next/link";

const clerkAppearance = {
  variables: {
    colorPrimary: "var(--md-sys-color-primary)",
    colorPrimaryForeground: "var(--md-sys-color-on-primary)",
    colorBackground: "transparent",
    colorForeground: "var(--md-sys-color-on-surface)",
    colorMutedForeground: "var(--md-sys-color-on-surface-variant)",
    colorInput: "var(--md-sys-color-surface-container-highest)",
    colorInputForeground: "var(--md-sys-color-on-surface)",
    colorNeutral: "var(--md-sys-color-on-surface)",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none bg-transparent border-0",
    card: "w-full shadow-none bg-transparent p-0 gap-4",
    header: "hidden",
    footer: "hidden",
    formFieldInput:
      "rounded-xl px-4 py-2.5 bg-surface-container-highest text-on-surface border border-outline-variant/50 focus:border-primary",
    formButtonPrimary:
      "bg-primary text-on-primary hover:opacity-90 rounded-full py-2.5 font-medium shadow-none",
    socialButtonsBlockButton:
      "rounded-full border border-outline-variant/60 bg-surface-container text-on-surface hover:bg-surface-container-high",
  },
};

export default function SignInPage() {
  return (
    <main
      id="main-content"
      className="min-h-dvh bg-surface text-on-surface flex flex-col items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-md flex flex-col items-center gap-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center text-xl font-bold shadow-sm">
            L
          </div>
          <h1 className="text-2xl font-medium text-on-surface">
            Witaj w Lingaway
          </h1>
          <p className="text-sm text-on-surface-variant">
            Zaloguj się, aby kontynuować naukę języków
          </p>
        </div>

        <div className="w-full rounded-3xl bg-surface-container-low border border-outline-variant/50 p-5 sm:p-6 flex flex-col items-center justify-center min-h-[260px]">
          <ClerkLoading>
            <div className="flex flex-col items-center gap-3 py-10 text-on-surface-variant">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-sm">Ładowanie formularza logowania...</p>
            </div>
          </ClerkLoading>
          <ClerkLoaded>
            <SignIn
              appearance={clerkAppearance}
              fallbackRedirectUrl="/main-page"
              routing="hash"
              signUpUrl="/sign-up"
            />
          </ClerkLoaded>
        </div>

        <p className="text-sm text-on-surface-variant">
          Nie masz jeszcze konta?{" "}
          <Link
            href="/sign-up"
            className="text-primary font-medium hover:underline px-1 py-0.5 rounded"
          >
            Zarejestruj się
          </Link>
        </p>
      </div>
    </main>
  );
}
