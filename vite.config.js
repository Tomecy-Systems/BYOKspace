import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { searchWeb } from './api/_searchHelper.js';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'api-chat-dev-middleware',
      configureServer(server) {
        server.middlewares.use('/api/search', async (req, res) => {
          try {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

            if (req.method === 'OPTIONS') {
              res.statusCode = 204;
              return res.end();
            }

            const reqUrl = new URL(req.url || '/', 'http://localhost');
            let query = reqUrl.searchParams.get('q') || '';
            let limit = parseInt(reqUrl.searchParams.get('limit') || '6', 10);

            if (req.method === 'POST' && !query) {
              const buffers = [];
              for await (const chunk of req) buffers.push(chunk);
              const raw = Buffer.concat(buffers).toString('utf8');
              const parsed = JSON.parse(raw || '{}');
              query = parsed.q || parsed.query || '';
              limit = parseInt(parsed.limit || '6', 10);
            }

            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-cache, no-store');

            if (!query || !query.trim()) {
              res.statusCode = 200;
              return res.end(JSON.stringify({ query: '', results: [] }));
            }

            const results = await searchWeb(query, limit);
            res.statusCode = 200;
            res.end(JSON.stringify({ query: query.trim(), results }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message || 'Search failed', results: [] }));
          }
        });

        server.middlewares.use('/api/chat', async (req, res) => {
          try {
            const rawEndpoint = req.headers['x-api-endpoint'] || 'https://api.kie.ai/openai/v1/chat/completions';
            const authHeader = req.headers['authorization'];
            const method = req.method;

            if (method === 'OPTIONS') {
              res.setHeader('Access-Control-Allow-Origin', '*');
              res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
              res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-endpoint');
              res.statusCode = 204;
              return res.end();
            }

            let body = null;
            if (method === 'POST') {
              const buffers = [];
              for await (const chunk of req) buffers.push(chunk);
              body = Buffer.concat(buffers);
            }

            const upstreamHeaders = {
              'Content-Type': req.headers['content-type'] || 'application/json'
            };
            if (authHeader) upstreamHeaders['Authorization'] = authHeader;
            if (req.headers['anthropic-version']) upstreamHeaders['anthropic-version'] = req.headers['anthropic-version'];
            if (req.headers['x-api-key']) upstreamHeaders['x-api-key'] = req.headers['x-api-key'];

            const upstreamRes = await fetch(rawEndpoint, {
              method,
              headers: upstreamHeaders,
              body
            });

            res.statusCode = upstreamRes.status;
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Cache-Control', 'no-cache, no-transform');
            upstreamRes.headers.forEach((val, key) => {
              const k = key.toLowerCase();
              if (k !== 'content-encoding' && k !== 'content-length') {
                res.setHeader(key, val);
              }
            });

            if (typeof res.flushHeaders === 'function') {
              res.flushHeaders();
            }

            if (upstreamRes.body) {
              const reader = upstreamRes.body.getReader();
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                res.write(Buffer.from(value));
                if (typeof res.flush === 'function') {
                  res.flush();
                }
              }
            }
            res.end();
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
        });
      }
    }
  ],
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
