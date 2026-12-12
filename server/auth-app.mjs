import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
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

export function createAuthApp(store, { publicOrigin = process.env.PUBLIC_ORIGIN, hosted = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  const cookie = { httpOnly: true, sameSite: 'lax', path: '/', secure: hosted || publicOrigin?.startsWith('https://') || false };
  const error = (res, code, message) => res.status(code).json({ message });
  const clearSession = async req => {
    const token = cookieToken(req);
    if (token) await store.deleteSession(hashToken(token));
  };
  const startSession = async (req, res, user) => {
    const token = randomBytes(32).toString('hex');
    const expires = Date.now() + sessionLifetime;
    await clearSession(req);
    await store.insertSession(hashToken(token), { id: user.id, username: user.username, expires });
    res.cookie(cookieName, token, { ...cookie, maxAge: sessionLifetime });
    res.json({ user: { id: user.id, username: user.username }, expires, demo });
  };

  app.use('/api', (req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'POST') {
      const expected = publicOrigin || (hosted ? 'https' : req.protocol) + '://' + req.get('host');
      if (req.get('origin') !== expected || !req.is('application/json')) {
        return error(res, 403, '请从本站页面提交。');
      }
    }
    next();
  });
  app.use('/api', express.json({ limit: '4kb' }));
  app.get('/api/session', async (req, res) => {
    const token = cookieToken(req);
    const row = token ? await store.findSession(hashToken(token)) : null;
    if (!row || row.expires <= Date.now()) return error(res, 401, '请先登录。');
    res.json({ user: { id: row.id, username: row.username }, expires: row.expires, demo });
  });
  app.post('/api/logout', async (req, res) => {
    await clearSession(req);
    res.clearCookie(cookieName, cookie).status(204).end();
  });

  const dummySalt = randomBytes(16).toString('hex');
  app.post(['/api/register', '/api/login'], async (req, res) => {
    const registering = req.path === '/api/register';
    const username = typeof req.body?.username === 'string' ? req.body.username.trim().normalize('NFKC').toLowerCase() : '';
    const password = req.body?.password;
    if (!/^[\p{L}\p{N}_-]{2,32}$/u.test(username) || typeof password !== 'string' ||
      !password.length || password.length > 128 || (registering && password.length < 10)) {
      return error(res, 400, registering ? '用户名须为 2–32 位文字、数字、下划线或连字符，密码须为 10–128 位。' : '请输入有效的用户名和密码。');
    }
    const ip = hosted ? req.get('x-vercel-forwarded-for')?.split(',')[0] || req.socket.remoteAddress : req.socket.remoteAddress;
    if (!await store.takeAttempt(req.path + ':' + ip, registering ? 20 : 80) ||
      (!registering && !await store.takeAttempt('login:' + username, 12))) {
      return error(res, 429, '尝试次数较多，请在 15 分钟后重试。');
    }
    let user = await store.findUser(username);
    if (registering && user) return error(res, 409, '该用户名已被使用。');
    const salt = registering ? randomBytes(16).toString('hex') : user?.salt || dummySalt;
    const hash = await derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
    if (registering) {
      const id = randomUUID();
      const inserted = await store.insertUser({ id, username, salt, hash: hash.toString('hex') });
      if (!inserted) return error(res, 409, '该用户名已被使用。');
      user = { id, username };
    } else {
      if (!user || !timingSafeEqual(hash, Buffer.from(user.hash, 'hex'))) return error(res, 401, '用户名或密码有误。');
      await store.clearAttempts('login:' + username);
    }
    await startSession(req, res, user);
  });
  app.use('/api', (_req, res) => error(res, 404, '接口不存在。'));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    error(res, err.status || 500, err.status === 413 ? '请求内容过长。' : '请求未完成，请重试。');
  });
  return app;
}
