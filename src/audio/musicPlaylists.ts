/**
 * Que pistas suenan y en que orden: para no oir siempre la misma, cada sitio tiene su lista y, al acabar
 * una pista, empieza la siguiente (al final, vuelta a empezar). Puro: quien suena es music.ts.
 *
 * En que lista va cada pista lo dice su nombre, no el codigo: una pista nueva solo tiene que estar en
 * public/assets/music (la apunta `npm run sonidos -- elegir` en musicList.ts) para sonar en su sitio.
 */
import type { Rng } from '../core/model/random';
import { shuffleInPlace } from '../core/util/random';
import type { MUSIC_TRACKS } from './musicList';

/** Una pista que hay (su fichero es public/assets/music/<id>.ogg|mp3). */
export type MusicTrack = (typeof MUSIC_TRACKS)[number];

/** Las pistas en el orden en que suenan. */
export type Playlist<Track extends string = MusicTrack> = readonly Track[];

/** Donde se esta (y que musica toca): en el menu o en una partida del tema `theme` (id de themes.json). */
export type Place = { kind: 'menu' } | { kind: 'match'; theme: string };

/** Las de cada sitio empiezan asi: `menu` y `menu_camp` son del menu; `game` y `game_desert`, de la partida. */
const PLACE_PREFIXES: Record<Place['kind'], string> = { menu: 'menu', match: 'game' };

const belongsTo = (track: string, place: Place): boolean => track.startsWith(PLACE_PREFIXES[place.kind]);

/** La que le da caracter al sitio y suena primero: en la partida, la de su tema (`game_desert`); en el menu, ninguna. */
const leadTrackOf = (place: Place): string | null =>
  place.kind === 'match' ? `${PLACE_PREFIXES.match}_${place.theme.toLowerCase()}` : null;

function shuffled<Track extends string>(tracks: readonly Track[], random: Rng): Track[] {
  const list = [...tracks];
  shuffleInPlace(list, random);
  return list;
}

/**
 * La lista de `place` con las pistas que hay (`tracks`): primero la suya, si esta, y luego las demas del
 * sitio barajadas (cada vez en otro orden). Las de 2013 (`menu`, `game`) entran por la misma regla, asi
 * que mientras esten nunca queda vacia.
 */
export function playlistFor<Track extends string>(place: Place, tracks: readonly Track[], random: Rng): Playlist<Track> {
  const lead = leadTrackOf(place);
  const own = tracks.filter((track) => belongsTo(track, place));
  const first = own.filter((track) => track === lead);
  const rest = own.filter((track) => track !== lead);
  return [...first, ...shuffled(rest, random)];
}

/** La que suena despues de `track` (tras la ultima, la primera). */
export function nextTrack<Track extends string>(playlist: Playlist<Track>, track: Track): Track {
  const index = playlist.indexOf(track);
  return playlist[(index + 1) % playlist.length] ?? track;
}

/** El mismo sitio pide la misma lista: volver al menu desde el menu no corta la que va. */
export const samePlace = (a: Place, b: Place): boolean => a.kind === b.kind && leadTrackOf(a) === leadTrackOf(b);
