import { createAuthApp } from '../server/auth-app.mjs';
import { blobStore } from '../server/blob-store.mjs';

const app = createAuthApp(blobStore, { hosted: true });

export default function handleAccount(req, res) {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ message: '账户服务尚未连接存储，请稍后重试。' });
  }
  return app(req, res);
}
