// La lista de pistas de musica que lee el juego (src/audio/musicList.ts), sacada de lo que hay en
// public/assets/music: <id>.ogg y <id>.mp3. La reescribe `npm run sonidos -- elegir` al elegir una pista,
// para que el juego rote solo entre las que estan y nunca pida una que no hay.
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { format, resolveConfig } from 'prettier';

const ROOT = new URL('../../', import.meta.url).pathname;
export const MUSIC_FOLDER = join(ROOT, 'public/assets/music');
const MUSIC_LIST = join(ROOT, 'src/audio/musicList.ts');
const TRACK_FILE = /^([a-z0-9_]+)\.(ogg|mp3)$/;

/** Las pistas que hay en la carpeta (con su .ogg, su .mp3 o los dos), por orden alfabetico. */
export function musicTracks() {
  const ids = readdirSync(MUSIC_FOLDER)
    .map((file) => TRACK_FILE.exec(file)?.[1])
    .filter(Boolean);
  return [...new Set(ids)].sort((a, b) => a.localeCompare(b));
}

/** Con el formato de prettier (una linea mientras quepa), para que `npm run check` no se queje. */
export async function writeMusicList() {
  const text = [
    '// Generado por tools/audio/musicList.mjs desde public/assets/music. No editar a mano.',
    '/** Las pistas de musica que hay (public/assets/music/<id>.ogg|mp3). */',
    'export const MUSIC_TRACKS = [',
    ...musicTracks().map((id) => `  '${id}',`),
    '] as const;',
    '',
  ].join('\n');
  const options = { ...(await resolveConfig(MUSIC_LIST)), filepath: MUSIC_LIST };
  writeFileSync(MUSIC_LIST, await format(text, options));
}
