"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CircleFlag } from "react-circle-flags";
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  MessageCircle,
  Plane,
  RotateCw,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { LandingCopy, LandingLocale } from "./landingCopy";

interface DemoCard {
  pl: string;
  en: string;
  es: string;
  phonetic: string;
  topicPl: string;
  topicEn: string;
}

const DEMO_CARDS: readonly DemoCard[] = [
  {
    pl: "Poproszę rachunek.",
    en: "Could I have the bill, please?",
    es: "La cuenta, por favor.",
    phonetic: "la KWEN-ta por fa-WOR",
    topicPl: "Restauracja",
    topicEn: "Restaurant",
  },
  {
    pl: "Gdzie jest najbliższa stacja metra?",
    en: "Where is the nearest metro station?",
    es: "¿Dónde está la estación de metro más cercana?",
    phonetic: "DON-de es-TA la es-ta-SJON de ME-tro mas ser-KA-na",
    topicPl: "Transport",
    topicEn: "Transport",
  },
  {
    pl: "Mam rezerwację na nazwisko Nowak.",
    en: "I have a reservation under Nowak.",
    es: "Tengo una reserva a nombre de Nowak.",
    phonetic: "TEN-go U-na re-SER-wa a NOM-bre de NO-wak",
    topicPl: "Hotel",
    topicEn: "Hotel",
  },
];

interface AppPreviewProps {
  locale: LandingLocale;
  copy: LandingCopy["preview"];
  isSignedIn?: boolean;
  compact?: boolean;
}

type PreviewTab = "course" | "tutor" | "trip";

/**
 * 100% pre-rendered, zero-API interactive mockup of the Lingaway workspace.
 * Uses only local state and optional instant browser SpeechSynthesis — never
 * blocks on network calls or authentication.
 */
export function AppPreview({
  locale,
  copy,
  isSignedIn = false,
  compact = false,
}: AppPreviewProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>("course");
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tutorSent, setTutorSent] = useState(false);

  const card = DEMO_CARDS[cardIndex];
  const promptText = locale === "pl" ? card.pl : card.en;
  const topicLabel = locale === "pl" ? card.topicPl : card.topicEn;

  const speakInstantLocal = (text: string) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof window.SpeechSynthesisUtterance === "undefined"
    ) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    window.speechSynthesis.speak(utterance);
  };

  const handleNextCard = () => {
    setFlipped(false);
    setCardIndex((prev) => (prev + 1) % DEMO_CARDS.length);
  };

  return (
    <div
      className={`w-full h-full bg-surface text-on-surface flex flex-col overflow-hidden select-none ${
        compact ? "rounded-2xl border border-outline-variant/60 shadow-2xl" : ""
      }`}
    >
      {/* Top App Bar */}
      <div className="px-3.5 py-2.5 bg-surface-container-low border-b border-outline-variant/40 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-lg bg-primary text-on-primary flex items-center justify-center font-bold text-xs shrink-0">
            L
          </span>
          <span className="text-xs font-semibold text-on-surface truncate">
            Lingaway
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[10px] font-medium truncate">
            <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            {copy.badge}
          </span>
        </div>

        {/* Mini Tab Switcher */}
        <div
          role="tablist"
          aria-label="Podgląd funkcji aplikacji"
          className="inline-flex rounded-full bg-surface-container p-0.5 border border-outline-variant/40 shrink-0"
        >
          {(
            [
              { id: "course", label: copy.tabCourse, icon: Layers },
              { id: "tutor", label: copy.tabTutor, icon: MessageCircle },
              { id: "trip", label: copy.tabTrip, icon: Plane },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Icon className="w-3 h-3" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div
        key={activeTab}
        className="landing-stage-enter flex-1 p-3.5 sm:p-4 flex flex-col justify-between gap-3 overflow-y-auto no-scrollbar"
      >
        {activeTab === "course" && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center">
                  <CircleFlag countryCode="es" height={24} />
                </span>
                <p className="text-xs font-medium text-on-surface truncate">
                  {copy.courseTitle}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-primary tabular-nums shrink-0">
                {copy.courseProgress}
              </span>
            </div>

            {/* Interactive Flashcard */}
            <button
              type="button"
              onClick={() => setFlipped((prev) => !prev)}
              className={`m3-state-layer flex-1 min-h-[140px] rounded-2xl border p-4 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer ${
                flipped
                  ? "bg-primary-container text-on-primary-container border-primary/30"
                  : "bg-surface-container-low text-on-surface border-outline-variant/50 hover:bg-surface-container"
              }`}
            >
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  flipped
                    ? "bg-primary text-on-primary"
                    : "bg-secondary-container text-on-secondary-container"
                }`}
              >
                {topicLabel}
              </span>

              <p className="text-base sm:text-lg font-medium leading-snug max-w-sm">
                {flipped ? card.es : promptText}
              </p>

              {flipped && (
                <p className="text-[11px] font-mono opacity-80">
                  /{card.phonetic}/
                </p>
              )}

              <span className="inline-flex items-center gap-1 text-[11px] opacity-70 mt-1">
                <RotateCw className="w-3 h-3" aria-hidden="true" />
                {flipped ? copy.flippedHint : copy.flipHint}
              </span>
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => speakInstantLocal(card.es)}
                className="m3-state-layer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                {copy.listen}
              </button>
              <button
                type="button"
                onClick={handleNextCard}
                className="m3-state-layer inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-medium cursor-pointer"
              >
                {copy.nextCard}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </>
        )}

        {activeTab === "tutor" && (
          <div className="flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <p className="text-[11px] text-on-surface-variant">
                {copy.tutorPrompt}
              </p>

              <div className="flex justify-end">
                <div className="rounded-2xl rounded-br-sm bg-primary text-on-primary px-3.5 py-2 text-xs max-w-[85%]">
                  {copy.tutorSampleUser}
                </div>
              </div>

              {tutorSent ? (
                <div className="space-y-2">
                  <div className="rounded-2xl rounded-bl-sm bg-surface-container-high text-on-surface px-3.5 py-2.5 text-xs leading-relaxed max-w-[92%]">
                    {copy.tutorSampleReply}
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-[11px] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {copy.tutorCorrection}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-outline-variant/60 p-4 text-center">
                  <button
                    type="button"
                    onClick={() => setTutorSent(true)}
                    className="m3-state-layer inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-medium cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.tutorTryButton}
                  </button>
                </div>
              )}
            </div>

            {tutorSent && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => speakInstantLocal("¿Me pones un café con leche?")}
                  className="m3-state-layer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy.listen}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "trip" && (
          <div className="flex-1 flex flex-col justify-between gap-3">
            <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-4 flex items-center gap-3.5">
              <span className="w-11 h-11 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center bg-surface-container-lowest">
                <CircleFlag countryCode="es" height={44} />
              </span>
              <div className="flex-1 min-w-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
                  <Plane className="w-3 h-3" aria-hidden="true" />
                  {copy.tripBadge}
                </span>
                <p className="text-sm font-medium text-on-surface mt-1">
                  {copy.tripTitle}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                    <div className="h-full w-[70%] rounded-full bg-primary" />
                  </div>
                  <span className="text-[11px] font-semibold text-primary tabular-nums">
                    70%
                  </span>
                </div>
                <p className="text-[11px] text-on-surface-variant mt-1">
                  {copy.tripReadiness}
                </p>
              </div>
            </div>

            <Link
              href={isSignedIn ? "/main-page" : "/sign-up"}
              className="m3-state-layer w-full inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-primary text-on-primary text-xs font-medium"
            >
              {copy.tripCta}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
