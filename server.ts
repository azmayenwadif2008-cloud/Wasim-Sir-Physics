import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const distDir = path.resolve(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

app.disable('x-powered-by');

app.get('/healthz', (_req, res) => {
  res.status(200).json({ ok: true });
});

if (fs.existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      index: false,
      maxAge: '1h',
      setHeaders: (res, filePath) => {
        if (/(?:sw\.js|registerSW\.js|site\.webmanifest)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
        }
      },
    }),
  );
}

app.use((req, res) => {
  const host = (req.hostname || '').toLowerCase();
  if (host.endsWith('.run.app') || host.endsWith('.vercel.app') || host.endsWith('.web.app')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }
  if (fs.existsSync(indexPath)) {
    res.setHeader('Cache-Control', 'no-cache');
    if (req.path === '/') {
      res.setHeader('Link', '<https://wasimsirphysics.dpdns.org/>; rel="canonical"');
    }
    res.sendFile(indexPath);
    return;
  }
  res.status(503).send('Application build output not found. Run npm run build first.');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
