export type Locale = "zh-Hant" | "en" | "ja";

export const LOCALES: { id: Locale; label: string }[] = [
  { id: "zh-Hant", label: "繁體中文" },
  { id: "en", label: "English" },
  { id: "ja", label: "日本語" }
];

export const DEFAULT_LOCALE: Locale = "zh-Hant";
export const localeStorageKey = "ukiyo-dochu-locale";

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((item) => item.id === value);
}

/** Best match for the browser's languages: any Chinese → zh-Hant, Japanese → ja, otherwise English. */
export function detectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const lower = language.toLowerCase();
    if (lower.startsWith("zh")) return "zh-Hant";
    if (lower.startsWith("ja")) return "ja";
    if (lower.startsWith("en")) return "en";
  }
  return "en";
}
