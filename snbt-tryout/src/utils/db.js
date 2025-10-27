import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

let dbInstance;

export function initDb(dbPath) {
	const dir = path.dirname(dbPath);
	if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
	dbInstance = new Database(dbPath);
	dbInstance.pragma("journal_mode = WAL");
	dbInstance.pragma("foreign_keys = ON");
	dbInstance.exec(`
		CREATE TABLE IF NOT EXISTS admin_users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			email TEXT UNIQUE NOT NULL,
			password_hash TEXT NOT NULL,
			created_at TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS exams (
			id TEXT PRIMARY KEY,
			title TEXT NOT NULL,
			token TEXT UNIQUE NOT NULL,
			status TEXT NOT NULL DEFAULT 'draft',
			start_time TEXT,
			duration_minutes INTEGER NOT NULL,
			scaled_score_min INTEGER DEFAULT 100,
			scaled_score_max INTEGER DEFAULT 900,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS items (
			id TEXT PRIMARY KEY,
			exam_id TEXT NOT NULL,
			subtest TEXT NOT NULL,
			content TEXT NOT NULL,
			options TEXT NOT NULL,
			answer_key TEXT NOT NULL,
			irt_a REAL DEFAULT 1.0,
			irt_b REAL DEFAULT 0.0,
			irt_c REAL DEFAULT 0.25,
			FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
		);
		CREATE TABLE IF NOT EXISTS participants (
			id TEXT PRIMARY KEY,
			exam_id TEXT NOT NULL,
			name TEXT NOT NULL,
			joined_at TEXT NOT NULL,
			status TEXT NOT NULL DEFAULT 'waiting',
			finished_at TEXT,
			FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
		);
		CREATE TABLE IF NOT EXISTS responses (
			id TEXT PRIMARY KEY,
			participant_id TEXT NOT NULL,
			item_id TEXT NOT NULL,
			answer TEXT,
			is_correct INTEGER,
			submitted_at TEXT,
			FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
			FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
			UNIQUE(participant_id, item_id)
		);
		CREATE TABLE IF NOT EXISTS scores (
			id TEXT PRIMARY KEY,
			participant_id TEXT NOT NULL,
			theta REAL,
			raw_score REAL,
			scaled_score INTEGER,
			computed_at TEXT NOT NULL,
			FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
			UNIQUE(participant_id)
		);
	`);
	return dbInstance;
}

export function db() {
	if (!dbInstance) {
		throw new Error("DB not initialized");
	}
	return dbInstance;
}