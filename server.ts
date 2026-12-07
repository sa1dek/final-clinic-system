import express, { Request, Response } from 'express';
import http from 'http';
import https from 'https';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

app.use(express.json({ limit: '15mb' }));

// FastAPI owns the API and uploaded files. Keep browser requests same-origin.
const proxyToBackend = (req: Request, res: Response) => {
  const backendUrl = new URL(process.env.BACKEND_URL || 'http://127.0.0.1:8000');
  const body = req.body === undefined ? undefined : JSON.stringify(req.body);
  const headers = { ...req.headers, host: backendUrl.host };
  delete headers['content-length'];
  if (body !== undefined) {
    headers['content-length'] = Buffer.byteLength(body).toString();
    headers['content-type'] = 'application/json';
  }
  const requestModule = backendUrl.protocol === 'https:' ? https : http;
  const proxyRequest = requestModule.request({
    hostname: backendUrl.hostname,
    port: backendUrl.port || (backendUrl.protocol === 'https:' ? 443 : 80),
    path: req.originalUrl,
    method: req.method,
    headers,
  }, (proxyResponse) => {
    res.status(proxyResponse.statusCode || 502);
    for (const [name, value] of Object.entries(proxyResponse.headers)) {
      if (value !== undefined) res.setHeader(name, value);
    }
    proxyResponse.pipe(res);
  });
  proxyRequest.on('error', (error) => {
    console.error('FastAPI proxy error:', error.message);
    if (!res.headersSent) res.status(502).json({ detail: 'API backend is unavailable' });
    else res.end();
  });
  if (body !== undefined) proxyRequest.end(body);
  else req.pipe(proxyRequest);
};
app.use('/api/v1', proxyToBackend);
app.use('/uploads', proxyToBackend);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`OrthoSaaS Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
