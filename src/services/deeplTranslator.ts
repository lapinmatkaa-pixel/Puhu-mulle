import {
  DEEPL_API_KEY,
  DEEPL_API_URL,
  TRANSLATE_TIMEOUT_MS,
} from "../config";
import { fetchJson } from "./fetchJson";
import type { TranslateOptions, TranslationResult } from "./translationTypes";

interface DeepLResponse {
  translations?: { text?: unknown }[];
}

/**
 * DeepL API üzerinden çeviri yapar.
 * Anahtar EXPO_PUBLIC_DEEPL_API_KEY ortam değişkeninden veya
 * options.apiKey alanından okunur.
 */
export async function translateWithDeepL(
  text: string,
  sourceLang: string,
  targetLang: string,
  options: TranslateOptions = {}
): Promise<TranslationResult> {
  const input = text.trim();
  if (input.length === 0) {
    throw new Error("Text is empty");
  }
  if (targetLang.trim().length === 0) {
    throw new Error("Target language is required");
  }

  const apiKey = options.apiKey ?? DEEPL_API_KEY;
  if (apiKey.trim().length === 0) {
    throw new Error("DeepL API key is missing");
  }

  const body: Record<string, unknown> = {
    text: [input],
    target_lang: targetLang.trim().toUpperCase(),
  };
  const source = sourceLang.trim();
  if (source.length > 0 && source.toLowerCase() !== "auto") {
    body.source_lang = source.toUpperCase();
  }

  const data = (await fetchJson(
    options.endpoint ?? DEEPL_API_URL,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `DeepL-Auth-Key ${apiKey}`,
      },
      body: JSON.stringify(body),
    },
    {
      timeoutMs: options.timeoutMs ?? TRANSLATE_TIMEOUT_MS,
      signal: options.signal,
    }
  )) as DeepLResponse;

  const translatedText = data.translations?.[0]?.text;
  if (typeof translatedText !== "string") {
    throw new Error("DeepL returned no translation text");
  }

  return {
    translatedText,
    sourceLang,
    targetLang,
  };
}
