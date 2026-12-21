import { getEnglishLanguageName } from "@/lib/languages";

export interface PhrasePromptInput {
  source_lang: string;
  target_lang: string;
  proficiency_level: string;
  travel_purpose: string;
  categories?: string[];
  study_time: string;
}

const LEVEL_DESCRIPTIONS: Record<string, string> = {
  beginner: "A1 (beginner — short, concrete, essential everyday phrases)",
  elementary: "A2 (elementary — simple sentences for common situations)",
  intermediate: "B1 (intermediate — natural sentences and polite forms)",
  "upper-intermediate":
    "B2 (upper-intermediate — natural collocations and nuance)",
  advanced: "C1 (advanced — idiomatic, precise, fluent expressions)",
  proficiency: "C2 (proficiency — fully natural native-level register)",
};

export const PHRASES_SYSTEM_PROMPT = `You are an experienced foreign language curriculum designer and lexicographer.
You create authentic, practical phrase sets for a language-learning app with interactive games (flashcards, sentence builder, gap-filler, listening, match pairs).
Return ONLY a valid, raw JSON object matching the requested schema — no markdown, no \`\`\`json fences, no commentary.`;

export function buildPhrasesPrompt(input: PhrasePromptInput): string {
  const sourceName = getEnglishLanguageName(input.source_lang);
  const targetName = getEnglishLanguageName(input.target_lang);
  const levelDesc =
    LEVEL_DESCRIPTIONS[input.proficiency_level] ?? input.proficiency_level;

  const hours = Number(input.study_time);
  const studyTimeDesc =
    Number.isFinite(hours) && hours > 0
      ? hours < 1
        ? `${Math.round(hours * 60)} minutes per day`
        : `${hours} hour(s) per day`
      : `${input.study_time}`;

  const selectedCategories =
    Array.isArray(input.categories) && input.categories.length > 0
      ? input.categories
      : input.travel_purpose
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean);

  const hasMultipleCategories = selectedCategories.length > 1;
  const perCategory = hasMultipleCategories
    ? Math.max(1, Math.floor(20 / selectedCategories.length))
    : 20;

  const categoryDistributionRule = hasMultipleCategories
    ? `3. Mandatory category coverage: the learner selected ${selectedCategories.length} topics (${selectedCategories.join(", ")}). You MUST distribute the 20 phrases EVENLY across ALL ${selectedCategories.length} selected topics (approximately ${perCategory} phrases per topic) — NEVER focus on only one topic! Set each phrase's "topic_label" to match its topic in ${sourceName}.`
    : `3. Zero duplicates: cover diverse realistic situations within the topic "${input.travel_purpose}" without repeating near-identical sentences.`;

  return `Generate exactly 20 unique, practical phrases for a language course.

COURSE PARAMETERS:
- Source language (learner's native/interface language): ${sourceName} (${input.source_lang})
- Target language (language being learned): ${targetName} (${input.target_lang})
- Proficiency level: ${levelDesc}
- Selected topics / goals (${selectedCategories.length}): ${selectedCategories.join(", ") || input.travel_purpose}
- Planned study time: ${studyTimeDesc}

QUALITY RULES (CRITICAL):
1. Authenticity: every "target_text" must sound like natural native ${targetName} (not a literal word-for-word translation). Every "source_text" must be equally natural in ${sourceName}.
2. Game-friendly structure: at least 15 of the 20 phrases MUST be complete sentences or multi-word expressions (3 to 9 words) so they work well in Sentence Builder and Gap-Filler games. The remaining 3–5 may be essential 1–2 word expressions.
${categoryDistributionRule}
4. Zero duplicates & order by usefulness: never repeat near-identical sentences; start with the most essential everyday phrases within each topic.
5. "phonetic_transcription": clear, learner-friendly pronunciation guide for ${targetName} (without leading/trailing slashes).
6. "context": 1 short sentence in ${sourceName} explaining when to use the phrase. NEVER repeat or quote "target_text" inside "context", because "context" is shown as a hint before the learner answers.
7. "topic_label": a short 1–2 word subtopic label written strictly in ${sourceName} (e.g. equivalent of Greetings, Restaurant, Transport, Shopping, Questions, Help in ${sourceName}) — NEVER use priority labels like "critical" or "high".
8. "image_prompt": a concrete 1-sentence visual scene description in English depicting the situation, objects, or gestures (e.g. "A friendly traveler pointing at a train departure board in a sunlit station, flat vector illustration"). NEVER mention text, signs with writing, letters, or speech bubbles.

REQUIRED JSON FORMAT:
{
  "phrases": [
    {
      "source_text": "natural phrase in ${sourceName}",
      "target_text": "natural phrase in ${targetName}",
      "phonetic_transcription": "pronunciation guide without slashes",
      "context": "short usage situation in ${sourceName} (never revealing target_text)",
      "topic_label": "short subtopic label in ${sourceName}",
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
  const sourceName = getEnglishLanguageName(input.source_lang);
  const targetName = getEnglishLanguageName(input.target_lang);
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
      : "(none)";

  return `Generate exactly ${count} NEW, unique, practical phrases as a continuation of an existing language course.

CONTINUATION PARAMETERS:
- Source language (learner's native/interface language): ${sourceName} (${input.source_lang})
- Target language (language being learned): ${targetName} (${input.target_lang})
- Selected proficiency level: ${levelDesc}
- Selected topic for the new phrases: ${input.topic}
- Number of phrases to generate: exactly ${count}

PHRASES ALREADY IN THE COURSE (DO NOT REPEAT THEM OR CLOSE VARIATIONS):
${existingList}

QUALITY RULES (CRITICAL):
1. ZERO duplicates: none of the new phrases may repeat or closely paraphrase any existing phrase listed above.
2. Authenticity: every "target_text" must sound natural in ${targetName}, and every "source_text" must sound natural in ${sourceName}.
3. Game-friendly structure: at least ${minMultiWord} of the ${count} phrases MUST be multi-word sentences or expressions (3–9 words) for Sentence Builder and Gap-Filler games.
4. "phonetic_transcription": clear pronunciation guide for ${targetName} (without leading/trailing slashes).
5. "context": 1 short sentence in ${sourceName} describing the usage situation — NEVER repeat "target_text" inside it.
6. "topic_label": a short 1–2 word subtopic label strictly in ${sourceName}.
7. "image_prompt": a concrete 1-sentence visual scene description in English, with no text or speech bubbles.

REQUIRED JSON FORMAT:
{
  "phrases": [
    {
      "source_text": "natural phrase in ${sourceName}",
      "target_text": "natural phrase in ${targetName}",
      "phonetic_transcription": "pronunciation guide without slashes",
      "context": "short usage situation in ${sourceName} (never revealing target_text)",
      "topic_label": "short subtopic label in ${sourceName}",
      "image_prompt": "Concrete visual scene description in English with no text or speech bubbles"
    }
  ]
}`;
}
