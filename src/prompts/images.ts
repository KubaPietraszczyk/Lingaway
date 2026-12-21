import { getEnglishLanguageName } from "@/lib/languages";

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

const COUNTRY_LANDMARKS: Record<string, string> = {
  fr: "Parisian skyline with the Eiffel Tower, Arc de Triomphe, charming sidewalk café, and subtle blue-white-red French flag ribbons",
  it: "Rome's Colosseum, Venetian gondola canal, Tuscan cypress hills, and subtle green-white-red Italian flag accents",
  es: "Barcelona's Sagrada Família, sunny Andalusian plaza with terracotta roofs, palm trees, and subtle red-yellow Spanish flag accents",
  de: "Berlin's Brandenburg Gate, Neuschwanstein fairytale castle in the Alps, charming half-timbered houses, and subtle black-red-gold German flag accents",
  en: "London's Big Ben, Tower Bridge, red double-decker bus, and subtle British/American flag color accents",
  pt: "Lisbon's iconic yellow tram on a cobblestone hill, Belém Tower, coastal azulejo tiles, and subtle green-red Portuguese flag accents",
  ja: "Mount Fuji at golden hour, crimson torii gate, cherry blossom branches, pagoda silhouette, and subtle Japanese flag motif",
  ko: "Seoul's Gyeongbokgung palace roof, N Seoul Tower, lanterns, blossoming trees, and subtle South Korean flag motif",
  zh: "Great Wall winding over misty mountains, traditional red pagoda, glowing lanterns, and subtle red-gold Chinese accents",
  el: "Santorini whitewashed domes overlooking the Aegean Sea, Athens Parthenon on the Acropolis, olive branches, and subtle blue-white Greek flag accents",
  nl: "Amsterdam canal houses, classic windmills, tulip fields, bicycles by the water, and subtle red-white-blue Dutch flag accents",
  pl: "Kraków Old Town spires, Wawel Castle, Baltic lighthouse, and subtle white-red Polish flag accents",
  tr: "Istanbul's Blue Mosque skyline, colorful hot air balloons over Cappadocia, Bosphorus sunset, and subtle red-white Turkish accents",
  cz: "Prague's Charles Bridge, red-roofed Old Town towers, Vltava river at sunset, and subtle Czech flag color accents",
  cs: "Prague's Charles Bridge, red-roofed Old Town towers, Vltava river at sunset, and subtle Czech flag color accents",
  sv: "Stockholm's colorful Gamla Stan waterfront, Nordic archipelago, pine forests, and subtle blue-yellow Swedish flag accents",
  no: "Dramatic Norwegian fjords, colorful Bergen wooden houses, northern lights hint, and subtle red-white-blue Norwegian flag accents",
  da: "Copenhagen's colorful Nyhavn harbor, bicycles, coastal lighthouse, and subtle red-white Danish flag accents",
  hr: "Dubrovnik terracotta walled old town by the turquoise Adriatic Sea, sailboats, and subtle Croatian red-white-blue accents",
  th: "Ornate golden Thai temple spires, tropical longtail boat on emerald bay, palm silhouettes, and subtle Thai flag color accents",
  vi: "Ha Long Bay limestone karsts, glowing Hoi An lanterns, wooden boats, and subtle red-gold Vietnamese accents",
  ar: "Desert dunes at golden hour, ornate domes and arches, palm oasis, warm lantern glow",
  hi: "Taj Mahal silhouette at sunrise, colorful Rajasthani arches, marigold garlands, and subtle saffron-white-green Indian accents",
  ru: "Colorful onion domes, snowy birch trees, historic bridges at dusk",
  uk: "Golden-domed Kyiv skyline, sunlit sunflower fields, historic arches, and subtle blue-yellow Ukrainian flag accents",
};

export interface CourseBannerPromptInput {
  target_lang: string;
  travel_purpose?: string;
}

/**
 * Builds a wide 16:9 panoramic travel-poster banner prompt with iconic country
 * landmarks and subtle flag color motifs for the course header background.
 */
export function buildCourseBannerPrompt(input: CourseBannerPromptInput): string {
  const code = input.target_lang.trim().toLowerCase().split(/[-_]/)[0];
  const langName = getEnglishLanguageName(input.target_lang);
  const landmarkScene =
    COUNTRY_LANDMARKS[code] ??
    `Iconic landmarks, recognizable cultural architecture, scenic travel highlights, and subtle national flag color accents associated with ${langName}-speaking countries`;

  return [
    `Wide panoramic travel illustration banner featuring ${landmarkScene}.`,
    "Rich modern flat editorial vector art style, warm golden-hour sunlight, layered depth with scenic landmarks arranged gracefully toward the right side and softer atmospheric sky on the left for UI overlay readability.",
    "Purely visual artwork: absolutely no text, no letters, no words, no numbers, no logos, no labels, and no watermarks anywhere.",
  ].join(" ");
}
