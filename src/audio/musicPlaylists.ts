/**
 * Que pistas suenan y en que orden: para no oir siempre la misma, el menu y la partida tienen cada uno
 * su lista y, al acabar una pista, empieza la siguiente (al final, vuelta a empezar). Puro: quien suena es music.ts.
 */
import type { Rng } from '../core/model/random';
import { shuffleInPlace } from '../core/util/random';
import { MUSIC_TRACKS } from './musicList';

/** Las del menu: la de 2013 y las nuevas (catalogo de tools/audio). */
const MENU_TRACKS = ['menu', 'menu_camp', 'menu_parade'] as const;
/** Las de la partida: la de 2013 y una por tema (id de themes.json). */
const THEME_TRACKS = {
  Plains: 'game_plains',
  Desert: 'game_desert',
  Forest: 'game_forest',
  Swamp: 'game_swamp',
  Snowy: 'game_snowy',
} as const;
const GAME_TRACKS = ['game', ...Object.values(THEME_TRACKS)] as const;

export type MusicTrack = (typeof MENU_TRACKS)[number] | (typeof GAME_TRACKS)[number];

/** Las pistas en el orden en que suenan; nunca vacia (las de 2013 estan siempre). */
export type Playlist = readonly MusicTrack[];

/** Lo que hay en public/assets/music (lo apunta `npm run sonidos -- elegir`): las que aun no se han hecho no se piden. */
const isPresent = (track: MusicTrack, present: readonly string[]): boolean => present.includes(track);

function shuffled(tracks: readonly MusicTrack[], random: Rng): MusicTrack[] {
  const list = [...tracks];
  shuffleInPlace(list, random);
  return list;
}

/** El menu: todas las suyas, barajadas (cada vez que se abre el juego empieza una distinta). */
export function menuPlaylist(random: Rng, present: readonly string[] = MUSIC_TRACKS): Playlist {
  return shuffled(
    MENU_TRACKS.filter((track) => isPresent(track, present)),
    random,
  );
}

/**
 * La partida: primero la de su tema, que es la que le da caracter; luego las demas de partida barajadas,
 * la de 2013 incluida. Sin la del tema (aun no se ha hecho), todas barajadas.
 */
export function gamePlaylist(themeId: string, random: Rng, present: readonly string[] = MUSIC_TRACKS): Playlist {
  const themeTrack: MusicTrack | undefined = THEME_TRACKS[themeId as keyof typeof THEME_TRACKS];
  const available = GAME_TRACKS.filter((track) => isPresent(track, present));
  const own = available.filter((track) => track === themeTrack);
  const others = available.filter((track) => track !== themeTrack);
  return [...own, ...shuffled(others, random)];
}

/** La que suena despues de `track` (tras la ultima, la primera). */
export function nextTrack(playlist: Playlist, track: MusicTrack): MusicTrack {
  const index = playlist.indexOf(track);
  return playlist[(index + 1) % playlist.length] ?? track;
}

/** Las mismas pistas, sin mirar el orden: para no cortar la musica si se pide la lista que ya suena. */
export const sameTracks = (a: Playlist, b: Playlist): boolean => a.length === b.length && a.every((track) => b.includes(track));
