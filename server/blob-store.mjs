import { createHash } from 'node:crypto';
import { del, get, put, BlobPreconditionFailedError } from '@vercel/blob';

const scope = process.env.VERCEL_ENV === 'production' ? 'production' : 'preview';
const pathFor = (group, key) => {
  const digest = createHash('sha256').update(key).digest('hex');
  return `${scope}/${group}/${digest}.json`;
};
const writeOptions = { access: 'private', addRandomSuffix: false, contentType: 'application/json' };

async function read(path) {
  const blob = await get(path, { access: 'private', useCache: false });
  if (!blob) return null;
  return { data: await new Response(blob.stream).json(), etag: blob.blob.etag };
}

export const blobStore = {
  async findUser(username) {
    return (await read(pathFor('users', username)))?.data;
  },
  async insertUser(user) {
    const path = pathFor('users', user.username);
    try {
      await put(path, JSON.stringify(user), { ...writeOptions, allowOverwrite: false });
      return true;
    } catch (error) {
      const existing = await read(path);
      if (existing) return existing.data.id === user.id;
      throw error;
    }
  },
  async findSession(token) {
    return (await read(pathFor('sessions', token)))?.data;
  },
  async insertSession(token, session) {
    await put(pathFor('sessions', token), JSON.stringify(session), { ...writeOptions, ttlDays: 8 });
  },
  async deleteSession(token) {
    await del(pathFor('sessions', token));
  },
  async takeAttempt(key, maximum) {
    const path = pathFor('attempts', key);
    for (let attempt = 0; attempt < 4; attempt++) {
      const previous = await read(path);
      const now = Date.now();
      const window = previous?.data.expires > now ? previous.data : { count: 0, expires: now + 15 * 60_000 };
      if (window.count >= maximum) return false;
      try {
        await put(path, JSON.stringify({ ...window, count: window.count + 1 }), {
          ...writeOptions, ttlDays: 1, ifMatch: previous?.etag,
        });
        return true;
      } catch (error) {
        if (!(error instanceof BlobPreconditionFailedError) && (previous || !await read(path))) throw error;
      }
    }
    return false;
  },
  async clearAttempts(key) {
    await del(pathFor('attempts', key));
  },
};
