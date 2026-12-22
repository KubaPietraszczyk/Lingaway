"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CircleFlag } from "react-circle-flags";
import {
  ArrowRight,
  Check,
  Flame,
  Plane,
  Sparkles,
  Volume2,
  WifiOff,
} from "lucide-react";
import type { LandingCopy, LandingLocale } from "./landingCopy";

interface ShowcaseLang {
  code: "fr" | "it" | "jp" | "gb";
  speechLang: string;
  namePl: string;
  nameEn: string;
  cityPl: string;
  cityEn: string;
  banner: string;
  samplePhrase: string;
  samplePhonetic: string;
  meaningPl: string;
  meaningEn: string;
  quizOptionsPl: [string, string, string];
  quizOptionsEn: [string, string, string];
  correctIndex: number;
}

const SHOWCASE_LANGS: readonly ShowcaseLang[] = [
  {
    code: "fr",
    speechLang: "fr-FR",
    namePl: "Francuski",
    nameEn: "French",
    cityPl: "Paryż",
    cityEn: "Paris",
    banner: "/images/scenarios/cafe-france.jpg",
    samplePhrase: "L’addition, s’il vous plaît.",
    samplePhonetic: "la-di-SJĄ sil wu PLE",
    meaningPl: "Poproszę o rachunek.",
    meaningEn: "The bill, please.",
    quizOptionsPl: [
      "Poproszę o rachunek.",
      "Gdzie jest lotnisko?",
      "Mam rezerwację.",
    ],
    quizOptionsEn: [
      "The bill, please.",
      "Where is the airport?",
      "I have a reservation.",
    ],
    correctIndex: 0,
  },
  {
    code: "it",
    speechLang: "it-IT",
    namePl: "Włoski",
    nameEn: "Italian",
    cityPl: "Rzym",
    cityEn: "Rome",
    banner: "/images/scenarios/hotel-italy.jpg",
    samplePhrase: "Ho una prenotazione.",
    samplePhonetic: "o U-na pre-no-ta-CJO-ne",
    meaningPl: "Mam rezerwację.",
    meaningEn: "I have a reservation.",
    quizOptionsPl: [
      "Ile to kosztuje?",
      "Mam rezerwację.",
      "Czy mogę zapłacić kartą?",
    ],
    quizOptionsEn: [
      "How much is this?",
      "I have a reservation.",
      "Can I pay by card?",
    ],
    correctIndex: 1,
  },
  {
    code: "jp",
    speechLang: "ja-JP",
    namePl: "Japoński",
    nameEn: "Japanese",
    cityPl: "Tokio",
    cityEn: "Tokyo",
    banner: "/images/scenarios/transit-japan.jpg",
    samplePhrase: "駅はどこですか？",
    samplePhonetic: "Eki wa doko desu ka?",
    meaningPl: "Gdzie jest stacja?",
    meaningEn: "Where is the station?",
    quizOptionsPl: [
      "Poproszę kawę.",
      "Dziękuję bardzo.",
      "Gdzie jest stacja?",
    ],
    quizOptionsEn: [
      "A coffee, please.",
      "Thank you very much.",
      "Where is the station?",
    ],
    correctIndex: 2,
  },
  {
    code: "gb",
    speechLang: "en-GB",
    namePl: "Angielski",
    nameEn: "English",
    cityPl: "Londyn",
    cityEn: "London",
    banner: "/images/scenarios/city-uk.jpg",
    samplePhrase: "Could I pay by contactless?",
    samplePhonetic: "kud aj pej baj KON-takt-les",
    meaningPl: "Czy mogę zapłacić zbliżeniowo?",
    meaningEn: "Pay smoothly with your card",
    quizOptionsPl: [
      "Czy mogę zapłacić zbliżeniowo?",
      "O której odjeżdża pociąg?",
      "Poproszę stolik dla dwóch osób.",
    ],
    quizOptionsEn: [
      "Pay smoothly with your card",
      "When does the train leave?",
      "A table for two, please.",
    ],
    correctIndex: 0,
  },
];

const CATEGORIES_PL = ["☕ Kawiarnia", "✈️ Lotnisko", "🏨 Hotel", "🛍️ Zakupy"];
const CATEGORIES_EN = ["☕ Café", "✈️ Airport", "🏨 Hotel", "🛍️ Shopping"];

interface HowItWorksShowcaseProps {
  locale: LandingLocale;
  copy: LandingCopy["steps"];
  isSignedIn: boolean;
}

export function HowItWorksShowcase({
  locale,
  copy,
  isSignedIn,
}: HowItWorksShowcaseProps) {
  const isPl = locale === "pl";

  const [activeStep, setActiveStep] = useState<number>(0);
  const [selectedLangIdx, setSelectedLangIdx] = useState<number>(0);
  const [selectedLevel, setSelectedLevel] = useState<"A1" | "B1" | "B2">("A1");
  const [selectedCats, setSelectedCats] = useState<number[]>([0, 1, 2]);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);

  const lang = SHOWCASE_LANGS[selectedLangIdx];
  const categories = isPl ? CATEGORIES_PL : CATEGORIES_EN;
  const quizOptions = isPl ? lang.quizOptionsPl : lang.quizOptionsEn;
  const isQuizCorrect = quizPicked === lang.correctIndex;

  const toggleCat = (idx: number) => {
    setSelectedCats((prev) => {
      if (prev.includes(idx)) {
        return prev.length > 1 ? prev.filter((i) => i !== idx) : prev;
      }
      return [...prev, idx];
    });
  };

  const speakQuick = (text: string, langCode: string) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof window.SpeechSynthesisUtterance === "undefined"
    ) {
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langCode;
    window.speechSynthesis.speak(u);
  };

  const handleSelectLang = (idx: number) => {
    setSelectedLangIdx(idx);
    setQuizPicked(null);
  };

  return (
    <section
      id="how-it-works"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28"
    >
      {/* Section Header */}
      <div className="max-w-2xl space-y-3 mb-14">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          {copy.eyebrow}
        </span>
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-on-surface leading-tight">
          {copy.title}
        </h2>
        <p className="text-base text-on-surface-variant">{copy.subtitle}</p>
      </div>

      {/* Interactive Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left: Vertical Timeline Steps (5 cols) */}
        <div className="lg:col-span-5 flex flex-col">
          {copy.items.map((step, idx) => {
            const isActive = activeStep === idx;
            const isCompleted = idx < activeStep;
            const isFirst = idx === 0;
            const isLast = idx === copy.items.length - 1;
            return (
              <div
                key={step.number}
                className="grid grid-cols-[1.25rem_1fr] gap-3 sm:gap-4"
              >
                {/* Track + Dot column — mathematically centered on each dot */}
                <div
                  aria-hidden="true"
                  className="flex flex-col items-center"
                >
                  <div
                    className={`w-0.5 h-8 transition-colors duration-300 ${
                      isFirst
                        ? "bg-transparent"
                        : idx <= activeStep
                          ? "bg-primary"
                          : "bg-outline-variant/40"
                    }`}
                  />
                  <span
                    className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-all duration-300 ${
                      isActive
                        ? "bg-primary border-primary scale-125 shadow-[0_0_0_4px_rgba(0,106,96,0.18)]"
                        : isCompleted
                          ? "bg-primary border-primary"
                          : "bg-surface border-outline-variant"
                    }`}
                  />
                  <div
                    className={`w-0.5 flex-1 transition-colors duration-300 ${
                      isLast
                        ? "bg-transparent"
                        : idx < activeStep
                          ? "bg-primary"
                          : "bg-outline-variant/40"
                    }`}
                  />
                </div>

                {/* Card column */}
                <div className={isLast ? "" : "pb-4"}>
                  <button
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    aria-pressed={isActive}
                    className={`w-full text-left rounded-3xl border p-5 sm:p-6 transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "bg-surface-container-low border-primary/50 shadow-md"
                        : "bg-surface border-outline-variant/40 hover:bg-surface-container-low/60 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`inline-flex w-10 h-10 rounded-2xl items-center justify-center font-mono text-xs font-bold shrink-0 transition-colors ${
                          isActive
                            ? "bg-primary text-on-primary"
                            : "bg-primary-container/70 text-on-primary-container"
                        }`}
                      >
                        {step.number}
                      </span>
                      <div className="space-y-1.5 min-w-0">
                        <h3 className="text-base sm:text-lg font-semibold text-on-surface leading-snug">
                          {step.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Live Connected Interactive Stage (7 cols) */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/50 p-5 sm:p-7 shadow-lg overflow-hidden">
            {/* Stage Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-outline-variant/30">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                {isPl
                  ? `Krok ${copy.items[activeStep].number} • Wypróbuj na żywo`
                  : `Step ${copy.items[activeStep].number} • Try it live`}
              </div>

              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveStep(i)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      activeStep === i
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    0{i + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 01: Interactive Mini-Configurator */}
            {activeStep === 0 && (
              <div key="step-0" className="landing-stage-enter space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                    {isPl ? "1. Wybierz kierunek podróży" : "1. Pick your destination"}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {SHOWCASE_LANGS.map((item, idx) => {
                      const active = selectedLangIdx === idx;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => handleSelectLang(idx)}
                          className={`p-3 rounded-2xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? "bg-primary-container border-primary text-on-primary-container shadow-xs"
                              : "bg-surface border-outline-variant/40 text-on-surface hover:bg-surface-container"
                          }`}
                        >
                          <span className="w-7 h-7 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center">
                            <CircleFlag countryCode={item.code} height={28} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              {isPl ? item.namePl : item.nameEn}
                            </p>
                            <p className="text-[10px] opacity-75 truncate">
                              {isPl ? item.cityPl : item.cityEn}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                      {isPl ? "2. Twój poziom" : "2. Your level"}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(["A1", "B1", "B2"] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setSelectedLevel(lvl)}
                          className={`py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            selectedLevel === lvl
                              ? "bg-secondary-container border-primary text-on-secondary-container"
                              : "bg-surface border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                      {isPl ? "3. Tematy wyjazdu" : "3. Trip topics"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {categories.map((cat, idx) => {
                        const on = selectedCats.includes(idx);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => toggleCat(idx)}
                            className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                              on
                                ? "bg-primary text-on-primary border-primary"
                                : "bg-surface border-outline-variant/40 text-on-surface-variant"
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <p className="text-xs text-on-surface-variant">
                    {isPl
                      ? `Wybrano: ${lang.namePl} (${selectedLevel}) • ${selectedCats.length} tematy`
                      : `Selected: ${lang.nameEn} (${selectedLevel}) • ${selectedCats.length} topics`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="m3-state-layer inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-on-primary text-xs font-medium cursor-pointer"
                  >
                    {isPl ? "Zobacz wygenerowany kurs" : "See generated course"}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 02: Live Generated Course Preview (synced with Step 01!) */}
            {activeStep === 1 && (
              <div
                key={`step-1-${lang.code}`}
                className="landing-stage-enter space-y-4"
              >
                <div className="relative rounded-2xl overflow-hidden border border-outline-variant/40 bg-surface">
                  <div className="relative h-36 sm:h-44 w-full">
                    <img
                      src={lang.banner}
                      alt={isPl ? lang.cityPl : lang.cityEn}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-white/40 shrink-0 inline-flex items-center justify-center">
                          <CircleFlag countryCode={lang.code} height={32} />
                        </span>
                        <div>
                          <p className="text-sm sm:text-base font-semibold leading-tight">
                            {isPl
                              ? `${lang.namePl} • ${lang.cityPl}`
                              : `${lang.nameEn} • ${lang.cityEn}`}
                          </p>
                          <p className="text-[11px] text-white/80">
                            {isPl
                              ? `Poziom ${selectedLevel} • 20 gotowych zwrotów`
                              : `Level ${selectedLevel} • 20 ready phrases`}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-medium">
                        <WifiOff className="w-3 h-3" aria-hidden="true" />
                        Offline
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold text-on-surface">
                        {lang.samplePhrase}
                      </p>
                      <p className="text-xs font-mono text-primary">
                        /{lang.samplePhonetic}/
                      </p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {isPl ? lang.meaningPl : lang.meaningEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakQuick(lang.samplePhrase, lang.speechLang)
                      }
                      className="m3-state-layer inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      {isPl ? "Odsłuchaj" : "Listen"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {(isPl
                    ? [
                        "20 naturalnych zwrotów",
                        "Ilustracje + baner kraju",
                        "Wymowa 1.0× i 0.75×",
                      ]
                    : [
                        "20 natural phrases",
                        "Custom artwork + banner",
                        "1.0× & 0.75× audio",
                      ]
                  ).map((feat) => (
                    <div
                      key={feat}
                      className="rounded-xl bg-surface border border-outline-variant/30 px-2.5 py-2 flex items-center justify-center gap-1.5 text-[11px] font-medium text-on-surface"
                    >
                      <Check
                        className="w-3.5 h-3.5 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="m3-state-layer inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-on-primary text-xs font-medium cursor-pointer"
                  >
                    {isPl ? "Sprawdź się w mini-grze" : "Try the mini-game"}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 03: Live Interactive Mini-Quiz (synced with Step 01!) */}
            {activeStep === 2 && (
              <div
                key={`step-2-${lang.code}`}
                className="landing-stage-enter space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold">
                    <Plane className="w-3.5 h-3.5" aria-hidden="true" />
                    {isPl
                      ? `Szybki quiz • ${lang.namePl}`
                      : `Quick Quiz • ${lang.nameEn}`}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-xs font-semibold tabular-nums">
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    {isQuizCorrect
                      ? isPl
                        ? "Gotowość 85%!"
                        : "85% ready!"
                      : isPl
                        ? "Gotowość 70%"
                        : "70% ready"}
                  </span>
                </div>

                <div className="rounded-2xl bg-surface border border-outline-variant/40 p-5 text-center space-y-2">
                  <p className="text-xs text-on-surface-variant">
                    {isPl
                      ? "Co oznacza ten zwrot?"
                      : "What does this phrase mean?"}
                  </p>
                  <p className="text-xl sm:text-2xl font-semibold text-on-surface">
                    {lang.samplePhrase}
                  </p>
                  <button
                    type="button"
                    onClick={() => speakQuick(lang.samplePhrase, lang.speechLang)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {isPl ? "Odsłuchaj wymowę" : "Play pronunciation"}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {quizOptions.map((option, idx) => {
                    const picked = quizPicked === idx;
                    const right = idx === lang.correctIndex;
                    let cls =
                      "bg-surface border-outline-variant/40 text-on-surface hover:border-primary/60";
                    if (quizPicked !== null) {
                      if (right) {
                        cls =
                          "bg-primary-container border-primary text-on-primary-container";
                      } else if (picked) {
                        cls =
                          "bg-error-container border-error text-on-error-container";
                      }
                    }

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setQuizPicked(idx)}
                        className={`m3-state-layer px-4 py-3 rounded-xl border text-left text-sm font-medium transition-all flex items-center justify-between cursor-pointer ${cls}`}
                      >
                        <span>{option}</span>
                        {quizPicked !== null && right && (
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1 flex items-center justify-between gap-3">
                  <p className="text-xs text-on-surface-variant">
                    {quizPicked === null
                      ? isPl
                        ? "Kliknij odpowiedź powyżej"
                        : "Pick an answer above"
                      : isQuizCorrect
                        ? isPl
                          ? "Świetnie! Tak właśnie działa nauka w Lingaway."
                          : "Nailed it! That’s how fast Lingaway sticks."
                        : isPl
                          ? "Prawie! W aplikacji ten zwrot trafiłby do „Powtórz błędne”."
                          : "Almost! In the app this joins your “Retry missed” deck."}
                  </p>
                  <Link
                    href={isSignedIn ? "/main-page" : "/sign-up"}
                    className="m3-state-layer inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-on-primary text-xs font-medium shrink-0"
                  >
                    {isPl ? "Zacznij za darmo" : "Start free"}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
