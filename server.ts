import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import bootstrap from './src/main.server';

// The Express app is exported so that it can be used by serverless Functions.
export function app(): express.Express {
  const server = express();
  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const commonEngine = new CommonEngine();

  server.set('view engine', 'html');
  server.set('views', browserDistFolder);

  server.post('/api/prayer-requests', express.json({ limit: '16kb' }), async (req, res) => {
    const body: unknown = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request.' });
      return;
    }

    const fields = body as Record<string, unknown>;
    const { name, gender, phone, category, request } = fields;
    if (
      typeof name !== 'string' || !name.trim() || name.length > 100 ||
      typeof gender !== 'string' ||
      typeof phone !== 'string' || !/^[+0-9() .-]{7,20}$/.test(phone) || (phone.match(/\d/g) || []).length < 7 ||
      typeof category !== 'string' ||
      typeof request !== 'string' || !request.trim() || request.length > 5000
    ) {
      res.status(400).json({ error: 'Please check the form and try again.' });
      return;
    }

    const scriptUrl = process.env['GOOGLE_SCRIPT_URL'];
    if (!scriptUrl || !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(scriptUrl)) {
      console.error('Google Sheets integration is not configured.');
      res.status(503).json({ error: 'Prayer requests are temporarily unavailable.' });
      return;
    }

    try {
      const googleResponse = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), gender, phone: phone.trim(), category, request: request.trim() }),
        signal: AbortSignal.timeout(15000)
      });
      const result: unknown = await googleResponse.json();
      if (!googleResponse.ok || !result || typeof result !== 'object' || !('success' in result) || result.success !== true) {
        throw new Error('Google Sheets did not confirm the submission.');
      }
      res.status(201).json({ success: true });
    } catch (error) {
      console.error('Prayer request submission could not be confirmed:', error instanceof Error ? error.message : 'Unknown error');
      res.status(502).json({ error: 'Could not confirm submission.' });
    }
  });

  // Serve static files from /browser
  server.get('**', express.static(browserDistFolder, {
    maxAge: '1y',
    index: 'index.html',
  }));

  // All regular routes use the Angular engine
  server.get('**', (req, res, next) => {
    const { protocol, originalUrl, baseUrl, headers } = req;

    commonEngine
      .render({
        bootstrap,
        documentFilePath: indexHtml,
        url: `${protocol}://${headers.host}${originalUrl}`,
        publicPath: browserDistFolder,
        providers: [{ provide: APP_BASE_HREF, useValue: baseUrl }],
      })
      .then((html) => res.send(html))
      .catch((err) => next(err));
  });

  return server;
}

function run(): void {
  const port = process.env['PORT'] || 4000;

  // Start up the Node server
  const server = app();
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

run();
