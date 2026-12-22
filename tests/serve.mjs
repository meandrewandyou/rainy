// Serves the sample pages. Reachable as localhost and 127.0.0.1, which count as two different sites.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

createServer(async (request, response) => {
  const name = basename(new URL(request.url, 'http://localhost').pathname);
  try {
    const body = await readFile(new URL(`./pages/${name}`, import.meta.url));
    response.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(4178);
