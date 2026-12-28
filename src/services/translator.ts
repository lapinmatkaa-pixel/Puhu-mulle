import { TRANSLATE_PROVIDER } from "../config";
import { translateWithDeepL } from "./deeplTranslator";
import { translateWithLocal } from "./localTranslator";
import type { TranslateOptions, TranslationResult } from "./translationTypes";

export type { TranslateOptions, TranslationResult } from "./translationTypes";

/**
 * Etkin sağlayıcı ile metni çevirir.
 * Sağlayıcı options.provider ile veya EXPO_PUBLIC_TRANSLATE_PROVIDER ile seçilir.
 */
export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string,
  options: TranslateOptions = {}
): Promise<TranslationResult> {
  const provider = options.provider ?? TRANSLATE_PROVIDER;
  if (provider === "deepl") {
    return translateWithDeepL(text, sourceLang, targetLang, options);
  }
  return translateWithLocal(text, sourceLang, targetLang, options);
}
