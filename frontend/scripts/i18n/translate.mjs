// Local translation tool: serves a page to translate missing keys and review changed ones, then opens it.
//   node scripts/i18n/translate.mjs   (PORT=3100 by default)
import { exec } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { load, save } from './lib.mjs';

const PORT = Number(process.env.PORT) || 3100;
const URL_ = `http://localhost:${PORT}`;
const PAGE = new URL('./index.html', import.meta.url);

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8` });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    chunks.push(chunk);
    if ((size += chunk.length) > 1_000_000) throw new Error('Body too large');
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')); // concat first: a UTF-8 character can span two chunks
}

createServer(async (req, res) => {
  // The tool writes files: only answer requests for localhost (DNS rebinding) and only same-origin POSTs (CSRF).
  if (req.headers.host !== `localhost:${PORT}` && req.headers.host !== `127.0.0.1:${PORT}`) return send(res, 403, { error: 'Forbidden' });
  if (req.method === 'POST' && req.headers.origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'Forbidden' });

  try {
    if (req.method === 'GET' && req.url === '/') return send(res, 200, readFileSync(PAGE, 'utf8'), 'text/html');
    if (req.method === 'GET' && req.url === '/api/data') return send(res, 200, load());
    if (req.method === 'POST' && req.url === '/api/save') {
      const { language, key, value } = await readBody(req);
      save(language, key, value);
      console.log(`${language}: ${value === undefined ? 'confirmed' : 'saved'} ${key}`);
      return send(res, 200, load());
    }
    send(res, 404, { error: 'Not found' });
  } catch (error) {
    send(res, 400, { error: error.message });
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Translation tool running on ${URL_} (Ctrl+C to stop)`);
  const opener = process.platform === 'win32' ? 'start ""' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  exec(`${opener} ${URL_}`, () => {}); // if no browser opens, the URL above is enough
});
