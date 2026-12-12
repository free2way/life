import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import express from 'express';

const derive = promisify(scrypt);
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const cookieName = 'xuanshu_session';
const hashToken = token => createHash('sha256').update(token).digest('hex');
const cookieToken = req => (req.headers.cookie || '').split(';').map(s => s.trim())
  .find(s => s.startsWith(cookieName + '='))?.slice(cookieName.length + 1) || '';

const demo = {
  name: '研习示例', formerName: '', gender: 'male', isAlive: true,
  birthCity: '杭州', longitude: 120.16, year: 1992, month: 4, day: 18,
  hour: 9, minute: 30, currentYear: 2026, useTrueSolarTime: true, migrations: [],
};

export function createAuth({ filename = process.env.AUTH_DB || resolve('.data/accounts.sqlite'),
  publicOrigin = process.env.PUBLIC_ORIGIN } = {}) {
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
  const app = express();
  app.disable('x-powered-by');
  const cookie = { httpOnly: true, sameSite: 'lax', path: '/', secure: publicOrigin?.startsWith('https://') || false };
  const error = (res, code, message) => res.status(code).json({ message });
  const clearSession = req => db.prepare('DELETE FROM sessions WHERE token = ?').run(hashToken(cookieToken(req)));
  const startSession = (req, res, user) => {
    const token = randomBytes(32).toString('hex');
    const expires = Date.now() + sessionLifetime;
    clearSession(req);
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hashToken(token), user.id, expires);
    res.cookie(cookieName, token, { ...cookie, maxAge: sessionLifetime });
    res.json({ user: { id: user.id, username: user.username }, expires, demo });
  };

  app.use('/api', (req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'POST') {
      const expected = publicOrigin || req.protocol + '://' + req.get('host');
      if (req.get('origin') !== expected || !req.is('application/json')) {
        return error(res, 403, '请从本站页面提交。');
      }
    }
    next();
  });
  app.use('/api', express.json({ limit: '4kb' }));
  app.get('/api/session', (req, res) => {
    const row = db.prepare(`SELECT users.id, username, expires FROM sessions
      JOIN users ON users.id = user_id WHERE token = ? AND expires > ?`).get(hashToken(cookieToken(req)), Date.now());
    if (!row) return error(res, 401, '请先登录。');
    res.json({ user: { id: row.id, username: row.username }, expires: row.expires, demo });
  });
  app.post('/api/logout', (req, res) => {
    clearSession(req);
    res.clearCookie(cookieName, cookie).status(204).end();
  });

  // Count attempts before hashing so concurrent requests share the same limit.
  const limit = (scope, maximum) => {
    const now = Date.now();
    db.prepare('DELETE FROM attempts WHERE expires <= ?').run(now);
    const { count } = db.prepare(`INSERT INTO attempts VALUES (?, 1, ?)
      ON CONFLICT(scope) DO UPDATE SET count = count + 1 RETURNING count`).get(scope, now + 15 * 60_000);
    return count <= maximum;
  };
  const dummySalt = randomBytes(16).toString('hex');
  app.post(['/api/register', '/api/login'], async (req, res) => {
    const registering = req.path === '/api/register';
    const username = typeof req.body?.username === 'string' ? req.body.username.trim().normalize('NFKC').toLowerCase() : '';
    const password = req.body?.password;
    if (!/^[\p{L}\p{N}_-]{2,32}$/u.test(username) || typeof password !== 'string' ||
      !password.length || password.length > 128 || (registering && password.length < 10)) {
      return error(res, 400, registering ? '用户名须为 2–32 位文字、数字、下划线或连字符，密码须为 10–128 位。' : '请输入有效的用户名和密码。');
    }
    if (!limit(req.path + ':' + req.socket.remoteAddress, registering ? 20 : 80) ||
      (!registering && !limit('login:' + username, 12))) {
      return error(res, 429, '尝试次数较多，请在 15 分钟后重试。');
    }
    let user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    const salt = registering ? randomBytes(16).toString('hex') : user?.salt || dummySalt;
    const hash = await derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
    if (registering) {
      const id = randomUUID();
      const result = db.prepare('INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?)').run(id, username, salt, hash.toString('hex'));
      if (!result.changes) return error(res, 409, '该用户名已被使用。');
      user = { id, username };
    } else {
      if (!user || !timingSafeEqual(hash, Buffer.from(user.hash, 'hex'))) return error(res, 401, '用户名或密码有误。');
      db.prepare('DELETE FROM attempts WHERE scope = ?').run('login:' + username);
    }
    startSession(req, res, user);
  });
  app.use('/api', (_req, res) => error(res, 404, '接口不存在。'));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    error(res, err.status || 500, err.status === 413 ? '请求内容过长。' : '请求未完成，请重试。');
  });
  return { app, close: () => db.close() };
}
