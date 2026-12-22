// lib/speech.ts
// Neural TTS via /api/tts (Replicate minimax/speech-2.8-turbo, cached on disk & Cache API)
// Plays cached MiniMax MP3s 100% offline, with automatic fallback to Web Speech API.

import { getSpeechLocaleForLanguage } from "./languages";
import {
  MEDIA_CACHE_NAME,
  buildTtsCacheKey,
  getPersistedTtsUrl,
  savePersistedTtsUrl,
} from "./offlineStore";

const clientAudioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let playbackToken = 0;

export function resolveSpeechLang(lang?: string | null): string {
  return getSpeechLocaleForLanguage(lang);
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function stopSpeaking(): void {
  playbackToken += 1;

  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }

  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }

  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

function speakWithWebSpeech(
  text: string,
  lang?: string | null,
  rate = 1
): boolean {
  if (!text.trim() || !isSpeechSynthesisSupported()) {
    return false;
  }

  const synth = window.speechSynthesis;
  const targetLocale = resolveSpeechLang(lang);

  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = targetLocale;
  utterance.rate = Math.min(1.5, Math.max(0.5, rate));

  const voices = synth.getVoices();
  if (voices.length > 0) {
    const exactVoice = voices.find(
      (voice) => voice.lang.toLowerCase() === targetLocale.toLowerCase()
    );
    const prefixVoice = voices.find((voice) =>
      voice.lang.toLowerCase().startsWith(targetLocale.slice(0, 2).toLowerCase())
    );
    const matchedVoice = exactVoice ?? prefixVoice;
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
  }

  synth.speak(utterance);
  return true;
}

async function resolvePlayableSrc(url: string): Promise<{
  src: string;
  isBlob: boolean;
}> {
  // Prefer direct Cache API match so offline playback works even without SW control
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const cache = await caches.open(MEDIA_CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        const blob = await cached.blob();
        return { src: URL.createObjectURL(blob), isBlob: true };
      }
    } catch {
      // Fall back to direct URL
    }
  }
  return { src: url, isBlob: false };
}

async function cacheAudioInBackground(url: string): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  try {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    const existing = await cache.match(url);
    if (!existing) {
      const res = await fetch(url, { credentials: "same-origin" });
      if (res.ok) {
        await cache.put(url, res);
      }
    }
  } catch {
    // Best-effort background caching
  }
}

async function playAudioUrl(
  url: string,
  rate: number,
  token: number
): Promise<boolean> {
  if (typeof window === "undefined" || token !== playbackToken) {
    return false;
  }

  const { src, isBlob } = await resolvePlayableSrc(url);
  if (token !== playbackToken) {
    if (isBlob) URL.revokeObjectURL(src);
    return false;
  }

  const audio = new Audio(src);
  audio.playbackRate = rate;
  activeAudio = audio;
  if (isBlob) {
    activeObjectUrl = src;
  }

  const cleanup = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    if (isBlob && activeObjectUrl === src) {
      URL.revokeObjectURL(src);
      activeObjectUrl = null;
    }
  };

  audio.onended = cleanup;

  try {
    await audio.play();
    return true;
  } catch {
    cleanup();
    return false;
  }
}

export function speakText(
  text: string,
  lang?: string | null,
  rate = 1
): boolean {
  const trimmed = text.trim();
  if (!trimmed || typeof window === "undefined") {
    return false;
  }

  const clampedRate = Math.min(1.5, Math.max(0.5, rate));

  // Cancel any previous playback and capture a fresh token
  stopSpeaking();
  const currentToken = playbackToken;

  const cacheKey = buildTtsCacheKey(trimmed, lang);
  const cachedUrl =
    clientAudioCache.get(cacheKey) ?? getPersistedTtsUrl(trimmed, lang);

  if (cachedUrl) {
    clientAudioCache.set(cacheKey, cachedUrl);
    void playAudioUrl(cachedUrl, clampedRate, currentToken).then((played) => {
      if (!played && currentToken === playbackToken) {
        speakWithWebSpeech(trimmed, lang, clampedRate);
      }
    });
    return true;
  }

  // If offline and not in cache, immediately fall back to Web Speech API
  if (!navigator.onLine) {
    return speakWithWebSpeech(trimmed, lang, clampedRate);
  }

  // Fetch (or generate + cache) neural TTS from /api/tts, with Web Speech fallback
  void (async () => {
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, lang: lang ?? null }),
      });

      if (currentToken !== playbackToken) return;

      if (response.ok) {
        const data = (await response.json()) as { audioUrl?: string };
        if (data.audioUrl) {
          clientAudioCache.set(cacheKey, data.audioUrl);
          savePersistedTtsUrl(trimmed, lang, data.audioUrl);
          void cacheAudioInBackground(data.audioUrl);
          const played = await playAudioUrl(
            data.audioUrl,
            clampedRate,
            currentToken
          );
          if (played) return;
        }
      }
    } catch {
      // Network or offline error — fall through to Web Speech API
    }

    if (currentToken === playbackToken) {
      speakWithWebSpeech(trimmed, lang, clampedRate);
    }
  })();

  return true;
}
