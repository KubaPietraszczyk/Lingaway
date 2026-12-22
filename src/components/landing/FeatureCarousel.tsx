"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CircleFlag } from "react-circle-flags";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gamepad2,
  Headphones,
  Layers,
  Link2,
  MessageCircle,
  Plane,
  Puzzle,
  Sparkles,
  Turtle,
  Volume2,
  WifiOff,
} from "lucide-react";
import type { CarouselSlideCopy, LandingCopy, LandingLocale } from "./landingCopy";

interface FeatureCarouselProps {
  locale: LandingLocale;
  copy: LandingCopy["carousel"];
  isSignedIn: boolean;
}

function SlideVisual({
  slideId,
  locale,
}: {
  slideId: CarouselSlideCopy["id"];
  locale: LandingLocale;
}) {
  const isPl = locale === "pl";

  if (slideId === "custom-course") {
    return (
      <div className="w-full rounded-2xl bg-surface border border-outline-variant/50 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full overflow-hidden inline-flex items-center justify-center shrink-0">
              <CircleFlag countryCode="it" height={36} />
            </span>
            <div>
              <p className="text-sm font-semibold text-on-surface">
                {isPl ? "Włoski • Wakacje w Rzymie" : "Italian • Rome Getaway"}
              </p>
              <p className="text-xs text-on-surface-variant">
                {isPl ? "Poziom A2 • 20 zwrotów" : "Level A2 • 20 phrases"}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
            {isPl ? "Gotowy!" : "Ready!"}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(isPl
            ? ["☕ Restauracja", "✈️ Lotnisko", "🏨 Hotel", "🛍️ Zakupy"]
            : ["☕ Dining", "✈️ Airport", "🏨 Hotel", "🛍️ Shopping"]
          ).map((chip) => (
            <span
              key={chip}
              className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium"
            >
              {chip}
            </span>
          ))}
        </div>

        <div className="space-y-2 pt-1">
          {[
            {
              target: "Un espresso, per favore.",
              native: isPl ? "Poproszę espresso." : "An espresso, please.",
            },
            {
              target: "Quanto costa questo?",
              native: isPl ? "Ile to kosztuje?" : "How much is this?",
            },
          ].map((row) => (
            <div
              key={row.target}
              className="rounded-xl bg-surface-container-low px-3.5 py-2.5 flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-medium text-on-surface">
                  {row.target}
                </p>
                <p className="text-xs text-on-surface-variant">{row.native}</p>
              </div>
              <span className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slideId === "five-games") {
    const games = isPl
      ? [
          { icon: Layers, label: "Fiszki", desc: "Aktywne przypominanie" },
          { icon: Headphones, label: "Słuchaj i wpisz", desc: "Luki + dyktando" },
          { icon: Puzzle, label: "Ułóż zdanie", desc: "Rozsypanka z pułapkami" },
          { icon: Link2, label: "Połącz pary", desc: "Rundy z serią trafień" },
        ]
      : [
          { icon: Layers, label: "Flashcards", desc: "Active recall cards" },
          { icon: Headphones, label: "Listen & type", desc: "Gap-fill & dictation" },
          { icon: Puzzle, label: "Sentence builder", desc: "Word tiles + traps" },
          { icon: Link2, label: "Match pairs", desc: "Combo streak rounds" },
        ];

    return (
      <div className="w-full rounded-2xl bg-surface border border-outline-variant/50 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Gamepad2 className="w-4 h-4" aria-hidden="true" />
            {isPl ? "Tryby ćwiczeń" : "Practice modes"}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-xs font-semibold">
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            {isPl ? "Seria ×8" : "Streak ×8"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {games.map(({ icon: Icon, label, desc }) => (
            <div
              key={label}
              className="rounded-xl bg-surface-container-low border border-outline-variant/30 p-3 space-y-1.5"
            >
              <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-on-surface">{label}</p>
              <p className="text-[11px] text-on-surface-variant">{desc}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-primary-container/60 text-on-primary-container px-3.5 py-2.5 flex items-center justify-between text-xs font-medium">
          <span>{isPl ? "Skuteczność sesji" : "Session accuracy"}</span>
          <span className="font-bold tabular-nums">92%</span>
        </div>
      </div>
    );
  }

  if (slideId === "natural-voice") {
    return (
      <div className="w-full rounded-2xl bg-surface border border-outline-variant/50 p-5 space-y-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-full overflow-hidden inline-flex items-center justify-center shrink-0">
            <CircleFlag countryCode="fr" height={36} />
          </span>
          <div>
            <p className="text-sm font-semibold text-on-surface">
              Je voudrais un croissant, s&apos;il vous plaît.
            </p>
            <p className="text-xs font-mono text-on-surface-variant">
              /że wu-DRE ę krła-SĄ sil wu PLE/
            </p>
          </div>
        </div>

        {/* Stylized audio waveform */}
        <div
          aria-hidden="true"
          className="h-16 rounded-xl bg-surface-container-low px-4 flex items-center justify-between gap-1"
        >
          {[28, 52, 76, 44, 88, 64, 38, 92, 70, 48, 84, 58, 40, 74, 62, 34, 68, 46, 80, 50, 30].map(
            (h, i) => (
              <span
                key={i}
                className="flex-1 rounded-full bg-primary/80"
                style={{ height: `${h}%` }}
              />
            )
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-full bg-primary text-on-primary text-xs font-medium">
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            {isPl ? "Odsłuchaj (1.0×)" : "Listen (1.0×)"}
          </span>
          <span className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium">
            <Turtle className="w-4 h-4" aria-hidden="true" />
            {isPl ? "Wolniej (0.75×)" : "Slower (0.75×)"}
          </span>
        </div>
      </div>
    );
  }

  if (slideId === "ai-tutor") {
    return (
      <div className="w-full rounded-2xl bg-surface border border-outline-variant/50 p-5 space-y-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          {isPl ? "Rozmowa z Tutorem" : "Live Tutor Chat"}
        </div>

        <div className="flex justify-end">
          <div className="rounded-2xl rounded-br-sm bg-primary text-on-primary px-3.5 py-2 text-xs max-w-[85%]">
            {isPl
              ? "Excuse me, I want to go to airport by train."
              : "Excuse me, I want to go to airport by train."}
          </div>
        </div>

        <div className="rounded-2xl rounded-bl-sm bg-surface-container-low px-3.5 py-2.5 text-xs text-on-surface leading-relaxed">
          {isPl
            ? "Sure! Take the Airport Express from Platform 3. Trains leave every 15 minutes — do you already have a ticket?"
            : "Sure! Take the Airport Express from Platform 3. Trains leave every 15 minutes — do you already have a ticket?"}
        </div>

        <div className="rounded-xl bg-tertiary-container/70 text-on-tertiary-container px-3 py-2 text-[11px] font-medium">
          {isPl
            ? "Poprawka: „to airport” → „to the airport” (przed konkretnym miejscem dodajemy „the”)"
            : "Tip: “to airport” → “to the airport” (use “the” before a specific destination)"}
        </div>
      </div>
    );
  }

  // offline-trip
  return (
    <div className="w-full rounded-2xl bg-surface border border-outline-variant/50 p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
          <Plane className="w-3.5 h-3.5" aria-hidden="true" />
          {isPl ? "Wylot za 9 dni" : "Takeoff in 9 days"}
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-medium">
          <WifiOff className="w-3 h-3" aria-hidden="true" />
          {isPl ? "Zapisano offline" : "Saved offline"}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-full overflow-hidden inline-flex items-center justify-center shrink-0">
          <CircleFlag countryCode="jp" height={44} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-on-surface">
            {isPl ? "Japoński • Tokio" : "Japanese • Tokyo"}
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-surface-container-highest overflow-hidden">
              <div className="h-full w-[78%] rounded-full bg-primary" />
            </div>
            <span className="text-xs font-semibold text-primary tabular-nums">
              78%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          { val: "7", lbl: isPl ? "Dni z rzędu" : "Day streak" },
          { val: "42", lbl: isPl ? "Opanowane" : "Mastered" },
          { val: "94%", lbl: isPl ? "Skuteczność" : "Accuracy" },
        ].map((stat) => (
          <div key={stat.lbl} className="rounded-xl bg-surface-container-low p-2.5">
            <p className="text-base font-bold text-on-surface tabular-nums">
              {stat.val}
            </p>
            <p className="text-[11px] text-on-surface-variant">{stat.lbl}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FeatureCarousel({
  locale,
  copy,
  isSignedIn,
}: FeatureCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = copy.slides.length;
  const activeSlide = copy.slides[activeIndex];

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused, total]);

  const goPrev = () => {
    setPaused(true);
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const goNext = () => {
    setPaused(true);
    setActiveIndex((prev) => (prev + 1) % total);
  };

  return (
    <section
      id="features"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-on-surface leading-tight">
            {copy.title}
          </h2>
          <p className="text-base text-on-surface-variant leading-relaxed">
            {copy.subtitle}
          </p>
        </div>

        {/* Arrow Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={goPrev}
            aria-label={copy.prevLabel}
            className="m3-state-layer w-11 h-11 rounded-full border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label={copy.nextLabel}
            className="m3-state-layer w-11 h-11 rounded-full border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clickable Feature Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-4 mb-4">
        {copy.slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => {
                setPaused(true);
                setActiveIndex(idx);
              }}
              aria-pressed={isActive}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? "bg-primary text-on-primary shadow-xs"
                  : "bg-surface-container-low border border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {slide.eyebrow}
            </button>
          );
        })}
      </div>

      {/* Main Carousel Stage */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="rounded-3xl bg-surface-container-low border border-outline-variant/40 p-6 sm:p-10 overflow-hidden"
      >
        <div
          key={activeSlide.id}
          className="landing-stage-enter grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center"
        >
          {/* Left: Persuasive Marketing Copy */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-primary">
              {activeSlide.eyebrow}
            </span>
            <h3 className="text-2xl sm:text-3xl font-semibold text-on-surface leading-snug">
              {activeSlide.title}
            </h3>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {activeSlide.description}
            </p>

            <ul className="space-y-2.5 pt-1">
              {activeSlide.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-sm text-on-surface"
                >
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" aria-hidden="true" />
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                href={isSignedIn ? "/main-page" : "/sign-up"}
                className="m3-state-layer inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm transition-transform hover:-translate-y-0.5"
              >
                {activeSlide.cta}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right: Rich Visual Preview Card */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <div className="w-full max-w-md">
              <SlideVisual slideId={activeSlide.id} locale={locale} />
            </div>
          </div>
        </div>
      </div>

      {/* Dot Pagination */}
      <div className="flex items-center justify-center gap-2 mt-6">
        {copy.slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => {
                setPaused(true);
                setActiveIndex(idx);
              }}
              aria-label={`Slajd ${idx + 1}: ${slide.title}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                isActive
                  ? "w-8 bg-primary"
                  : "w-2 bg-outline-variant hover:bg-on-surface-variant"
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
