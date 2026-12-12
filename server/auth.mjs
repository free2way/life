import { resolve } from 'node:path';
import { createAuthApp } from './auth-app.mjs';
import { createSqliteStore } from './sqlite-store.mjs';

export function createAuth({ filename = process.env.AUTH_DB || resolve('.data/accounts.sqlite'), publicOrigin } = {}) {
  const store = createSqliteStore(filename);
  return { app: createAuthApp(store, { publicOrigin }), close: store.close };
}
