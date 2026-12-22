// lib/offlineStore.ts
// Client-side Offline-First storage manager:
// - Stores course JSON in localStorage (`course_offline_cache_<courseId>`)
// - Caches course illustrations, banners, and MiniMax TTS MP3s in Cache API (`lingaway-media-v1`)
// - Persists TTS text->audioUrl mapping in localStorage (`lingaway_tts_url_map`)
// - Queues offline practice results (`lingaway_offline_practice_queue`) and syncs when online

export const OFFLINE_CACHE_PREFIX = "course_offline_cache_";
export const MEDIA_CACHE_NAME = "lingaway-media-v1";
export const PAGES_CACHE_NAME = "lingaway-pages-v3";
export const RSC_CACHE_NAME = "lingaway-rsc-v3";
export const STATIC_CACHE_NAME = "lingaway-static-v3";
const TTS_MAP_KEY = "lingaway_tts_url_map";
const PRACTICE_QUEUE_KEY = "lingaway_offline_practice_queue";

export interface OfflinePhrase {
  phrase_id: string;
  phrase_text: string;
  translated_text: string;
  phonetic_transcription?: string | null;
  language_code?: string | null;
  audio_url?: string | null;
  image_url?: string | null;
  context?: string | null;
  topic_label?: string | null;
  practiced?: boolean;
  correct?: boolean;
  last_practiced_at?: string | null;
}

export interface OfflineCourseData {
  id: string;
  title: string;
  description?: string;
  bannerUrl?: string | null;
  targetLanguageCode?: string | null;
  phrases: OfflinePhrase[];
  progress: number;
}

interface StoredOfflineCourse {
  courseId: string;
  courseData: OfflineCourseData;
  timestamp: number;
  cachedMediaUrls?: string[];
}

export interface QueuedPracticeItem {
  phraseId: string;
  correct: boolean;
  timeTaken: number;
  timestamp: number;
}

// ---------- TTS URL Map (persisted for offline playback) ----------

function readTtsMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(TTS_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeTtsMap(map: Record<string, string>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TTS_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildTtsCacheKey(text: string, lang?: string | null): string {
  return `${(lang ?? "auto").toLowerCase()}::${text.trim()}`;
}

export function getPersistedTtsUrl(
  text: string,
  lang?: string | null
): string | null {
  const map = readTtsMap();
  return map[buildTtsCacheKey(text, lang)] ?? null;
}

export function savePersistedTtsUrl(
  text: string,
  lang: string | null | undefined,
  audioUrl: string
): void {
  if (!audioUrl) return;
  const map = readTtsMap();
  map[buildTtsCacheKey(text, lang)] = audioUrl;
  writeTtsMap(map);
}

// ---------- Cache API helpers ----------

async function cacheUrlsInBrowser(urls: string[]): Promise<string[]> {
  if (typeof window === "undefined" || !("caches" in window)) return [];
  const unique = Array.from(new Set(urls.filter(Boolean)));
  if (unique.length === 0) return [];

  const cached: string[] = [];
  try {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    for (const url of unique) {
      try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (res.ok) {
          await cache.put(url, res.clone());
          cached.push(url);
        }
      } catch {
        // Skip failed individual asset
      }
    }
  } catch {
    // Ignore Cache API errors
  }
  return cached;
}

async function cacheHtmlAssets(htmlText: string): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  try {
    const assetPaths = new Set<string>();

    // 1. Parse actual <script src> and <link href> elements via DOMParser (handles parentheses like (pages) cleanly)
    try {
      const doc = new DOMParser().parseFromString(htmlText, "text/html");
      doc.querySelectorAll<HTMLScriptElement>("script[src]").forEach((s) => {
        const src = s.getAttribute("src");
        if (src && src.startsWith("/_next/static/")) assetPaths.add(src);
      });
      doc.querySelectorAll<HTMLLinkElement>("link[href]").forEach((l) => {
        const href = l.getAttribute("href");
        if (href && href.startsWith("/_next/static/")) assetPaths.add(href);
      });
    } catch {
      // Fall through to regex extraction
    }

    // 2. Also scan inline flight payloads (self.__next_f.push) for referenced chunks
    const normalized = htmlText
      .replace(/\\\//g, "/")
      .replace(/&amp;/g, "&");
    const matches = normalized.match(/\/_next\/static\/[^"'\s<>\\]+/g);
    if (matches) {
      for (const m of matches) {
        assetPaths.add(m);
      }
    }

    if (assetPaths.size === 0) return;

    const staticCache = await caches.open(STATIC_CACHE_NAME);
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    await Promise.all(
      Array.from(assetPaths).map(async (assetPath) => {
        try {
          const assetUrl = new URL(assetPath, window.location.origin).href;
          if (!isLocalhost) {
            const existing = await staticCache.match(assetUrl);
            if (existing) return;
          }
          const res = await fetch(assetUrl, { credentials: "same-origin" });
          if (res.ok) {
            await staticCache.put(assetUrl, res);
          }
        } catch {
          // Ignore individual asset failure
        }
      })
    );
  } catch {
    // Ignore
  }
}

export async function prewarmRoutes(routes: string[]): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  if (!navigator.onLine) return;
  try {
    const uniqueRoutes = Array.from(new Set(routes.filter(Boolean)));
    const pagesCache = await caches.open(PAGES_CACHE_NAME);
    let cursor = 0;
    const workerCount = Math.min(2, uniqueRoutes.length);
    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (cursor < uniqueRoutes.length) {
          const route = uniqueRoutes[cursor++];
          try {
            const fullUrl = new URL(route, window.location.origin).href;
            // Pre-warm full HTML document + all referenced /_next/static/* chunks
            const res = await fetch(fullUrl, {
              credentials: "same-origin",
              headers: { Accept: "text/html" },
            });
            const contentType = res.headers.get("content-type") ?? "";
            if (res.ok && !res.redirected && contentType.includes("text/html")) {
              await pagesCache.put(fullUrl, res.clone());
              const html = await res.text();
              await cacheHtmlAssets(html);
            }
          } catch {
            // Best-effort route warm-up
          }
        }
      })
    );
  } catch {
    // Ignore
  }
}

/**
 * Pre-caches core app shell pages, currently loaded scripts/styles (including Clerk JS),
 * and all saved offline course routes so refreshing (F5) works anywhere without internet.
 */
export async function warmCoreAppRoutes(): Promise<void> {
  if (typeof window === "undefined" || !navigator.onLine) return;

  // Cache currently loaded Clerk & static scripts/styles directly from the DOM
  if ("caches" in window) {
    try {
      const staticCache = await caches.open(STATIC_CACHE_NAME);
      const assetUrls = new Set<string>();

      document.querySelectorAll<HTMLScriptElement>("script[src]").forEach((s) => {
        if (
          s.src.includes("/_next/static/") ||
          s.src.includes("clerk.browser.js") ||
          s.src.includes("ui.browser.js") ||
          s.src.includes("@clerk/")
        ) {
          assetUrls.add(s.src);
        }
      });

      document
        .querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')
        .forEach((l) => {
          if (l.href.includes("/_next/static/")) {
            assetUrls.add(l.href);
          }
        });

      await Promise.all(
        Array.from(assetUrls).map(async (assetUrl) => {
          try {
            const existing = await staticCache.match(assetUrl, {
              ignoreVary: true,
            });
            if (existing) return;
            const isSameOrigin = assetUrl.startsWith(window.location.origin);
            const res = await fetch(assetUrl, {
              mode: isSameOrigin ? "same-origin" : "cors",
              credentials: isSameOrigin ? "same-origin" : "omit",
            });
            if (res.ok || res.type === "opaque") {
              await staticCache.put(assetUrl, res);
            }
          } catch {
            // Ignore individual asset failure
          }
        })
      );
    } catch {
      // Ignore Cache API errors
    }
  }

  const routes: string[] = [
    window.location.pathname,
    "/main-page",
    "/course-page",
    "/profile",
    "/review",
  ];

  const savedCourses = listAllOfflineCourses();
  for (const c of savedCourses) {
    routes.push(
      `/course/${c.id}`,
      `/flashcards/${c.id}`,
      `/gap-filler/${c.id}`,
      `/image-caption-game/${c.id}`,
      `/sentence-translator/${c.id}`,
      `/translation-game/${c.id}`
    );
  }

  await prewarmRoutes(routes);
}

// ---------- Course Save / Load / List / Delete ----------

export function isCourseSavedOffline(courseId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(`${OFFLINE_CACHE_PREFIX}${courseId}`) !== null;
  } catch {
    return false;
  }
}

export function loadCourseOffline(courseId: string): OfflineCourseData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${OFFLINE_CACHE_PREFIX}${courseId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredOfflineCourse;
    return parsed.courseData ?? null;
  } catch {
    return null;
  }
}

export function listAllOfflineCourses(): OfflineCourseData[] {
  if (typeof window === "undefined") return [];
  const results: Array<{ timestamp: number; data: OfflineCourseData }> = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(OFFLINE_CACHE_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as StoredOfflineCourse;
      if (parsed.courseData) {
        results.push({
          timestamp: parsed.timestamp ?? 0,
          data: parsed.courseData,
        });
      }
    }
  } catch {
    return [];
  }
  return results
    .toSorted((a, b) => b.timestamp - a.timestamp)
    .map((r) => r.data);
}

export interface SaveOfflineProgress {
  done: number;
  total: number;
  stage: "audio" | "media" | "done";
}

/**
 * Saves the full course for true offline use:
 * 1. Ensures every phrase has its MiniMax TTS `.mp3` generated & cached in Cache API
 * 2. Caches all phrase illustrations & course banner in Cache API
 * 3. Pre-warms the course & all 5 game routes in Cache API
 * 4. Persists updated course JSON + TTS lookup map in localStorage
 */
export async function saveCourseFullyOffline(
  courseData: OfflineCourseData,
  courseId: string,
  onProgress?: (progress: SaveOfflineProgress) => void
): Promise<{ ok: boolean; cachedAudioCount: number; cachedImageCount: number }> {
  try {
    const phrases = courseData.phrases.map((p) => ({ ...p }));
    const total = phrases.length;
    let done = 0;
    const mediaUrlsToCache: string[] = [];

    if (courseData.bannerUrl) {
      mediaUrlsToCache.push(courseData.bannerUrl);
    }

    onProgress?.({ done: 0, total, stage: "audio" });

    // Generate/fetch TTS URLs with bounded concurrency (3 parallel)
    let cursor = 0;
    const ttsMap = readTtsMap();
    const workerCount = Math.min(3, Math.max(1, phrases.length));

    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (cursor < phrases.length) {
          const idx = cursor++;
          const phrase = phrases[idx];

          if (phrase.image_url) {
            mediaUrlsToCache.push(phrase.image_url);
          }

          let audioUrl =
            phrase.audio_url ||
            ttsMap[
              buildTtsCacheKey(phrase.translated_text, phrase.language_code)
            ] ||
            null;

          if (!audioUrl && navigator.onLine) {
            try {
              const ttsRes = await fetch("/api/tts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  text: phrase.translated_text,
                  lang: phrase.language_code ?? null,
                  phraseId: phrase.phrase_id,
                }),
              });
              if (ttsRes.ok) {
                const ttsData = (await ttsRes.json()) as { audioUrl?: string };
                if (ttsData.audioUrl) {
                  audioUrl = ttsData.audioUrl;
                }
              }
            } catch {
              // Fall back gracefully if a single TTS call fails
            }
          }

          if (audioUrl) {
            phrase.audio_url = audioUrl;
            ttsMap[
              buildTtsCacheKey(phrase.translated_text, phrase.language_code)
            ] = audioUrl;
            mediaUrlsToCache.push(audioUrl);
          }

          done += 1;
          onProgress?.({ done, total, stage: "audio" });
        }
      })
    );

    writeTtsMap(ttsMap);

    onProgress?.({ done: total, total, stage: "media" });
    const cachedMediaUrls = await cacheUrlsInBrowser(mediaUrlsToCache);

    // Pre-warm core app pages + course & all 5 game shells so F5 works offline everywhere
    await prewarmRoutes([
      "/main-page",
      "/course-page",
      "/profile",
      `/course/${courseId}`,
      `/flashcards/${courseId}`,
      `/gap-filler/${courseId}`,
      `/image-caption-game/${courseId}`,
      `/sentence-translator/${courseId}`,
      `/translation-game/${courseId}`,
    ]);

    const updatedCourseData: OfflineCourseData = {
      ...courseData,
      targetLanguageCode:
        courseData.targetLanguageCode ?? phrases[0]?.language_code ?? null,
      phrases,
    };

    const payload: StoredOfflineCourse = {
      courseId,
      courseData: updatedCourseData,
      timestamp: Date.now(),
      cachedMediaUrls,
    };

    localStorage.setItem(
      `${OFFLINE_CACHE_PREFIX}${courseId}`,
      JSON.stringify(payload)
    );

    onProgress?.({ done: total, total, stage: "done" });

    return {
      ok: true,
      cachedAudioCount: cachedMediaUrls.filter((u) =>
        u.includes("/uploads/audio/")
      ).length,
      cachedImageCount: cachedMediaUrls.filter(
        (u) => u.includes("/uploads/images/") || u.includes("/uploads/banners/")
      ).length,
    };
  } catch (err) {
    console.error("saveCourseFullyOffline error:", err);
    return { ok: false, cachedAudioCount: 0, cachedImageCount: 0 };
  }
}

export async function removeCourseOffline(courseId: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const key = `${OFFLINE_CACHE_PREFIX}${courseId}`;
    const raw = localStorage.getItem(key);
    if (raw && "caches" in window) {
      try {
        const parsed = JSON.parse(raw) as StoredOfflineCourse;
        if (parsed.cachedMediaUrls?.length) {
          const cache = await caches.open(MEDIA_CACHE_NAME);
          await Promise.all(
            parsed.cachedMediaUrls.map((url) => cache.delete(url))
          );
        }
      } catch {
        // Ignore cache cleanup errors
      }
    }
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export async function clearAllOfflineCaches(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(OFFLINE_CACHE_PREFIX)) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      localStorage.removeItem(k);
    }
    localStorage.removeItem(TTS_MAP_KEY);
    localStorage.removeItem("userOnboardingData");

    if ("caches" in window) {
      await caches.delete(MEDIA_CACHE_NAME);
      await caches.delete(PAGES_CACHE_NAME);
      await caches.delete("lingaway-rsc-v3");
      await caches.delete("lingaway-static-v3");
      await caches.delete("lingaway-rsc-v2");
      await caches.delete("lingaway-pages-v2");
      await caches.delete("lingaway-static-v2");
      await caches.delete("lingaway-pages-v1");
    }
  } catch {
    // Ignore
  }
}

// ---------- Offline Practice Queue & Local Progress Update ----------

function updateLocalCourseProgress(phraseId: string, correct: boolean): void {
  if (typeof window === "undefined") return;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(OFFLINE_CACHE_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as StoredOfflineCourse;
      const idx = parsed.courseData?.phrases?.findIndex(
        (p) => p.phrase_id === phraseId
      );
      if (idx !== undefined && idx >= 0) {
        parsed.courseData.phrases[idx] = {
          ...parsed.courseData.phrases[idx],
          practiced: true,
          correct,
          last_practiced_at: new Date().toISOString(),
        };
        const total = parsed.courseData.phrases.length;
        const mastered = parsed.courseData.phrases.filter(
          (p) => p.practiced && p.correct
        ).length;
        parsed.courseData.progress =
          total > 0 ? Math.round((mastered / total) * 100) : 0;
        localStorage.setItem(key, JSON.stringify(parsed));
      }
    }
  } catch {
    // Ignore
  }
}

export function enqueueOfflinePractice(
  phraseId: string,
  correct: boolean,
  timeTaken: number
): void {
  if (typeof window === "undefined") return;
  updateLocalCourseProgress(phraseId, correct);
  try {
    const raw = localStorage.getItem(PRACTICE_QUEUE_KEY);
    const queue: QueuedPracticeItem[] = raw ? JSON.parse(raw) : [];
    queue.push({
      phraseId,
      correct,
      timeTaken,
      timestamp: Date.now(),
    });
    localStorage.setItem(PRACTICE_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore
  }
}

export function getOfflinePracticeQueueCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(PRACTICE_QUEUE_KEY);
    if (!raw) return 0;
    const queue = JSON.parse(raw) as QueuedPracticeItem[];
    return Array.isArray(queue) ? queue.length : 0;
  } catch {
    return 0;
  }
}

let flushingPromise: Promise<number> | null = null;

export async function flushOfflinePracticeQueue(): Promise<number> {
  if (typeof window === "undefined" || !navigator.onLine) return 0;
  if (flushingPromise) return flushingPromise;

  flushingPromise = (async () => {
    try {
      const raw = localStorage.getItem(PRACTICE_QUEUE_KEY);
      if (!raw) return 0;
      const queue = JSON.parse(raw) as QueuedPracticeItem[];
      if (!Array.isArray(queue) || queue.length === 0) return 0;

      const remaining: QueuedPracticeItem[] = [];
      let synced = 0;

      for (const item of queue) {
        try {
          const [practiceRes] = await Promise.all([
            fetch(`/api/phrases/${item.phraseId}/practice`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ correct: item.correct }),
            }),
            fetch("/api/game-results", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                phraseId: item.phraseId,
                score: item.correct ? 100 : 0,
                timeTaken: item.timeTaken,
              }),
            }),
          ]);

          if (practiceRes.ok || practiceRes.status === 404) {
            synced += 1;
          } else {
            remaining.push(item);
          }
        } catch {
          remaining.push(item);
        }
      }

      if (remaining.length > 0) {
        localStorage.setItem(PRACTICE_QUEUE_KEY, JSON.stringify(remaining));
      } else {
        localStorage.removeItem(PRACTICE_QUEUE_KEY);
      }

      return synced;
    } catch {
      return 0;
    } finally {
      flushingPromise = null;
    }
  })();

  return flushingPromise;
}
