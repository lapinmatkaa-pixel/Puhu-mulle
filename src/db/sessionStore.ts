import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("openfluently.db");

export function initDatabase(): void {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS practice_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at INTEGER NOT NULL,
      duration_sec INTEGER NOT NULL,
      transcript TEXT,
      feedback TEXT
    );
  `);
}

export function saveSession(
  durationSec: number,
  transcript: string,
  feedback: string
): void {
  db.runSync(
    "INSERT INTO practice_sessions (created_at, duration_sec, transcript, feedback) VALUES (?, ?, ?, ?)",
    [Date.now(), durationSec, transcript, feedback]
  );
}
