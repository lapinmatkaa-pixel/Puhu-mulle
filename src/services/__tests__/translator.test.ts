import { translateWithLocal } from "../localTranslator";
import { translateWithDeepL } from "../deeplTranslator";
import { translateText } from "../translator";

function mockFetchResponse(body: unknown, ok = true, status = 200) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok,
    status,
    json: async () => body,
  });
  (global as unknown as { fetch: typeof fetch }).fetch =
    fetchMock as unknown as typeof fetch;
  return fetchMock;
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("translateWithLocal", () => {
  it("rejects empty text", async () => {
    await expect(translateWithLocal("   ", "en", "tr")).rejects.toThrow(
      "Text is empty"
    );
  });

  it("sends the expected payload and returns translated text", async () => {
    const fetchMock = mockFetchResponse({ translatedText: "Merhaba" });

    const result = await translateWithLocal("Hello", "en", "tr", {
      endpoint: "http://example.test/translate",
      apiKey: "secret",
    });

    expect(result.translatedText).toBe("Merhaba");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://example.test/translate");
    expect(JSON.parse(init.body)).toEqual({
      q: "Hello",
      source: "en",
      target: "tr",
      format: "text",
      api_key: "secret",
    });
  });

  it("throws on a non-ok response", async () => {
    mockFetchResponse({}, false, 500);
    await expect(translateWithLocal("Hello", "en", "tr")).rejects.toThrow(
      "Request failed with status 500"
    );
  });

  it("throws when translatedText is missing", async () => {
    mockFetchResponse({});
    await expect(translateWithLocal("Hello", "en", "tr")).rejects.toThrow(
      "no translatedText field"
    );
  });
});

describe("translateWithDeepL", () => {
  it("requires an API key", async () => {
    await expect(
      translateWithDeepL("Hello", "en", "tr", { apiKey: "" })
    ).rejects.toThrow();
  });

  it("uppercases languages and omits auto source", async () => {
    const fetchMock = mockFetchResponse({
      translations: [{ text: "Merhaba" }],
    });

    const result = await translateWithDeepL("Hello", "auto", "tr", {
      apiKey: "test-key",
      endpoint: "http://deepl.test/v2/translate",
    });

    expect(result.translatedText).toBe("Merhaba");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("DeepL-Auth-Key test-key");
    expect(JSON.parse(init.body)).toEqual({
      text: ["Hello"],
      target_lang: "TR",
    });
  });

  it("throws when translations are missing", async () => {
    mockFetchResponse({ translations: [] });
    await expect(
      translateWithDeepL("Hello", "en", "tr", {
        apiKey: "test-key",
      })
    ).rejects.toThrow("DeepL returned no translation text");
  });
});

describe("translateText", () => {
  it("uses the local provider by default", async () => {
    mockFetchResponse({ translatedText: "Merhaba" });
    const result = await translateText("Hello", "en", "tr", {
      provider: "local",
    });
    expect(result.translatedText).toBe("Merhaba");
  });

  it("uses the DeepL provider when selected", async () => {
    mockFetchResponse({ translations: [{ text: "Merhaba" }] });
    const result = await translateText("Hello", "en", "tr", {
      provider: "deepl",
      apiKey: "test-key",
    });
    expect(result.translatedText).toBe("Merhaba");
  });
});
