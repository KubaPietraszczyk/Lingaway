"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CircleFlag } from "react-circle-flags";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { LANDING_COPY, type LandingLocale } from "./landingCopy";
import { ScrollytellingHero } from "./ScrollytellingHero";
import { FeatureCarousel } from "./FeatureCarousel";
import { HowItWorksShowcase } from "./HowItWorksShowcase";

gsap.registerPlugin(ScrollTrigger);

function ScenarioThumbnail({
  id,
  countryCode,
  languageLabel,
  emoji,
}: {
  id: string;
  countryCode: string;
  languageLabel: string;
  emoji: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-primary-container/50 border border-outline-variant/30 flex items-center justify-center">
      {!imgFailed ? (
        <img
          src={`/images/scenarios/${id}.jpg`}
          alt={languageLabel}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <span aria-hidden="true" className="text-4xl select-none">
          {emoji}
        </span>
      )}
      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface/90 backdrop-blur-sm border border-outline-variant/40 text-[11px] font-semibold text-on-surface shadow-xs">
        <span className="w-4 h-4 rounded-full overflow-hidden inline-flex items-center justify-center shrink-0">
          <CircleFlag countryCode={countryCode} height={16} />
        </span>
        {languageLabel}
      </span>
    </div>
  );
}

export function LandingPage() {
  const { isSignedIn } = useAuth();
  const [locale, setLocale] = useState<LandingLocale>("pl");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [overHero, setOverHero] = useState(true);
  const belowFoldRef = useRef<HTMLDivElement>(null);
  const copy = LANDING_COPY[locale];

  useEffect(() => {
    const handleScroll = () => {
      const below = belowFoldRef.current;
      if (!below) return;
      // On desktop ScrollytellingHero (>=1024px), stay in dark-glass mode until light M3 sections reach navbar
      const isNarrow = window.innerWidth < 1024;
      if (isNarrow) {
        setOverHero(false);
        return;
      }
      setOverHero(below.getBoundingClientRect().top > 64);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("no-scrollbar");
    document.body.classList.add("no-scrollbar");
    return () => {
      document.documentElement.classList.remove("no-scrollbar");
      document.body.classList.remove("no-scrollbar");
    };
  }, []);

  // Smooth GSAP scroll-reveal transitions for all sections below Hero
  useEffect(() => {
    const container = belowFoldRef.current;
    if (!container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const revealEls = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      for (const el of revealEls) {
        gsap.fromTo(
          el,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          }
        );
      }

      const staggerGroups = gsap.utils.toArray<HTMLElement>(
        "[data-reveal-group]"
      );
      for (const group of staggerGroups) {
        const children = Array.from(group.children);
        if (children.length === 0) continue;
        gsap.fromTo(
          children,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: group,
              start: "top 85%",
              once: true,
            },
          }
        );
      }
    }, belowFoldRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex flex-col overflow-x-clip">
      {/* Sticky Adaptive Glass Navbar */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          overHero
            ? "bg-black/20 backdrop-blur-md border-b border-white/10 text-white"
            : "bg-surface/85 backdrop-blur-xl border-b border-outline-variant/30 text-on-surface"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 group shrink-0"
          >
            <span className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold text-base shadow-sm">
              L
            </span>
            <span
              className={`text-base font-semibold tracking-tight transition-colors ${
                overHero ? "text-white" : "text-on-surface"
              }`}
            >
              Lingaway
            </span>
          </Link>

          <nav
            aria-label="Nawigacja strony"
            className={`hidden lg:flex items-center gap-6 text-sm font-medium whitespace-nowrap transition-colors ${
              overHero ? "text-white/80" : "text-on-surface-variant"
            }`}
          >
            <a
              href="#preview"
              className={`transition-colors ${
                overHero ? "hover:text-white" : "hover:text-on-surface"
              }`}
            >
              {copy.nav.preview}
            </a>
            <a
              href="#features"
              className={`transition-colors ${
                overHero ? "hover:text-white" : "hover:text-on-surface"
              }`}
            >
              {copy.nav.features}
            </a>
            <a
              href="#scenarios"
              className={`transition-colors ${
                overHero ? "hover:text-white" : "hover:text-on-surface"
              }`}
            >
              {copy.nav.scenarios}
            </a>
            <a
              href="#how-it-works"
              className={`transition-colors ${
                overHero ? "hover:text-white" : "hover:text-on-surface"
              }`}
            >
              {copy.nav.howItWorks}
            </a>
            <a
              href="#faq"
              className={`transition-colors ${
                overHero ? "hover:text-white" : "hover:text-on-surface"
              }`}
            >
              {copy.nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* PL / EN Language Toggle */}
            <div
              role="group"
              aria-label="Language switcher"
              className={`inline-flex items-center rounded-full border p-0.5 text-xs font-semibold transition-colors ${
                overHero
                  ? "bg-white/10 border-white/20"
                  : "bg-surface-container-low border-outline-variant/50"
              }`}
            >
              {(["pl", "en"] as const).map((lang) => {
                const active = locale === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLocale(lang)}
                    className={`px-2.5 py-1 rounded-full uppercase transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-on-primary"
                        : overHero
                          ? "text-white/75 hover:text-white"
                          : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>

            {isSignedIn ? (
              <Link
                href="/main-page"
                className="m3-state-layer inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary text-on-primary text-xs sm:text-sm font-medium shadow-sm whitespace-nowrap shrink-0"
              >
                <span>{copy.nav.openApp}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className={`hidden sm:inline-flex items-center h-9 px-3.5 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    overHero
                      ? "text-white/85 hover:text-white hover:bg-white/10"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                  }`}
                >
                  {copy.nav.signIn}
                </Link>
                <Link
                  href="/sign-up"
                  className="m3-state-layer inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary text-on-primary text-xs sm:text-sm font-medium shadow-sm whitespace-nowrap shrink-0"
                >
                  <span>{copy.nav.getStarted}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Scrollytelling "Hybrid Hack" Hero */}
        <ScrollytellingHero
          locale={locale}
          copy={copy}
          isSignedIn={Boolean(isSignedIn)}
        />

        {/* Below-the-fold animated sections */}
        <div ref={belowFoldRef}>
        {/* Key Value Strip */}
        <section
          aria-label="Kluczowe korzyści"
          className="border-b border-outline-variant/40 bg-surface-container-low/70"
        >
          <div
            data-reveal-group
            className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center"
          >
            {copy.highlights.map((item) => (
              <div key={item.label} className="space-y-1">
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-primary tabular-nums">
                  {item.value}
                </p>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Feature Showcase Carousel */}
        <div data-reveal>
          <FeatureCarousel
            locale={locale}
            copy={copy.carousel}
            isSignedIn={Boolean(isSignedIn)}
          />
        </div>

        {/* Real Travel Scenarios */}
        <section
          id="scenarios"
          className="bg-surface-container-low/60 border-y border-outline-variant/40 py-20 sm:py-24"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div data-reveal className="max-w-2xl space-y-3 mb-12">
              <span className="inline-block text-xs font-semibold uppercase tracking-widest text-primary">
                {copy.scenarios.eyebrow}
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-on-surface leading-tight">
                {copy.scenarios.title}
              </h2>
              <p className="text-base text-on-surface-variant">
                {copy.scenarios.subtitle}
              </p>
            </div>

            <div
              data-reveal-group
              className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
            >
              {copy.scenarios.items.map((item) => (
                <article
                  key={item.id}
                  className="group rounded-3xl bg-surface border border-outline-variant/40 p-5 sm:p-6 flex flex-col gap-5 hover:border-primary/40 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
                >
                  <ScenarioThumbnail
                    id={item.id}
                    countryCode={item.countryCode}
                    languageLabel={item.languageLabel}
                    emoji={item.emoji}
                  />
                  <div className="px-1.5 pb-1.5 flex-1 flex flex-col gap-3.5">
                    <h3 className="text-xl sm:text-2xl font-semibold text-on-surface">
                      {item.title}
                    </h3>
                    <div className="rounded-2xl bg-surface-container-low px-4 py-3.5 space-y-1">
                      <p className="text-sm sm:text-base font-semibold text-primary">
                        {item.phrase}
                      </p>
                      <p className="text-xs sm:text-sm text-on-surface-variant">
                        {item.translation}
                      </p>
                    </div>
                    <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works — Interactive 3-Step Showcase */}
        <div data-reveal>
          <HowItWorksShowcase
            locale={locale}
            copy={copy.steps}
            isSignedIn={Boolean(isSignedIn)}
          />
        </div>

        {/* FAQ Accordion */}
        <section
          id="faq"
          className="bg-surface-container-low/60 border-y border-outline-variant/40 py-20 sm:py-24"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <div data-reveal className="text-center space-y-3 mb-10">
              <span className="inline-block text-xs font-semibold uppercase tracking-widest text-primary">
                {copy.faq.eyebrow}
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-on-surface">
                {copy.faq.title}
              </h2>
            </div>

            <div data-reveal-group className="space-y-3">
              {copy.faq.items.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-surface border border-outline-variant/40 overflow-hidden transition-colors hover:border-primary/40"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-surface-container-low/60 transition-colors"
                    >
                      <span className="text-sm sm:text-base font-medium text-on-surface">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-on-surface-variant shrink-0 transition-transform duration-300 ease-out ${
                          isOpen ? "rotate-180 text-primary" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      className={`grid transition-all duration-300 ease-out ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 pb-4 text-sm text-on-surface-variant leading-relaxed">
                          {item.a}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
          <div
            data-reveal
            className="rounded-3xl bg-primary-container/55 border border-primary/25 p-8 sm:p-14 text-center flex flex-col items-center gap-5"
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface text-primary text-xs font-semibold shadow-xs">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.finalCta.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-on-surface max-w-2xl leading-tight">
              {copy.finalCta.title}
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant max-w-xl">
              {copy.finalCta.subtitle}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={isSignedIn ? "/main-page" : "/sign-up"}
                className="m3-state-layer inline-flex items-center gap-2 h-12 px-7 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm"
              >
                {isSignedIn
                  ? copy.finalCta.primarySignedIn
                  : copy.finalCta.primary}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              {!isSignedIn && (
                <Link
                  href="/sign-in"
                  className="m3-state-layer inline-flex items-center h-12 px-6 rounded-full border border-outline bg-surface/80 text-on-surface text-sm font-medium"
                >
                  {copy.finalCta.secondary}
                </Link>
              )}
            </div>
          </div>
        </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-outline-variant/40 bg-surface-container-low">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-primary text-on-primary flex items-center justify-center font-bold text-xs">
                L
              </span>
              <span className="text-sm font-semibold text-on-surface">
                Lingaway
              </span>
            </div>
            <p className="text-xs text-on-surface-variant">
              {copy.footer.tagline}
            </p>
            <p className="text-[11px] text-on-surface-variant/80">
              © {new Date().getFullYear()} {copy.footer.rights}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-on-surface-variant">
            <a
              href="#features"
              className="hover:text-on-surface transition-colors"
            >
              {copy.footer.links.features}
            </a>
            <a
              href="#scenarios"
              className="hover:text-on-surface transition-colors"
            >
              {copy.footer.links.scenarios}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-on-surface transition-colors"
            >
              {copy.footer.links.howItWorks}
            </a>
            <a href="#faq" className="hover:text-on-surface transition-colors">
              {copy.footer.links.faq}
            </a>
            <Link
              href={isSignedIn ? "/main-page" : "/sign-in"}
              className="hover:text-on-surface transition-colors"
            >
              {isSignedIn
                ? copy.footer.links.openApp
                : copy.footer.links.signIn}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
