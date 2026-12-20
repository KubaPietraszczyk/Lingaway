// lib/languages.ts
// Single source of truth for all supported languages across onboarding,
// course cards, flags, database seeding, and Web Speech API locales.

export interface LanguageDefinition {
  code: string;
  polishName: string;
  englishName: string;
  nativeName: string;
  countryCode: string;
  flagEmoji: string;
  speechLocale: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageDefinition[] = [
  { code: "pl", polishName: "Polski", englishName: "Polish", nativeName: "Polski", countryCode: "pl", flagEmoji: "🇵🇱", speechLocale: "pl-PL" },
  { code: "en", polishName: "Angielski", englishName: "English", nativeName: "English", countryCode: "us", flagEmoji: "🇺🇸", speechLocale: "en-US" },
  { code: "de", polishName: "Niemiecki", englishName: "German", nativeName: "Deutsch", countryCode: "de", flagEmoji: "🇩🇪", speechLocale: "de-DE" },
  { code: "es", polishName: "Hiszpański", englishName: "Spanish", nativeName: "Español", countryCode: "es", flagEmoji: "🇪🇸", speechLocale: "es-ES" },
  { code: "fr", polishName: "Francuski", englishName: "French", nativeName: "Français", countryCode: "fr", flagEmoji: "🇫🇷", speechLocale: "fr-FR" },
  { code: "it", polishName: "Włoski", englishName: "Italian", nativeName: "Italiano", countryCode: "it", flagEmoji: "🇮🇹", speechLocale: "it-IT" },
  { code: "pt", polishName: "Portugalski", englishName: "Portuguese", nativeName: "Português", countryCode: "pt", flagEmoji: "🇵🇹", speechLocale: "pt-PT" },
  { code: "nl", polishName: "Holenderski", englishName: "Dutch", nativeName: "Nederlands", countryCode: "nl", flagEmoji: "🇳🇱", speechLocale: "nl-NL" },
  { code: "cs", polishName: "Czeski", englishName: "Czech", nativeName: "Čeština", countryCode: "cz", flagEmoji: "🇨🇿", speechLocale: "cs-CZ" },
  { code: "sk", polishName: "Słowacki", englishName: "Slovak", nativeName: "Slovenčina", countryCode: "sk", flagEmoji: "🇸🇰", speechLocale: "sk-SK" },
  { code: "uk", polishName: "Ukraiński", englishName: "Ukrainian", nativeName: "Українська", countryCode: "ua", flagEmoji: "🇺🇦", speechLocale: "uk-UA" },
  { code: "ru", polishName: "Rosyjski", englishName: "Russian", nativeName: "Русский", countryCode: "ru", flagEmoji: "🇷🇺", speechLocale: "ru-RU" },
  { code: "be", polishName: "Białoruski", englishName: "Belarusian", nativeName: "Беларуская", countryCode: "by", flagEmoji: "🇧🇾", speechLocale: "be-BY" },
  { code: "sv", polishName: "Szwedzki", englishName: "Swedish", nativeName: "Svenska", countryCode: "se", flagEmoji: "🇸🇪", speechLocale: "sv-SE" },
  { code: "no", polishName: "Norweski", englishName: "Norwegian", nativeName: "Norsk", countryCode: "no", flagEmoji: "🇳🇴", speechLocale: "nb-NO" },
  { code: "da", polishName: "Duński", englishName: "Danish", nativeName: "Dansk", countryCode: "dk", flagEmoji: "🇩🇰", speechLocale: "da-DK" },
  { code: "fi", polishName: "Fiński", englishName: "Finnish", nativeName: "Suomi", countryCode: "fi", flagEmoji: "🇫🇮", speechLocale: "fi-FI" },
  { code: "is", polishName: "Islandzki", englishName: "Icelandic", nativeName: "Íslenska", countryCode: "is", flagEmoji: "🇮🇸", speechLocale: "is-IS" },
  { code: "hu", polishName: "Węgierski", englishName: "Hungarian", nativeName: "Magyar", countryCode: "hu", flagEmoji: "🇭🇺", speechLocale: "hu-HU" },
  { code: "ro", polishName: "Rumuński", englishName: "Romanian", nativeName: "Română", countryCode: "ro", flagEmoji: "🇷🇴", speechLocale: "ro-RO" },
  { code: "bg", polishName: "Bułgarski", englishName: "Bulgarian", nativeName: "Български", countryCode: "bg", flagEmoji: "🇧🇬", speechLocale: "bg-BG" },
  { code: "hr", polishName: "Chorwacki", englishName: "Croatian", nativeName: "Hrvatski", countryCode: "hr", flagEmoji: "🇭🇷", speechLocale: "hr-HR" },
  { code: "sr", polishName: "Serbski", englishName: "Serbian", nativeName: "Српски", countryCode: "rs", flagEmoji: "🇷🇸", speechLocale: "sr-RS" },
  { code: "sl", polishName: "Słoweński", englishName: "Slovenian", nativeName: "Slovenščina", countryCode: "si", flagEmoji: "🇸🇮", speechLocale: "sl-SI" },
  { code: "el", polishName: "Grecki", englishName: "Greek", nativeName: "Ελληνικά", countryCode: "gr", flagEmoji: "🇬🇷", speechLocale: "el-GR" },
  { code: "lt", polishName: "Litewski", englishName: "Lithuanian", nativeName: "Lietuvių", countryCode: "lt", flagEmoji: "🇱🇹", speechLocale: "lt-LT" },
  { code: "lv", polishName: "Łotewski", englishName: "Latvian", nativeName: "Latviešu", countryCode: "lv", flagEmoji: "🇱🇻", speechLocale: "lv-LV" },
  { code: "et", polishName: "Estoński", englishName: "Estonian", nativeName: "Eesti", countryCode: "ee", flagEmoji: "🇪🇪", speechLocale: "et-EE" },
  { code: "tr", polishName: "Turecki", englishName: "Turkish", nativeName: "Türkçe", countryCode: "tr", flagEmoji: "🇹🇷", speechLocale: "tr-TR" },
  { code: "ar", polishName: "Arabski", englishName: "Arabic", nativeName: "العربية", countryCode: "sa", flagEmoji: "🇸🇦", speechLocale: "ar-SA" },
  { code: "he", polishName: "Hebrajski", englishName: "Hebrew", nativeName: "עברית", countryCode: "il", flagEmoji: "🇮🇱", speechLocale: "he-IL" },
  { code: "zh", polishName: "Chiński", englishName: "Chinese", nativeName: "中文", countryCode: "cn", flagEmoji: "🇨🇳", speechLocale: "zh-CN" },
  { code: "ja", polishName: "Japoński", englishName: "Japanese", nativeName: "日本語", countryCode: "jp", flagEmoji: "🇯🇵", speechLocale: "ja-JP" },
  { code: "ko", polishName: "Koreański", englishName: "Korean", nativeName: "한국어", countryCode: "kr", flagEmoji: "🇰🇷", speechLocale: "ko-KR" },
  { code: "th", polishName: "Tajski", englishName: "Thai", nativeName: "ไทย", countryCode: "th", flagEmoji: "🇹🇭", speechLocale: "th-TH" },
  { code: "vi", polishName: "Wietnamski", englishName: "Vietnamese", nativeName: "Tiếng Việt", countryCode: "vn", flagEmoji: "🇻🇳", speechLocale: "vi-VN" },
  { code: "id", polishName: "Indonezyjski", englishName: "Indonesian", nativeName: "Bahasa Indonesia", countryCode: "id", flagEmoji: "🇮🇩", speechLocale: "id-ID" },
  { code: "ms", polishName: "Malajski", englishName: "Malay", nativeName: "Bahasa Melayu", countryCode: "my", flagEmoji: "🇲🇾", speechLocale: "ms-MY" },
  { code: "hi", polishName: "Hindi", englishName: "Hindi", nativeName: "हिन्दी", countryCode: "in", flagEmoji: "🇮🇳", speechLocale: "hi-IN" },
  { code: "tl", polishName: "Filipiński (Tagalski)", englishName: "Filipino", nativeName: "Filipino", countryCode: "ph", flagEmoji: "🇵🇭", speechLocale: "fil-PH" },
] as const;

const BY_CODE = new Map<string, LanguageDefinition>(
  SUPPORTED_LANGUAGES.map((lang) => [lang.code.toLowerCase(), lang])
);

const BY_ALIAS = new Map<string, LanguageDefinition>();
for (const lang of SUPPORTED_LANGUAGES) {
  BY_ALIAS.set(lang.code.toLowerCase(), lang);
  BY_ALIAS.set(lang.countryCode.toLowerCase(), lang);
  BY_ALIAS.set(lang.polishName.toLowerCase(), lang);
  BY_ALIAS.set(lang.englishName.toLowerCase(), lang);
  BY_ALIAS.set(lang.nativeName.toLowerCase(), lang);
  BY_ALIAS.set(lang.speechLocale.toLowerCase(), lang);
}
// Extra common aliases
BY_ALIAS.set("en-gb", BY_CODE.get("en")!);
BY_ALIAS.set("pt-br", BY_CODE.get("pt")!);
BY_ALIAS.set("nb", BY_CODE.get("no")!);
BY_ALIAS.set("fil", BY_CODE.get("tl")!);
BY_ALIAS.set("tagalog", BY_CODE.get("tl")!);
BY_ALIAS.set("tagalski", BY_CODE.get("tl")!);
BY_ALIAS.set("filipiński", BY_CODE.get("tl")!);
BY_ALIAS.set("niderlandzki", BY_CODE.get("nl")!);

/**
 * Dictionary of languageCode -> Polish display name, sorted alphabetically.
 */
export const LANGUAGE_POLISH_MAP: Record<string, string> = Object.fromEntries(
  SUPPORTED_LANGUAGES.toSorted((a, b) =>
    a.polishName.localeCompare(b.polishName, "pl")
  ).map((lang) => [lang.code, lang.polishName])
);

export function findLanguage(query?: string | null): LanguageDefinition | undefined {
  if (!query) return undefined;
  const normalized = query.trim().toLowerCase();
  if (!normalized) return undefined;

  const exact = BY_ALIAS.get(normalized);
  if (exact) return exact;

  // Try base language subtag (e.g. "es-MX" -> "es")
  const base = normalized.split(/[-_]/)[0];
  if (base && BY_CODE.has(base)) {
    return BY_CODE.get(base);
  }

  return SUPPORTED_LANGUAGES.find(
    (lang) =>
      normalized.includes(lang.englishName.toLowerCase()) ||
      normalized.includes(lang.polishName.toLowerCase()) ||
      normalized.includes(lang.nativeName.toLowerCase())
  );
}

export function getEnglishLanguageName(codeOrName: string): string {
  return findLanguage(codeOrName)?.englishName ?? codeOrName;
}

export function getPolishLanguageName(codeOrName: string): string {
  return findLanguage(codeOrName)?.polishName ?? codeOrName;
}

export function getCountryCodeForLanguage(codeOrName?: string | null): string {
  if (!codeOrName) return "us";
  const normalized = codeOrName.trim().toLowerCase();
  if (normalized === "en-gb") return "gb";
  if (normalized === "pt-br") return "br";
  return findLanguage(codeOrName)?.countryCode ?? "us";
}

export function getSpeechLocaleForLanguage(codeOrName?: string | null): string {
  if (!codeOrName) return "en-US";
  const trimmed = codeOrName.trim();
  if (/^[a-z]{2,3}-[A-Za-z]{2,4}$/.test(trimmed)) {
    const [base, region] = trimmed.split("-");
    return `${base.toLowerCase()}-${region.toUpperCase()}`;
  }
  return findLanguage(trimmed)?.speechLocale ?? "en-US";
}
