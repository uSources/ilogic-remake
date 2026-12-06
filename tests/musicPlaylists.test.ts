import { describe, expect, it } from 'vitest';
import { nextTrack, playlistFor, samePlace, type Place } from '../src/audio/musicPlaylists';
import { MUSIC_TRACKS } from '../src/audio/musicList';
import { musicTracks } from '../tools/audio/musicList.mjs';

const ALL_TRACKS = ['menu', 'menu_camp', 'menu_parade', 'game', 'game_plains', 'game_desert', 'game_forest', 'game_swamp', 'game_snowy'];
const MENU: Place = { kind: 'menu' };
const matchIn = (theme: string): Place => ({ kind: 'match', theme });
/** Siempre el mismo orden al barajar, para poder comparar listas. */
const fixedRandom = () => 0;
const sorted = (playlist: readonly string[]) => [...playlist].sort();

describe('musica: que suena y en que orden', () => {
  it('la lista del juego es la de public/assets/music (la escribe `npm run sonidos -- elegir`)', () => {
    expect([...MUSIC_TRACKS]).toEqual(musicTracks());
  });

  it('el menu rota entre todas las suyas y ninguna de partida', () => {
    expect(sorted(playlistFor(MENU, ALL_TRACKS, Math.random))).toEqual(['menu', 'menu_camp', 'menu_parade']);
  });

  it('la partida empieza por la de su tema y luego van las demas de partida, la de 2013 incluida', () => {
    const playlist = playlistFor(matchIn('Desert'), ALL_TRACKS, Math.random);
    expect(playlist[0]).toBe('game_desert');
    expect(sorted(playlist)).toEqual(['game', 'game_desert', 'game_forest', 'game_plains', 'game_snowy', 'game_swamp']);
  });

  it('una pista nueva entra sola en su sitio por el nombre, sin tocar codigo', () => {
    const tracks = [...ALL_TRACKS, 'menu_harbor', 'game_volcano', 'victory'];
    expect(playlistFor(MENU, tracks, fixedRandom)).toContain('menu_harbor');
    expect(playlistFor(matchIn('Volcano'), tracks, fixedRandom)[0]).toBe('game_volcano');
    expect(playlistFor(matchIn('Plains'), tracks, fixedRandom)).toContain('game_volcano');
    expect([...playlistFor(MENU, tracks, fixedRandom), ...playlistFor(matchIn('Plains'), tracks, fixedRandom)]).not.toContain('victory');
  });

  it('no pide las que aun no se han hecho: sin las nuevas, suenan las de 2013', () => {
    expect(playlistFor(MENU, ['game', 'menu'], fixedRandom)).toEqual(['menu']);
    expect(playlistFor(matchIn('Snowy'), ['game', 'menu'], fixedRandom)).toEqual(['game']);
    expect(playlistFor(matchIn('TemaQueNoExiste'), ['game', 'game_plains'], fixedRandom)).toHaveLength(2);
  });

  it('al acabar una pista va la siguiente, y tras la ultima vuelve la primera', () => {
    const playlist = ['game_plains', 'game', 'game_swamp'];
    expect(nextTrack(playlist, 'game_plains')).toBe('game');
    expect(nextTrack(playlist, 'game_swamp')).toBe('game_plains');
    expect(nextTrack(['menu'], 'menu')).toBe('menu');
  });

  it('cada partida baraja las demas de otra manera', () => {
    const orders = new Set(Array.from({ length: 20 }, () => playlistFor(matchIn('Plains'), ALL_TRACKS, Math.random).join()));
    expect(orders.size).toBeGreaterThan(1);
  });

  it('pedir la musica del mismo sitio no la corta; la de otro tema, si', () => {
    expect(samePlace(MENU, { kind: 'menu' })).toBe(true);
    expect(samePlace(matchIn('Desert'), matchIn('Desert'))).toBe(true);
    expect(samePlace(matchIn('Desert'), matchIn('Snowy'))).toBe(false);
    expect(samePlace(MENU, matchIn('Desert'))).toBe(false);
  });
});
