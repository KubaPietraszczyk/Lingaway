// lib/speech.ts
// Neural TTS via /api/tts (Replicate minimax/speech-02-turbo, cached on disk)
// with automatic fallback to browser Web Speech API (window.speechSynthesis).

import { getSpeechLocaleForLanguage } from "./languages";

const clientAudioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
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

async function playAudioUrl(
  url: string,
  rate: number,
  token: number
): Promise<boolean> {
  if (typeof window === "undefined" || token !== playbackToken) {
    return false;
  }

  const audio = new Audio(url);
  audio.playbackRate = rate;
  activeAudio = audio;

  audio.onended = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
  };

  try {
    await audio.play();
    return true;
  } catch {
    if (activeAudio === audio) {
      activeAudio = null;
    }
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

  const cacheKey = `${(lang ?? "auto").toLowerCase()}::${trimmed}`;
  const cachedUrl = clientAudioCache.get(cacheKey);

  if (cachedUrl) {
    void playAudioUrl(cachedUrl, clampedRate, currentToken).then((played) => {
      if (!played && currentToken === playbackToken) {
        speakWithWebSpeech(trimmed, lang, clampedRate);
      }
    });
    return true;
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
