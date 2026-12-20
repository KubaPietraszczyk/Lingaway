import { getPolishLanguageName } from "@/lib/languages";

export interface PhrasePromptInput {
  source_lang: string;
  target_lang: string;
  proficiency_level: string;
  travel_purpose: string;
  study_time: string;
}

const LEVEL_DESCRIPTIONS: Record<string, string> = {
  beginner: "A1 (początkujący — krótkie, konkretne, niezbędne zwroty)",
  elementary: "A2 (podstawowy — proste zdania w typowych sytuacjach)",
  intermediate: "B1 (średniozaawansowany — swobodne zdania i uprzejme formy)",
  "upper-intermediate": "B2 (wyższy średniozaawansowany — naturalne kolokacje i niuanse)",
  advanced: "C1 (zaawansowany — idiomatyczne, precyzyjne wypowiedzi)",
  proficiency: "C2 (biegły — w pełni naturalny, autentyczny rejestr)",
};

export const PHRASES_SYSTEM_PROMPT = `Jesteś doświadczonym metodykiem nauczania języków obcych i leksykografem.
Tworzysz autentyczne, życiowe zestawy zwrotów do nauki w aplikacji mobilnej z grami językowymi (fiszki, rozsypanka zdaniowa, uzupełnianie luk, słuchanie).
Zwracasz WYŁĄCZNIE poprawny, czysty obiekt JSON zgodny ze schematem — zero markdownu, zero bloków \`\`\`json, zero komentarzy.`;

export function buildPhrasesPrompt(input: PhrasePromptInput): string {
  const sourceName = getPolishLanguageName(input.source_lang);
  const targetName = getPolishLanguageName(input.target_lang);
  const levelDesc =
    LEVEL_DESCRIPTIONS[input.proficiency_level] ?? input.proficiency_level;

  const hours = Number(input.study_time);
  const studyTimeDesc =
    Number.isFinite(hours) && hours > 0
      ? hours < 1
        ? `${Math.round(hours * 60)} minut dziennie`
        : `${hours} godz. dziennie`
      : `${input.study_time}`;

  return `Wygeneruj dokładnie 20 unikalnych, praktycznych zwrotów do kursu językowego.

PARAMETRY KURSU:
- Język źródłowy (ojczysty ucznia): ${sourceName} (${input.source_lang})
- Język docelowy (nauczany): ${targetName} (${input.target_lang})
- Poziom zaawansowania: ${levelDesc}
- Główna tematyka / cel: ${input.travel_purpose}
- Planowany czas nauki: ${studyTimeDesc}

ZASADY JAKOŚCI (BARDZO WAŻNE):
1. Autentyczność: każdy zwrot w "target_text" musi brzmieć jak naturalna wypowiedź rodzimego użytkownika (nie kalka językowa). "source_text" musi być równie naturalne w języku ${sourceName}.
2. Struktura pod gry językowe: co najmniej 15 z 20 zwrotów MUSI być pełnymi zdaniami lub wyrażeniami wielowyrazowymi (od 3 do 9 słów), aby dobrze działały w grach „Ułóż zdanie” i „Uzupełnij luki”. Pozostałe 3–5 mogą być krótkimi, kluczowymi zwrotami (1–2 słowa).
3. Zero duplikatów: nie powtarzaj niemal identycznych zdań — pokryj różne realistyczne sytuacje w ramach tematu „${input.travel_purpose}”.
4. Kolejność od najważniejszych: zacznij od najbardziej potrzebnych zwrotów w codziennych sytuacjach, przechodząc stopniowo do bardziej szczegółowych.
5. "phonetic_transcription": czytelny zapis wymowy dla ucznia (bez ukośników na początku i końcu).
6. "context": 1 krótkie zdanie w języku ${sourceName} wyjaśniające sytuację użycia (np. „Gdy prosisz kelnera o rachunek po posiłku”). NIGDY nie powtarzaj w polu "context" tłumaczenia z "target_text", bo pole kontekstu bywa wyświetlane jako podpowiedź w grach.
7. "topic_label": krótka polska etykieta podtematu (1–2 słowa, np. „Powitania”, „Restauracja”, „Transport”, „Zakupy”, „Pytania”, „Pomoc”) — NIE używaj angielskich słów typu "critical" czy "high".
8. "image_prompt": konkretny, 1-zdaniowy opis scenki wizualnej po angielsku przedstawiającej sytuację, obiekty lub gesty (np. "A friendly traveler pointing at a train departure board in a sunlit station, flat vector illustration"). NIGDY nie wspominaj w "image_prompt" o napisach, znakach tekstowych ani dymkach dialogowych.

WYMAGANY FORMAT JSON:
{
  "phrases": [
    {
      "source_text": "naturalny zwrot w języku źródłowym",
      "target_text": "naturalny zwrot w języku docelowym",
      "phonetic_transcription": "zapis wymowy bez ukośników",
      "context": "krótki opis sytuacji użycia w języku źródłowym (bez zdradzania target_text)",
      "topic_label": "Krótki podtemat po polsku",
      "image_prompt": "Concrete visual scene description in English with no text or speech bubbles"
    }
  ]
}`;
}

export interface CourseContinuationPromptInput {
  source_lang: string;
  target_lang: string;
  proficiency_level: string;
  topic: string;
  count: number;
  existing_phrases: string[];
}

export function buildCourseContinuationPrompt(
  input: CourseContinuationPromptInput
): string {
  const sourceName = getPolishLanguageName(input.source_lang);
  const targetName = getPolishLanguageName(input.target_lang);
  const levelDesc =
    LEVEL_DESCRIPTIONS[input.proficiency_level] ?? input.proficiency_level;
  const count = Math.min(25, Math.max(5, Math.round(input.count)));
  const minMultiWord = Math.max(3, Math.floor(count * 0.75));

  const existingList =
    input.existing_phrases.length > 0
      ? input.existing_phrases
          .slice(0, 80)
          .map((p) => `- ${p}`)
          .join("\n")
      : "(brak)";

  return `Wygeneruj dokładnie ${count} NOWYCH, unikalnych i praktycznych zwrotów jako ciąg dalszy istniejącego kursu językowego.

PARAMETRY KONTYNUACJI:
- Język źródłowy (ojczysty ucznia): ${sourceName} (${input.source_lang})
- Język docelowy (nauczany): ${targetName} (${input.target_lang})
- Wybrany poziom zaawansowania: ${levelDesc}
- Wybrany temat nowych zwrotów: ${input.topic}
- Liczba zwrotów do wygenerowania: dokładnie ${count}

ZWROTY JUŻ ISTNIEJĄCE W KURSIE (NIE POWTARZAJ ICH ani ich bliskich wariantów):
${existingList}

ZASADY JAKOŚCI (BARDZO WAŻNE):
1. ZERO duplikatów: żaden nowy zwrot nie może powtarzać istniejących zwrotów powyżej ani być ich kosmetyczną wariacją.
2. Autentyczność: każdy zwrot w "target_text" musi brzmieć naturalnie dla rodzimego użytkownika, a "source_text" naturalnie w języku ${sourceName}.
3. Struktura pod gry językowe: co najmniej ${minMultiWord} z ${count} zwrotów MUSI być pełnymi zdaniami lub wyrażeniami wielowyrazowymi (3–9 słów), aby świetnie działały w rozsypankach i uzupełnianiu luk.
4. "phonetic_transcription": czytelny zapis wymowy (bez ukośników na początku i końcu).
5. "context": 1 krótkie zdanie w języku ${sourceName} opisujące sytuację użycia — NIGDY nie powtarzaj w nim "target_text".
6. "topic_label": krótka polska etykieta podtematu (1–2 słowa).
7. "image_prompt": konkretny 1-zdaniowy opis scenki wizualnej po angielsku, bez napisów i dymków dialogowych.

WYMAGANY FORMAT JSON:
{
  "phrases": [
    {
      "source_text": "naturalny zwrot w języku źródłowym",
      "target_text": "naturalny zwrot w języku docelowym",
      "phonetic_transcription": "zapis wymowy bez ukośników",
      "context": "krótki opis sytuacji użycia w języku źródłowym (bez zdradzania target_text)",
      "topic_label": "Krótki podtemat po polsku",
      "image_prompt": "Concrete visual scene description in English with no text or speech bubbles"
    }
  ]
}`;
}
