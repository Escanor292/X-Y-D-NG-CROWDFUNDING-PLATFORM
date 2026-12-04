export type AssistantLocale = "vi" | "en";

export function parseAssistantLocale(value: unknown): AssistantLocale {
  return value === "vi" ? "vi" : "en";
}

export function pickAssistantText(locale: AssistantLocale, vi: string, en: string) {
  return locale === "vi" ? vi : en;
}
