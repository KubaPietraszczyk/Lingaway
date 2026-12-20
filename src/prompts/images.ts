export interface PhraseImagePromptInput {
  target_text: string;
  context?: string;
  topic_label?: string;
  image_prompt?: string;
}

/**
 * Builds a clean visual-only art-direction prompt for prunaai/flux-fast.
 * Intentionally omits quoting `target_text` so the image model never renders
 * speech bubbles or foreign words that spoil language-learning games.
 */
export function buildPhraseImagePrompt(phrase: PhraseImagePromptInput): string {
  const scene =
    phrase.image_prompt?.trim() ||
    `A clear everyday travel or conversation scene illustrating: ${
      phrase.context || phrase.topic_label || "friendly daily communication"
    }`;

  return [
    scene,
    "Clean modern flat editorial vector illustration, warm cohesive color palette, expressive characters and clear visual storytelling, uncluttered composition, soft daylight, centered focal subject.",
    "Purely visual scene: absolutely no text, no letters, no words, no numbers, no speech bubbles, no comic balloons, no street signs with writing, no menus with writing, no logos, and no watermarks anywhere in the image.",
  ].join(" ");
}
