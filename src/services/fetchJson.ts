export interface FetchJsonOptions {
  timeoutMs: number;
  signal?: AbortSignal;
}

/**
 * JSON POST isteği yapar. Zaman aşımı ve iptal sinyali destekler.
 * Bağlantı hataları ve geçersiz JSON için anlaşılır hata verir.
 */
export async function fetchJson(
  url: string,
  init: RequestInit,
  options: FetchJsonOptions
): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs);
  const onExternalAbort = () => controller.abort();

  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener("abort", onExternalAbort, { once: true });
  }

  try {
    let response: Response;
    try {
      response = await fetch(url, { ...init, signal: controller.signal });
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        throw new Error("Request timed out or was cancelled");
      }
      throw new Error(`Request failed: ${(error as Error).message}`);
    }

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    try {
      return await response.json();
    } catch {
      throw new Error("Server returned invalid JSON");
    }
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener("abort", onExternalAbort);
  }
}
