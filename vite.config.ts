import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createAuth } from './server/auth.mjs';

function mountAuth(server: ViteDevServer | PreviewServer) {
  const { app, close } = createAuth();
  server.middlewares.use('/api', (req, res, next) => {
    req.url = '/api' + req.url;
    app(req, res, next);
  });
  server.httpServer?.once('close', close);
}

export default defineConfig({
  plugins: [react(), { name: 'account-api', configureServer: mountAuth, configurePreviewServer: mountAuth }],
  server: {
    port: 5173,
    strictPort: false,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**', '**/server/**', '**/*.sqlite*'] },
  },
});
