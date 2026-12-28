import { Platform } from "react-native";

export interface PracticeSession {
  id: number;
  createdAt: number;
  durationSec: number;
  transcript: string | null;
  feedback: string | null;
  recordingUri: string | null;
}

const SCHEMA_VERSION = 2;
const IS_WEB = Platform.OS === "web";
const WEB_STORAGE_KEY = "puhu-mulle.practice_sessions";

type SQLiteModule = typeof import("expo-sqlite");
type SQLiteDatabase = import("expo-sqlite").SQLiteDatabase;

let sqlite: SQLiteModule | null = null;
let db: SQLiteDatabase | null = null;
let initialized = false;

function getSqlite(): SQLiteModule {
  if (!sqlite) {
    // expo-sqlite (SDK 52) web'de çalışmaz. Bu yol yalnızca yerel platformlarda kullanılır.
    sqlite = require("expo-sqlite") as SQLiteModule;
  }
  return sqlite;
}

function getDb(): SQLiteDatabase {
  if (!db) {
    db = getSqlite().openDatabaseSync("puhumulle.db");
  }
  return db;
}

function migrate(database: SQLiteDatabase): void {
  const row = database.getFirstSync<{ user_version: number }>(
    "PRAGMA user_version"
  );
  const current = row?.user_version ?? 0;
  if (current >= SCHEMA_VERSION) return;

  database.withTransactionSync(() => {
    if (current < 1) {
      database.execSync(`
        CREATE TABLE IF NOT EXISTS practice_sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          created_at INTEGER NOT NULL,
          duration_sec INTEGER NOT NULL,
          transcript TEXT,
          feedback TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_practice_sessions_created_at
          ON practice_sessions (created_at DESC);
      `);
    }
    if (current < 2) {
      database.execSync(
        "ALTER TABLE practice_sessions ADD COLUMN recording_uri TEXT"
      );
    }
    database.execSync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}

export function initDatabase(): void {
  if (IS_WEB) return;
  if (initialized) return;
  migrate(getDb());
  initialized = true;
}

function ensureDatabase(): SQLiteDatabase {
  const database = getDb();
  if (!initialized) {
    migrate(database);
    initialized = true;
  }
  return database;
}

function readWebSessions(): PracticeSession[] {
  if (typeof globalThis.localStorage === "undefined") return [];
  const raw = globalThis.localStorage.getItem(WEB_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PracticeSession =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as PracticeSession).id === "number" &&
        typeof (item as PracticeSession).createdAt === "number" &&
        typeof (item as PracticeSession).durationSec === "number"
    );
  } catch {
    return [];
  }
}

function writeWebSessions(sessions: PracticeSession[]): void {
  globalThis.localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(sessions));
}

export function saveSession(
  durationSec: number,
  transcript: string | null,
  feedback: string | null,
  recordingUri: string | null = null
): number {
  if (!Number.isFinite(durationSec) || durationSec < 0) {
    throw new Error("durationSec must be a non-negative number");
  }

  if (IS_WEB) {
    try {
      const sessions = readWebSessions();
      const nextId =
        sessions.reduce((max, session) => Math.max(max, session.id), 0) + 1;
      sessions.push({
        id: nextId,
        createdAt: Date.now(),
        durationSec,
        transcript,
        feedback,
        recordingUri,
      });
      writeWebSessions(sessions);
      return nextId;
    } catch (error) {
      throw new Error(`Failed to save session: ${(error as Error).message}`);
    }
  }

  try {
    const database = ensureDatabase();
    const result = database.runSync(
      "INSERT INTO practice_sessions (created_at, duration_sec, transcript, feedback, recording_uri) VALUES (?, ?, ?, ?, ?)",
      [Date.now(), durationSec, transcript, feedback, recordingUri]
    );
    return result.lastInsertRowId;
  } catch (error) {
    throw new Error(`Failed to save session: ${(error as Error).message}`);
  }
}

export function getSessions(limit = 50): PracticeSession[] {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 50;

  if (IS_WEB) {
    try {
      return readWebSessions()
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, safeLimit);
    } catch (error) {
      throw new Error(`Failed to read sessions: ${(error as Error).message}`);
    }
  }

  try {
    const database = ensureDatabase();
    const rows = database.getAllSync<{
      id: number;
      created_at: number;
      duration_sec: number;
      transcript: string | null;
      feedback: string | null;
      recording_uri: string | null;
    }>(
      "SELECT id, created_at, duration_sec, transcript, feedback, recording_uri FROM practice_sessions ORDER BY created_at DESC LIMIT ?",
      [safeLimit]
    );

    return rows.map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      durationSec: row.duration_sec,
      transcript: row.transcript,
      feedback: row.feedback,
      recordingUri: row.recording_uri,
    }));
  } catch (error) {
    throw new Error(`Failed to read sessions: ${(error as Error).message}`);
  }
}

export function deleteSession(id: number): void {
  if (IS_WEB) {
    try {
      writeWebSessions(
        readWebSessions().filter((session) => session.id !== id)
      );
    } catch (error) {
      throw new Error(`Failed to delete session: ${(error as Error).message}`);
    }
    return;
  }

  try {
    const database = ensureDatabase();
    database.runSync("DELETE FROM practice_sessions WHERE id = ?", [id]);
  } catch (error) {
    throw new Error(`Failed to delete session: ${(error as Error).message}`);
  }
}

export function closeDatabase(): void {
  if (IS_WEB) return;
  if (db) {
    db.closeSync();
    db = null;
    initialized = false;
  }
}
