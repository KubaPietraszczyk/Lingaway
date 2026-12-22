"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, SlidersHorizontal, Copy, Check } from "lucide-react";
import { AppPreview } from "./AppPreview";
import type { LandingCopy, LandingLocale } from "./landingCopy";

// ============================================================================
// CONFIGURABLE CONSTANTS — adjust after rendering your WebP video sequence
// ============================================================================
export const FRAME_COUNT = 147;
export const FRAME_PATH = (index: number): string =>
  `/frames/frame_${String(index).padStart(4, "0")}.webp`;

export const SCROLL_DISTANCE = 4000; // px of pinned scroll travel
export const SCRUB_SMOOTHNESS = 0.5; // GSAP scrub lag in seconds
export const SOURCE_VIDEO_ASPECT = 16 / 9; // aspect ratio of your rendered frames

/**
 * Position and size of the laptop screen inside the FINAL frame (in % of the
 * original 16:9 frame). Tip: open `/?calibrate=1` and scroll to the end to
 * visually align this box with sliders and copy the exact values here.
 */
export interface LaptopScreenRect {
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  borderRadiusPx: number;
  perspectivePx: number;
  rotateXDeg: number;
  rotateYDeg: number;
  rotateZDeg: number;
}

export const LAPTOP_SCREEN_RECT: LaptopScreenRect = {
  xPct: 20.1,
  yPct: 22.1,
  widthPct: 60,
  heightPct: 65.7,
  borderRadiusPx: 6,
  perspectivePx: 1950,
  rotateXDeg: 3.5,
  rotateYDeg: 0.5,
  rotateZDeg: 0.2,
};

gsap.registerPlugin(ScrollTrigger);

/**
 * Computes `object-fit: cover` draw geometry for a source rectangle inside a
 * target viewport. Shared by both `<canvas>` drawing and `<AppPreview />`
 * overlay projection so they stay pixel-locked on every screen aspect ratio.
 */
function computeCoverGeometry(
  viewW: number,
  viewH: number,
  srcW: number,
  srcH: number
) {
  const viewAspect = viewW / Math.max(1, viewH);
  const srcAspect = srcW / Math.max(1, srcH);

  let drawW: number;
  let drawH: number;
  let offsetX: number;
  let offsetY: number;

  if (viewAspect > srcAspect) {
    drawW = viewW;
    drawH = viewW / srcAspect;
    offsetX = 0;
    offsetY = (viewH - drawH) / 2;
  } else {
    drawH = viewH;
    drawW = viewH * srcAspect;
    offsetX = (viewW - drawW) / 2;
    offsetY = 0;
  }

  return { drawW, drawH, offsetX, offsetY };
}

/**
 * Procedural 2D Canvas fallback scene (Earth orbit -> clouds -> cabin -> laptop)
 * rendered automatically when `/public/frames/frame_0001.webp` is not yet present.
 */
function drawProceduralFallback(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  progress: number,
  rect: LaptopScreenRect
) {
  const { drawW, drawH, offsetX, offsetY } = computeCoverGeometry(
    viewW,
    viewH,
    1920,
    1080
  );

  // Sky / space gradient transitioning from deep space -> stratosphere -> warm cabin dusk
  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  if (progress < 0.45) {
    const t = progress / 0.45;
    bg.addColorStop(0, `rgb(${Math.round(5 + t * 8)}, ${Math.round(12 + t * 26)}, ${Math.round(28 + t * 38)})`);
    bg.addColorStop(1, `rgb(${Math.round(8 + t * 14)}, ${Math.round(35 + t * 52)}, ${Math.round(48 + t * 44)})`);
  } else {
    const t = (progress - 0.45) / 0.55;
    bg.addColorStop(0, `rgb(${Math.round(13 + t * 6)}, ${Math.round(38 - t * 14)}, ${Math.round(66 - t * 34)})`);
    bg.addColorStop(1, `rgb(${Math.round(22 - t * 10)}, ${Math.round(87 - t * 62)}, ${Math.round(92 - t * 60)})`);
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  // Stage 1: Stars & Earth curvature (0.0 -> 0.40)
  if (progress < 0.45) {
    const alpha = Math.max(0, 1 - progress / 0.42);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 197.3) % 1) * viewW;
      const sy = ((i * 311.7) % 0.65) * viewH;
      const r = (i % 3 === 0 ? 1.8 : 1.0);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Earth horizon
    const zoom = 1 + progress * 3.2;
    const earthR = viewW * 0.9 * zoom;
    const earthCy = viewH * 0.72 + earthR - progress * viewH * 0.25;
    const earthGrad = ctx.createRadialGradient(
      viewW / 2,
      earthCy,
      earthR * 0.92,
      viewW / 2,
      earthCy,
      earthR * 1.06
    );
    earthGrad.addColorStop(0, "#006A60");
    earthGrad.addColorStop(0.55, "#4FD8C6");
    earthGrad.addColorStop(1, "rgba(79, 216, 198, 0)");
    ctx.fillStyle = earthGrad;
    ctx.beginPath();
    ctx.arc(viewW / 2, earthCy, earthR * 1.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stage 2: Clouds fly-through (0.25 -> 0.65)
  if (progress > 0.2 && progress < 0.72) {
    const cloudPhase = (progress - 0.2) / 0.52;
    const alpha = Math.sin(cloudPhase * Math.PI) * 0.45;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    for (let i = 0; i < 9; i++) {
      const spread = 1 + cloudPhase * 2.2;
      const cx = viewW / 2 + ((i - 4) * viewW * 0.16) * spread;
      const cy = viewH * (0.35 + (i % 3) * 0.16);
      const rx = viewW * 0.18 * spread;
      const ry = viewH * 0.08 * spread;
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, rx);
      g.addColorStop(0, "rgba(240, 253, 250, 0.85)");
      g.addColorStop(1, "rgba(240, 253, 250, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Stage 3: Cabin ambient glow & zooming into laptop screen (0.55 -> 1.0)
  if (progress > 0.52) {
    const t = Math.min(1, (progress - 0.52) / 0.38);
    const eased = 1 - Math.pow(1 - t, 3);
    const scale = 0.42 + eased * 0.58;

    const screenX = offsetX + (rect.xPct / 100) * drawW;
    const screenY = offsetY + (rect.yPct / 100) * drawH;
    const screenW = (rect.widthPct / 100) * drawW;
    const screenH = (rect.heightPct / 100) * drawH;

    const cx = screenX + screenW / 2;
    const cy = screenY + screenH / 2;
    const curW = screenW * scale;
    const curH = screenH * scale;
    const bezel = Math.max(12, curW * 0.024);

    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.4);

    // Subtle cabin tray glow
    const glow = ctx.createRadialGradient(cx, cy, curW * 0.2, cx, cy, curW * 0.9);
    glow.addColorStop(0, "rgba(79, 216, 198, 0.16)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, viewW, viewH);

    // Laptop lid / bezel
    ctx.fillStyle = "#0F172A";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(
      cx - curW / 2 - bezel,
      cy - curH / 2 - bezel,
      curW + bezel * 2,
      curH + bezel * 2,
      rect.borderRadiusPx + 8
    );
    ctx.fill();
    ctx.stroke();

    // Camera dot
    ctx.fillStyle = "rgba(148, 163, 184, 0.5)";
    ctx.beginPath();
    ctx.arc(cx, cy - curH / 2 - bezel / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Laptop base deck
    const baseW = (curW + bezel * 2) * 1.12;
    const baseH = Math.max(14, curH * 0.045);
    ctx.fillStyle = "#1E293B";
    ctx.beginPath();
    ctx.roundRect(cx - baseW / 2, cy + curH / 2 + bezel - 2, baseW, baseH, [0, 0, 14, 14]);
    ctx.fill();

    // Inner screen surface
    ctx.fillStyle = "#0D1514";
    ctx.beginPath();
    ctx.roundRect(cx - curW / 2, cy - curH / 2, curW, curH, rect.borderRadiusPx);
    ctx.fill();

    ctx.restore();
  }
}

interface ScrollytellingHeroProps {
  locale: LandingLocale;
  copy: LandingCopy;
  isSignedIn: boolean;
}

export function ScrollytellingHero({
  locale,
  copy,
  isSignedIn,
}: ScrollytellingHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const beat0Ref = useRef<HTMLDivElement>(null);
  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);

  const [useMobileHero, setUseMobileHero] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [isFullyLoaded, setIsFullyLoaded] = useState(false);
  const [showCalibrator, setShowCalibrator] = useState(false);
  const [copiedRect, setCopiedRect] = useState(false);
  const [screenRect, setScreenRect] =
    useState<LaptopScreenRect>(LAPTOP_SCREEN_RECT);
  const [overlayStyle, setOverlayStyle] = useState<React.CSSProperties>({});

  const imagesRef = useRef<Array<HTMLImageElement | null>>(
    new Array(FRAME_COUNT).fill(null)
  );
  const loadedMaskRef = useRef<boolean[]>(new Array(FRAME_COUNT).fill(false));
  const lastDrawnFrameRef = useRef<number>(-1);
  const progressRef = useRef<number>(0);
  const fallbackRef = useRef<boolean>(false);
  const screenRectRef = useRef<LaptopScreenRect>(LAPTOP_SCREEN_RECT);

  useEffect(() => {
    screenRectRef.current = screenRect;
  }, [screenRect]);

  // Detect mobile viewport, prefers-reduced-motion, and ?calibrate=1
  useEffect(() => {
    const checkMode = () => {
      const isNarrow = window.innerWidth < 1024;
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      setUseMobileHero(isNarrow || prefersReduced);
    };
    checkMode();

    const params = new URLSearchParams(window.location.search);
    if (params.get("calibrate") === "1") {
      setShowCalibrator(true);
    }

    window.addEventListener("resize", checkMode);
    return () => window.removeEventListener("resize", checkMode);
  }, []);

  const updateOverlayBox = useCallback(
    (viewW: number, viewH: number, rect: LaptopScreenRect) => {
      const { drawW, drawH, offsetX, offsetY } = computeCoverGeometry(
        viewW,
        viewH,
        1920,
        1920 / SOURCE_VIDEO_ASPECT
      );
      setOverlayStyle({
        left: `${offsetX + (rect.xPct / 100) * drawW}px`,
        top: `${offsetY + (rect.yPct / 100) * drawH}px`,
        width: `${(rect.widthPct / 100) * drawW}px`,
        height: `${(rect.heightPct / 100) * drawH}px`,
        borderRadius: `${rect.borderRadiusPx}px`,
      });
    },
    []
  );

  const findNearestLoadedImage = (targetIdx: number): HTMLImageElement | null => {
    if (loadedMaskRef.current[targetIdx]) {
      return imagesRef.current[targetIdx];
    }
    for (let delta = 1; delta < FRAME_COUNT; delta++) {
      if (
        targetIdx - delta >= 0 &&
        loadedMaskRef.current[targetIdx - delta]
      ) {
        return imagesRef.current[targetIdx - delta];
      }
      if (
        targetIdx + delta < FRAME_COUNT &&
        loadedMaskRef.current[targetIdx + delta]
      ) {
        return imagesRef.current[targetIdx + delta];
      }
    }
    return null;
  };

  const renderFrame = useCallback(
    (frameIdx: number, force = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (!force && frameIdx === lastDrawnFrameRef.current && !fallbackRef.current) {
        return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const viewW = canvas.width / dpr;
      const viewH = canvas.height / dpr;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (fallbackRef.current) {
        drawProceduralFallback(
          ctx,
          viewW,
          viewH,
          progressRef.current,
          screenRectRef.current
        );
        lastDrawnFrameRef.current = frameIdx;
        ctx.restore();
        return;
      }

      const img = findNearestLoadedImage(frameIdx);
      if (img && img.naturalWidth > 0) {
        const { drawW, drawH, offsetX, offsetY } = computeCoverGeometry(
          viewW,
          viewH,
          img.naturalWidth,
          img.naturalHeight
        );
        ctx.clearRect(0, 0, viewW, viewH);
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        lastDrawnFrameRef.current = frameIdx;
      }

      ctx.restore();
    },
    []
  );

  // Sync canvas dimensions & overlay box on resize or calibration change
  useEffect(() => {
    if (useMobileHero) return;

    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      updateOverlayBox(w, h, screenRectRef.current);
      renderFrame(Math.max(0, lastDrawnFrameRef.current), true);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [useMobileHero, renderFrame, updateOverlayBox, screenRect]);

  // Progressive frame preloader (frame 1 & 180 first, then keyframes, then rest)
  useEffect(() => {
    if (useMobileHero) return;

    let cancelled = false;
    let loadedCount = 0;

    const markLoaded = (idx: number, img: HTMLImageElement) => {
      if (cancelled) return;
      imagesRef.current[idx] = img;
      loadedMaskRef.current[idx] = true;
      loadedCount += 1;
      setLoadProgress(Math.round((loadedCount / FRAME_COUNT) * 100));
      if (loadedCount >= FRAME_COUNT) {
        setIsFullyLoaded(true);
      }
      if (idx === 0 || idx === Math.round(progressRef.current * (FRAME_COUNT - 1))) {
        renderFrame(Math.round(progressRef.current * (FRAME_COUNT - 1)), true);
      }
    };

    const firstImg = new Image();
    firstImg.decoding = "async";
    firstImg.onload = () => {
      if (cancelled) return;
      fallbackRef.current = false;
      setFallbackMode(false);
      markLoaded(0, firstImg);

      // Build prioritized order: last frame -> every 6th keyframe -> remaining
      const order: number[] = [];
      if (FRAME_COUNT > 1) order.push(FRAME_COUNT - 1);
      for (let i = 6; i < FRAME_COUNT - 1; i += 6) order.push(i);
      for (let i = 1; i < FRAME_COUNT - 1; i++) {
        if (i % 6 !== 0) order.push(i);
      }

      // Bounded concurrency loader (8 parallel image fetches)
      let cursor = 0;
      const loadNext = () => {
        if (cancelled || cursor >= order.length) return;
        const idx = order[cursor++];
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          markLoaded(idx, img);
          loadNext();
        };
        img.onerror = () => {
          loadedCount += 1;
          setLoadProgress(Math.round((loadedCount / FRAME_COUNT) * 100));
          if (loadedCount >= FRAME_COUNT) setIsFullyLoaded(true);
          loadNext();
        };
        img.src = FRAME_PATH(idx + 1);
      };

      for (let w = 0; w < 8; w++) loadNext();
    };

    firstImg.onerror = () => {
      if (cancelled) return;
      // Graceful procedural canvas fallback when WebP sequence isn't generated yet
      fallbackRef.current = true;
      setFallbackMode(true);
      setIsFullyLoaded(true);
      renderFrame(0, true);
    };

    firstImg.src = FRAME_PATH(1);

    return () => {
      cancelled = true;
    };
  }, [useMobileHero, renderFrame]);

  // GSAP ScrollTrigger timeline
  useEffect(() => {
    if (useMobileHero) return;
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const state = { frame: 0 };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${SCROLL_DISTANCE}`,
          pin: true,
          scrub: SCRUB_SMOOTHNESS,
          anticipatePin: 1,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            const targetFrame = Math.min(
              FRAME_COUNT - 1,
              Math.max(0, Math.round(self.progress * (FRAME_COUNT - 1)))
            );
            renderFrame(targetFrame);

            // Toggle pointer-events cleanly once overlay reaches final 15%
            if (overlayRef.current) {
              overlayRef.current.style.pointerEvents =
                self.progress >= 0.88 ? "auto" : "none";
            }
          },
        },
      });

      // Keep timeline duration normalized to 0..1
      tl.to(state, { frame: FRAME_COUNT - 1, duration: 1, ease: "none" }, 0);

      // Hide scroll hint quickly
      if (scrollHintRef.current) {
        tl.to(scrollHintRef.current, { opacity: 0, y: 12, duration: 0.05 }, 0.02);
      }

      // Narration Beat 1: 5% -> 25%
      if (beat0Ref.current) {
        tl.fromTo(
          beat0Ref.current,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.06, ease: "power2.out" },
          0.05
        ).to(
          beat0Ref.current,
          { opacity: 0, y: -24, duration: 0.06, ease: "power2.in" },
          0.21
        );
      }

      // Narration Beat 2: 35% -> 55%
      if (beat1Ref.current) {
        tl.fromTo(
          beat1Ref.current,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.06, ease: "power2.out" },
          0.35
        ).to(
          beat1Ref.current,
          { opacity: 0, y: -24, duration: 0.06, ease: "power2.in" },
          0.51
        );
      }

      // Narration Beat 3: 65% -> 80%
      if (beat2Ref.current) {
        tl.fromTo(
          beat2Ref.current,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.05, ease: "power2.out" },
          0.65
        ).to(
          beat2Ref.current,
          { opacity: 0, y: -20, duration: 0.05, ease: "power2.in" },
          0.77
        );
      }

      // Hybrid Hack: Live AppPreview emerges smoothly in the last 15% (0.85 -> 1.0)
      if (overlayRef.current) {
        tl.fromTo(
          overlayRef.current,
          { opacity: 0, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.15, ease: "power2.out" },
          0.85
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [useMobileHero, renderFrame]);

  const handleCopyCalibration = () => {
    const snippet = `export const LAPTOP_SCREEN_RECT: LaptopScreenRect = {\n  xPct: ${screenRect.xPct},\n  yPct: ${screenRect.yPct},\n  widthPct: ${screenRect.widthPct},\n  heightPct: ${screenRect.heightPct},\n  borderRadiusPx: ${screenRect.borderRadiusPx},\n  perspectivePx: ${screenRect.perspectivePx},\n  rotateXDeg: ${screenRect.rotateXDeg},\n  rotateYDeg: ${screenRect.rotateYDeg},\n  rotateZDeg: ${screenRect.rotateZDeg},\n};`;
    void navigator.clipboard?.writeText(snippet);
    setCopiedRect(true);
    setTimeout(() => setCopiedRect(false), 2000);
  };

  // Mobile & prefers-reduced-motion: clean, instant hero without downloading 180 frames
  if (useMobileHero) {
    return (
      <section
        id="preview"
        className="pt-24 pb-12 px-4 sm:px-6 bg-gradient-to-b from-primary-container/30 via-surface to-surface"
      >
        <div className="max-w-2xl mx-auto flex flex-col gap-6 text-center">
          <span className="inline-flex self-center items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
            {copy.hero.mobileTag}
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-on-surface leading-tight">
            {copy.hero.mobileTitle}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
            {copy.hero.mobileSubtitle}
          </p>
          <div className="flex justify-center">
            <Link
              href={isSignedIn ? "/main-page" : "/sign-up"}
              className="m3-state-layer inline-flex items-center gap-2 h-12 px-7 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm"
            >
              {isSignedIn ? copy.nav.openApp : copy.hero.mobileCta}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-2 h-[360px] sm:h-[420px] text-left">
            <AppPreview
              locale={locale}
              copy={copy.preview}
              isSignedIn={isSignedIn}
              compact
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="preview"
      ref={sectionRef}
      className="relative w-full h-screen overflow-hidden bg-[#060D16] text-white"
    >
      {/* Full-viewport Retina Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block"
      />

      {/* Subtle vignette for text legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/60 pointer-events-none"
      />

      {/* Discreet Preloader Pill */}
      {!isFullyLoaded && !fallbackMode && (
        <div className="absolute bottom-6 right-6 z-30 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-xs text-white/90">
          <span>{copy.hero.loadingFrames}</span>
          <div className="w-16 h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full bg-[#4FD8C6] transition-all duration-150"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
          <span className="tabular-nums font-mono">{loadProgress}%</span>
        </div>
      )}

      {/* Fallback indicator (only shown until user drops WebP frames into public/frames) */}
      {fallbackMode && (
        <div className="absolute bottom-5 left-5 z-30 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] text-white/75">
          {copy.hero.fallbackBadge}
        </div>
      )}

      {/* Initial Scroll Hint */}
      <div
        ref={scrollHintRef}
        className="absolute inset-x-0 bottom-10 z-20 flex flex-col items-center gap-2 pointer-events-none"
      >
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/80">
          {copy.hero.scrollHint}
        </p>
        <span className="w-9 h-9 rounded-full border border-white/30 bg-black/30 backdrop-blur-sm flex items-center justify-center animate-bounce">
          <ArrowDown className="w-4 h-4 text-[#4FD8C6]" aria-hidden="true" />
        </span>
      </div>

      {/* 3 Narration Beats */}
      {[beat0Ref, beat1Ref, beat2Ref].map((ref, idx) => {
        const beat = copy.hero.beats[idx];
        return (
          <div
            key={idx}
            ref={ref}
            className="absolute inset-0 z-20 flex items-center justify-center px-6 pointer-events-none opacity-0"
          >
            <div className="max-w-2xl text-center space-y-4 rounded-3xl bg-black/40 backdrop-blur-md border border-white/12 px-8 py-7 shadow-2xl">
              <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-[#4FD8C6]">
                {beat.eyebrow}
              </span>
              <h1 className="text-3xl lg:text-5xl font-semibold tracking-tight text-white leading-[1.12]">
                {beat.title}
              </h1>
              <p className="text-sm lg:text-base text-white/80 leading-relaxed max-w-xl mx-auto">
                {beat.description}
              </p>
            </div>
          </div>
        );
      })}

      {/* Hybrid Hack Overlay: Live Interactive AppPreview locked onto laptop screen */}
      <div
        ref={overlayRef}
        style={{
          ...overlayStyle,
          opacity: 0,
          pointerEvents: "none",
          perspective: `${screenRect.perspectivePx}px`,
        }}
        className="absolute z-30"
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: `${screenRect.borderRadiusPx}px`,
            transform: `rotateX(${screenRect.rotateXDeg}deg) rotateY(${screenRect.rotateYDeg}deg) rotateZ(${screenRect.rotateZDeg}deg)`,
            transformOrigin: "center bottom",
          }}
          className={`overflow-hidden shadow-2xl ${
            showCalibrator ? "ring-2 ring-[#4FD8C6]" : ""
          }`}
        >
          <AppPreview
            locale={locale}
            copy={copy.preview}
            isSignedIn={isSignedIn}
          />
        </div>
      </div>

      {/* Optional Calibration HUD (`/?calibrate=1`) */}
      {showCalibrator && (
        <div className="fixed bottom-4 right-4 z-50 w-72 max-h-[85vh] overflow-y-auto rounded-2xl bg-black/85 backdrop-blur-md border border-white/20 p-4 text-xs text-white space-y-2.5 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="font-semibold inline-flex items-center gap-1.5 text-[#4FD8C6]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Kalibracja ekranu laptopa
            </span>
            <button
              type="button"
              onClick={handleCopyCalibration}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              {copiedRect ? (
                <>
                  <Check className="w-3 h-3 text-[#4FD8C6]" /> Skopiowano
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Kopiuj
                </>
              )}
            </button>
          </div>

          {(
            [
              { key: "xPct", label: "xPct (%)", min: 0, max: 60, step: 0.1 },
              { key: "yPct", label: "yPct (%)", min: 0, max: 60, step: 0.1 },
              { key: "widthPct", label: "widthPct (%)", min: 20, max: 95, step: 0.1 },
              { key: "heightPct", label: "heightPct (%)", min: 20, max: 95, step: 0.1 },
              { key: "borderRadiusPx", label: "radius (px)", min: 0, max: 32, step: 1 },
              { key: "perspectivePx", label: "perspective (px)", min: 400, max: 3000, step: 50 },
              { key: "rotateXDeg", label: "rotateX (deg)", min: -25, max: 25, step: 0.5 },
              { key: "rotateYDeg", label: "rotateY (deg)", min: -25, max: 25, step: 0.5 },
              { key: "rotateZDeg", label: "rotateZ (deg)", min: -10, max: 10, step: 0.2 },
            ] as const
          ).map(({ key, label, min, max, step }) => (
            <label key={key} className="block space-y-1">
              <div className="flex justify-between text-[11px] text-white/80">
                <span>{label}</span>
                <span className="font-mono">{screenRect[key]}</span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={screenRect[key]}
                onChange={(e) =>
                  setScreenRect((prev) => ({
                    ...prev,
                    [key]: parseFloat(e.target.value),
                  }))
                }
                className="w-full accent-[#4FD8C6]"
              />
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
