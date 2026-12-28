import {
  closeDatabase,
  deleteSession,
  getSessions,
  initDatabase,
  saveSession,
} from "../sessionStore";

jest.mock("react-native", () => ({ Platform: { OS: "web" } }));

const storage = new Map<string, string>();

beforeAll(() => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    },
  });
});

beforeEach(() => {
  storage.clear();
  closeDatabase();
});

describe("sessionStore on web", () => {
  it("saves, lists and deletes sessions with localStorage", () => {
    initDatabase();
    const id = saveSession(30, "hello", "good", "blob:recording");

    expect(id).toBe(1);
    expect(getSessions()).toEqual([
      expect.objectContaining({
        id: 1,
        durationSec: 30,
        transcript: "hello",
        feedback: "good",
        recordingUri: "blob:recording",
      }),
    ]);

    deleteSession(1);
    expect(getSessions()).toEqual([]);
  });

  it("sorts newest first and applies the limit", () => {
    jest.spyOn(Date, "now").mockReturnValueOnce(1000);
    saveSession(10, "old", null);
    jest.spyOn(Date, "now").mockReturnValueOnce(2000);
    saveSession(20, "new", null);

    expect(getSessions(1).map((session) => session.transcript)).toEqual(["new"]);
    expect(getSessions().map((session) => session.transcript)).toEqual([
      "new",
      "old",
    ]);
  });

  it("rejects negative duration", () => {
    expect(() => saveSession(-1, null, null)).toThrow(
      "durationSec must be a non-negative number"
    );
  });
});
