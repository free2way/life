import express from 'express';
import { fileURLToPath } from 'node:url';
import { createAuth } from './auth.mjs';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const { app } = createAuth();
app.use(express.static(root));
app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root }));
app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1');
