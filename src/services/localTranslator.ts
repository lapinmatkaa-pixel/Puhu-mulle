import { TRANSLATE_ENDPOINT, TRANSLATE_TIMEOUT_MS } from "../config";
import { fetchJson } from "./fetchJson";
import type { TranslateOptions, TranslationResult } from "./translationTypes";

interface LibreTranslateResponse {
  translatedText?: unknown;
}

/**
 * Self-hosted LibreTranslate veya uyumlu yerel API üzerinden
 * telemetrisiz çeviri yapar.
 */
export async function translateWithLocal(
  text: string,
  sourceLang: string,
  targetLang: string,
  options: TranslateOptions = {}
): Promise<TranslationResult> {
  const input = text.trim();
  if (input.length === 0) {
    throw new Error("Text is empty");
  }
  if (sourceLang.trim().length === 0 || targetLang.trim().length === 0) {
    throw new Error("Source and target languages are required");
  }

  const payload: Record<string, string> = {
    q: input,
    source: sourceLang,
    target: targetLang,
    format: "text",
  };
  if (options.apiKey) {
    payload.api_key = options.apiKey;
  }

  const data = (await fetchJson(
    options.endpoint ?? TRANSLATE_ENDPOINT,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    {
      timeoutMs: options.timeoutMs ?? TRANSLATE_TIMEOUT_MS,
      signal: options.signal,
    }
  )) as LibreTranslateResponse;

  if (typeof data.translatedText !== "string") {
    throw new Error("Translation server returned no translatedText field");
  }

  return {
    translatedText: data.translatedText,
    sourceLang,
    targetLang,
  };
}
