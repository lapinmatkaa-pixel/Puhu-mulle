import type { TranslateProvider } from "../config";

export interface TranslationResult {
  translatedText: string;
  sourceLang: string;
  targetLang: string;
}

export interface TranslateOptions {
  provider?: TranslateProvider;
  endpoint?: string;
  apiKey?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}
