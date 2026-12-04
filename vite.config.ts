import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'http';
import { handleGroqProxy } from './server/groqProxy';

/** Serves /api/groq in `npm run dev` and `npm run preview` with the same handler Vercel runs. */
function groqDevProxy(env: Record<string, string>): Plugin {
  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const request = new Request(`http://localhost${req.url ?? ''}`, {
      method: req.method,
      headers: { 'content-type': 'application/json', 'x-forwarded-for': req.socket.remoteAddress ?? 'local' },
      body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
    });
    const response = await handleGroqProxy(request, { GROQ_API_KEY: env.GROQ_API_KEY });
    res.statusCode = response.status;
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.end(await response.text());
  };
  return {
    name: 'vitosynth-groq-proxy',
    configureServer(server) { server.middlewares.use('/api/groq', handle); },
    configurePreviewServer(server) { server.middlewares.use('/api/groq', handle); },
  };
}

export default defineConfig(({ mode }) => {
  // Load every variable (not just VITE_*) so the dev proxy can read GROQ_API_KEY.
  // Nothing here is exposed to the client bundle.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    server: { port: 3000, host: '0.0.0.0' },
    plugins: [react(), groqDevProxy(env)],
    resolve: { alias: { '@': path.resolve(__dirname, '.') } },
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-charts': ['recharts'],
            'vendor-motion': ['framer-motion'],
          },
        },
      },
    },
  };
});
