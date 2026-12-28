import * as SQLite from "expo-sqlite";

export interface PracticeSession {
  id: number;
  createdAt: number;
  durationSec: number;
  transcript: string | null;
  feedback: string | null;
  recordingUri: string | null;
}

const SCHEMA_VERSION = 2;

let db: SQLite.SQLiteDatabase | null = null;
let initialized = false;

function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync("openfluently.db");
  }
  return db;
}

function migrate(database: SQLite.SQLiteDatabase): void {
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
  if (initialized) return;
  migrate(getDb());
  initialized = true;
}

function ensureDatabase(): SQLite.SQLiteDatabase {
  const database = getDb();
  if (!initialized) {
    migrate(database);
    initialized = true;
  }
  return database;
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
  try {
    const database = ensureDatabase();
    database.runSync("DELETE FROM practice_sessions WHERE id = ?", [id]);
  } catch (error) {
    throw new Error(`Failed to delete session: ${(error as Error).message}`);
  }
}

export function closeDatabase(): void {
  if (db) {
    db.closeSync();
    db = null;
    initialized = false;
  }
}
