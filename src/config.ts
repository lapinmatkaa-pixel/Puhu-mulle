export type TranslateProvider = "local" | "deepl";

const env =
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env ?? {};

function readEnv(name: string): string | undefined {
  const value = env[name];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

/** Çeviri sağlayıcısı: "local" (LibreTranslate) veya "deepl". */
export const TRANSLATE_PROVIDER: TranslateProvider =
  readEnv("EXPO_PUBLIC_TRANSLATE_PROVIDER") === "deepl" ? "deepl" : "local";

/**
 * Yerel çeviri sunucusu adresi.
 *
 * Varsayılan 10.0.2.2 adresi Android emülatöründen bilgisayardaki
 * yerel sunucuya erişir. Fiziksel cihazda bilgisayarın LAN IP'sini yaz.
 * Üretimde HTTPS kullan; Android açık HTTP trafiğini engeller.
 */
export const TRANSLATE_ENDPOINT =
  readEnv("EXPO_PUBLIC_TRANSLATE_ENDPOINT") ??
  "http://10.0.2.2:5000/translate";

/** DeepL API adresi. Ücretsiz hesaplar api-free.deepl.com kullanır. */
export const DEEPL_API_URL =
  readEnv("EXPO_PUBLIC_DEEPL_API_URL") ??
  "https://api-free.deepl.com/v2/translate";

/** DeepL API anahtarı. Boşsa DeepL sağlayıcısı hata verir. */
export const DEEPL_API_KEY = readEnv("EXPO_PUBLIC_DEEPL_API_KEY") ?? "";

/** Çeviri isteği için zaman aşımı (ms). */
export const TRANSLATE_TIMEOUT_MS = 15000;
