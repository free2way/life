import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createSqliteStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      scope TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL
    );
  `);
  return {
    close: () => db.close(),
    findUser(username) {
      return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    },
    insertUser({ id, username, salt, hash }) {
      return db.prepare('INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?)').run(id, username, salt, hash).changes > 0;
    },
    findSession(token) {
      return db.prepare(`SELECT users.id, username, expires FROM sessions
        JOIN users ON users.id = user_id WHERE token = ? AND expires > ?`).get(token, Date.now());
    },
    insertSession(token, { id, expires }) {
      db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(token, id, expires);
    },
    deleteSession(token) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    },
    takeAttempt(scope, maximum) {
      const now = Date.now();
      db.prepare('DELETE FROM attempts WHERE expires <= ?').run(now);
      const { count } = db.prepare(`INSERT INTO attempts VALUES (?, 1, ?)
        ON CONFLICT(scope) DO UPDATE SET count = count + 1 RETURNING count`).get(scope, now + 15 * 60_000);
      return count <= maximum;
    },
    clearAttempts(scope) {
      db.prepare('DELETE FROM attempts WHERE scope = ?').run(scope);
    },
  };
}
