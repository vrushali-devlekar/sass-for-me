import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

function ntfyProxyPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (path: string, handler: (req: any, res: any) => void) => void;
  }) => {
    middlewares.use('/api/notify/ntfy', (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }

      let raw = '';
      req.on('data', (chunk: Buffer) => {
        raw += chunk.toString();
      });
      req.on('end', async () => {
        try {
          const parsed = JSON.parse(raw || '{}');
          const serverUrl = String(parsed.serverUrl || 'https://ntfy.sh').replace(/\/+$/, '');
          const topic = String(parsed.topic || '').trim();
          const title = String(parsed.title || 'Vrushali OS');
          const body = String(parsed.body || '');
          const priority = String(parsed.priority || 'default');
          const tags = String(parsed.tags || 'bell');

          if (!topic) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Missing topic' }));
            return;
          }

          const upstream = await fetch(`${serverUrl}/${encodeURIComponent(topic)}`, {
            method: 'POST',
            headers: {
              Title: title,
              Priority: priority,
              Tags: tags,
            },
            body,
          });

          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            upstream.ok
              ? JSON.stringify({ ok: true, status: upstream.status })
              : JSON.stringify({ error: text || upstream.statusText })
          );
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Failed to reach ntfy server',
            })
          );
        }
      });
    });
  };

  return {
    name: 'ntfy-proxy',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), ntfyProxyPlugin()],
});
