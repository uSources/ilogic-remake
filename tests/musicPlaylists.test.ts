import { describe, expect, it } from 'vitest';
import { gamePlaylist, menuPlaylist, nextTrack } from '../src/audio/musicPlaylists';
import { MUSIC_TRACKS } from '../src/audio/musicList';
import { musicTracks } from '../tools/audio/musicList.mjs';

const ALL_TRACKS = ['menu', 'menu_camp', 'menu_parade', 'game', 'game_plains', 'game_desert', 'game_forest', 'game_swamp', 'game_snowy'];
/** Siempre el mismo orden al barajar, para poder comparar listas. */
const fixedRandom = () => 0;

describe('musica: que suena y en que orden', () => {
  it('la lista del juego es la de public/assets/music (la escribe `npm run sonidos -- elegir`)', () => {
    expect([...MUSIC_TRACKS]).toEqual(musicTracks());
  });

  it('el menu rota entre todas las suyas y ninguna de partida', () => {
    const playlist = menuPlaylist(Math.random, ALL_TRACKS);
    expect([...playlist].sort()).toEqual(['menu', 'menu_camp', 'menu_parade']);
  });

  it('la partida empieza por la de su tema y luego van las demas de partida, la de 2013 incluida', () => {
    const playlist = gamePlaylist('Desert', Math.random, ALL_TRACKS);
    expect(playlist[0]).toBe('game_desert');
    expect([...playlist].sort()).toEqual(['game', 'game_desert', 'game_forest', 'game_plains', 'game_snowy', 'game_swamp']);
  });

  it('no pide las que aun no se han hecho: sin las nuevas, suenan las de 2013', () => {
    expect(menuPlaylist(fixedRandom, ['game', 'menu'])).toEqual(['menu']);
    expect(gamePlaylist('Snowy', fixedRandom, ['game', 'menu'])).toEqual(['game']);
    expect(gamePlaylist('TemaQueNoExiste', fixedRandom, ['game', 'game_plains'])).toHaveLength(2);
  });

  it('al acabar una pista va la siguiente, y tras la ultima vuelve la primera', () => {
    const playlist = ['game_plains', 'game', 'game_swamp'] as const;
    expect(nextTrack(playlist, 'game_plains')).toBe('game');
    expect(nextTrack(playlist, 'game_swamp')).toBe('game_plains');
    expect(nextTrack(['menu'], 'menu')).toBe('menu');
  });

  it('cada partida baraja las demas de otra manera', () => {
    const orders = new Set(Array.from({ length: 20 }, () => gamePlaylist('Plains', Math.random, ALL_TRACKS).join()));
    expect(orders.size).toBeGreaterThan(1);
  });
});
