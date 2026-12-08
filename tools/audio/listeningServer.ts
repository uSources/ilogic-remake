/**
 * Un servidor minimo para la pagina de candidatos (tools/audio/out/): abierta como fichero (doble clic,
 * o desde la app de Claude) el navegador no carga los audios de al lado y no suena nada. Contesta a los
 * rangos de bytes (`Range`), que Safari pide siempre para un <audio>. Y hace lo que piden los botones de
 * la pagina: `POST /accion/<nombre>` con un JSON llama a la accion de ese nombre (las da quien lo arranca,
 * cli.ts; el servidor no sabe de sonidos), de una en una.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.wav': 'audio/wav',
  '.json': 'application/json',
  '.flac': 'audio/flac',
};

/** La ruta del fichero que se pide, sin salirse de `root` (null si no hay o se sale). */
function fileFor(root: string, url: string): string | null {
  const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  const file = normalize(join(root, path.endsWith('/') ? `${path}index.html` : path));
  const isInside = file.startsWith(root.endsWith(sep) ? root : `${root}${sep}`);
  return isInside && existsSync(file) && statSync(file).isFile() ? file : null;
}

/** El trozo que pide `Range: bytes=a-b` (sin cabecera, el fichero entero). */
function byteRange(header: string | undefined, size: number): { start: number; end: number } | null {
  const match = header && /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match) return null;
  const [, from = '', to = ''] = match;
  if (from === '') return { start: Math.max(0, size - Number(to)), end: size - 1 };
  return { start: Number(from), end: to === '' ? size - 1 : Math.min(size - 1, Number(to)) };
}

function serveFile(request: IncomingMessage, response: ServerResponse, file: string): void {
  const size = statSync(file).size;
  const headers = {
    'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  const range = byteRange(request.headers.range, size);
  if (!range) {
    response.writeHead(200, { ...headers, 'Content-Length': size });
    createReadStream(file).pipe(response);
    return;
  }
  response.writeHead(206, {
    ...headers,
    'Content-Length': range.end - range.start + 1,
    'Content-Range': `bytes ${range.start}-${range.end}/${size}`,
  });
  createReadStream(file, range).pipe(response);
}

/** Lo que hace un boton de la pagina: recibe el JSON que manda y contesta con un texto para enseñarlo. */
export type ServerAction = (body: unknown) => Promise<string>;

const ACTION_PATH = /^\/accion\/([a-z]+)$/;
/** Las acciones van de una en una: dos a la vez pisarian los mismos ficheros. */
let actionsDone: Promise<unknown> = Promise.resolve();

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null') as unknown;
}

function runAction(request: IncomingMessage, response: ServerResponse, action: ServerAction): void {
  const run = actionsDone.then(async () => action(await readBody(request)));
  actionsDone = run.catch(() => undefined);
  run.then(
    (message) => response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(message),
    (error: unknown) =>
      response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end(error instanceof Error ? error.message : String(error)),
  );
}

/** Que el POST venga de la propia pagina: otra web abierta en el navegador no puede pulsar los botones. */
const isFromPage = (request: IncomingMessage): boolean => request.headers.origin === `http://${request.headers.host}`;

/** La accion que pide `request` (un POST de la pagina a /accion/<nombre> que este en `actions`), o null si no es una. */
function actionFor(request: IncomingMessage, actions: Readonly<Record<string, ServerAction>>): ServerAction | null {
  const name = request.method === 'POST' && isFromPage(request) ? ACTION_PATH.exec(request.url ?? '')?.[1] : undefined;
  return (name && actions[name]) || null;
}

/** Sirve `root` en `port` (solo en este equipo), con las `actions` de sus botones. */
export function serveFolder(root: string, port: number, actions: Readonly<Record<string, ServerAction>> = {}): Promise<Server> {
  const server = createServer((request, response) => {
    const action = actionFor(request, actions);
    if (action) return runAction(request, response, action);
    const file = fileFor(root, request.url ?? '/');
    if (!file) {
      response.writeHead(404).end('No esta');
      return;
    }
    serveFile(request, response, file);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}
