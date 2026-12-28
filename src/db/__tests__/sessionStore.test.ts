import {
  closeDatabase,
  deleteSession,
  getSessions,
  initDatabase,
  saveSession,
} from "../sessionStore";

const mockRunSync = jest.fn();
const mockGetAllSync = jest.fn();
const mockGetFirstSync = jest.fn();
const mockExecSync = jest.fn();
const mockWithTransactionSync = jest.fn((fn: () => void) => fn());
const mockCloseSync = jest.fn();

jest.mock("expo-sqlite", () => ({
  openDatabaseSync: jest.fn(() => ({
    runSync: mockRunSync,
    getAllSync: mockGetAllSync,
    getFirstSync: mockGetFirstSync,
    execSync: mockExecSync,
    withTransactionSync: mockWithTransactionSync,
    closeSync: mockCloseSync,
  })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  closeDatabase();
  mockGetFirstSync.mockReturnValue({ user_version: 2 });
});

describe("sessionStore", () => {
  it("rejects negative duration", () => {
    expect(() => saveSession(-1, null, null)).toThrow(
      "durationSec must be a non-negative number"
    );
  });

  it("writes the recording uri and returns the new id", () => {
    mockRunSync.mockReturnValue({ lastInsertRowId: 7 });
    const id = saveSession(30, "hello", "good", "file:///rec.m4a");

    expect(id).toBe(7);
    expect(mockRunSync.mock.calls[0][1][3]).toBe("good");
    expect(mockRunSync.mock.calls[0][1][4]).toBe("file:///rec.m4a");
  });

  it("maps database rows to session objects", () => {
    mockGetAllSync.mockReturnValue([
      {
        id: 1,
        created_at: 1000,
        duration_sec: 30,
        transcript: "hello",
        feedback: null,
        recording_uri: null,
      },
    ]);

    expect(getSessions()).toEqual([
      {
        id: 1,
        createdAt: 1000,
        durationSec: 30,
        transcript: "hello",
        feedback: null,
        recordingUri: null,
      },
    ]);
  });

  it("deletes a session by id", () => {
    deleteSession(3);
    expect(mockRunSync).toHaveBeenCalledWith(
      "DELETE FROM practice_sessions WHERE id = ?",
      [3]
    );
  });

  it("runs migration once when version is old", () => {
    mockGetFirstSync.mockReturnValue({ user_version: 0 });
    initDatabase();
    initDatabase();
    expect(mockExecSync).toHaveBeenCalledWith(
      expect.stringContaining("PRAGMA user_version = 2")
    );
    expect(mockWithTransactionSync).toHaveBeenCalledTimes(1);
  });
});
