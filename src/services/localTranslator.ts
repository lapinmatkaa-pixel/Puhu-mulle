export interface TranslationResult {
  translatedText: string;
  sourceLang: string;
  targetLang: string;
}

/**
 * Self-hosted LibreTranslate veya uyumlu yerel API üzerinden
 * telemetrisiz çeviri yapar.
 */
export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string,
  endpoint = "http://localhost:5000/translate"
): Promise<TranslationResult> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      q: text,
      source: sourceLang,
      target: targetLang,
      format: "text",
    }),
  });

  if (!response.ok) {
    throw new Error(`Çeviri hatası: ${response.status}`);
  }

  const data = await response.json();
  return {
    translatedText: data.translatedText,
    sourceLang,
    targetLang,
  };
}
