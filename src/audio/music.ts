/**
 * La musica: una sola pista sonando a la vez (como el Clip unico del original). Cada sitio (el menu, una
 * partida de un tema) tiene su lista (musicPlaylists.ts) y al acabar una pista empieza la siguiente, para
 * no oir siempre la misma; con una sola, en bucle. Con <audio> del navegador (sin motor de juego). Los
 * navegadores no dejan sonar nada hasta la primera tecla o clic: si aun no se puede, empieza con ella.
 */
import { asset, assetsAvailable } from '../assets';
import { settings } from '../settings';
import { masterGain } from './audioContext';
import { MUSIC_TRACKS } from './musicList';
import { nextTrack, playlistFor, samePlace, type MusicTrack, type Place, type Playlist } from './musicPlaylists';
import { gainOf, isAudible } from './volumes';

export type { Place } from './musicPlaylists';

/** La musica con Opciones al maximo: por debajo de los efectos. */
const MUSIC_VOLUME = 0.6;
/** Formatos, del preferido al de reserva (el navegador usa el primero que sepa tocar). */
const FORMATS = [
  { extension: 'ogg', type: 'audio/ogg' },
  { extension: 'mp3', type: 'audio/mpeg' },
] as const;

let current: { track: MusicTrack; audio: HTMLAudioElement } | null = null;
/** La musica del sitio en el que se esta, suene o no: al volver a subir la musica, esa. */
let wanted: { place: Place; playlist: Playlist } | null = null;
let waitingForGesture: (() => void) | null = null;

/** Lo que suena la musica ahora: Opciones (general y musica) y si la pestaña esta escondida. */
const musicVolume = (): number => MUSIC_VOLUME * masterGain() * gainOf(settings.volumes.music);

const isPlaying = (): boolean => current !== null && !current.audio.paused;

/**
 * Pone la musica de `place` desde el principio de su lista (en un orden nuevo); si ya suena la de ese
 * sitio (otra vez al menu), sigue la que va. Con la musica o el general callados en Opciones no suena
 * (ni se baja), pero se recuerda para cuando se suban.
 */
export function playMusic(place: Place): void {
  if (wanted && samePlace(wanted.place, place) && isPlaying()) return applyMusicVolume();
  wanted = { place, playlist: playlistFor(place, MUSIC_TRACKS, Math.random) };
  playFromStart(wanted.playlist);
}

const playFromStart = (playlist: Playlist): void => playTrack(playlist, playlist[0]);

/**
 * Hace sonar `track` de la lista y, al acabar, la siguiente. La que no se puede tocar (en la version de
 * un fichero solo va lo incrustado, y en la web puede fallar la descarga) se salta; si no suena ninguna, nada.
 */
function playTrack(playlist: Playlist, track: MusicTrack | undefined, tracksLeftToTry = playlist.length): void {
  stopMusic();
  if (!track || tracksLeftToTry <= 0 || !isAudible(settings.volumes, 'music')) return;
  const playNext = () => playTrack(playlist, nextTrack(playlist, track));
  const skip = () => playTrack(playlist, nextTrack(playlist, track), tracksLeftToTry - 1);
  const audio = audioFor(track, playlist.length === 1);
  if (!audio) return skip();
  current = { track, audio };
  const whileCurrent = (react: () => void) => () => current?.audio === audio && react();
  audio.addEventListener('error', whileCurrent(skip), { once: true });
  audio.addEventListener('ended', whileCurrent(playNext), { once: true });
  void audio.play().catch(() => startOnFirstGesture(audio));
}

/**
 * La musica, a los volumenes de ahora: callada en Opciones, para; si vuelve a oirse, empieza la lista
 * que tocaba. Tambien pone `muted`: en el iPhone el volumen de un <audio> no se puede cambiar, pero callarlo si.
 */
export function applyMusicVolume(): void {
  if (!isAudible(settings.volumes, 'music')) return stopMusic();
  if (!current) {
    if (wanted) playFromStart(wanted.playlist);
    return;
  }
  setVolume(current.audio);
}

function setVolume(audio: HTMLAudioElement): void {
  audio.volume = musicVolume();
  audio.muted = audio.volume === 0;
}

function stopMusic(): void {
  cancelGestureWait();
  current?.audio.pause();
  current = null;
}

/** El <audio> de una pista en el primer formato que sepa tocar el navegador (null si ninguno). */
function audioFor(track: MusicTrack, loop: boolean): HTMLAudioElement | null {
  const path = playablePathOf(track);
  if (!path) return null;
  const audio = new Audio(asset(path));
  audio.loop = loop;
  setVolume(audio);
  return audio;
}

/** El fichero de `track` que hay y sabe tocar el navegador, en el orden de FORMATS. */
function playablePathOf(track: MusicTrack): string | undefined {
  const probe = document.createElement('audio');
  const playable = FORMATS.filter((format) => probe.canPlayType(format.type));
  const paths = assetsAvailable(playable.map((format) => `assets/music/${track}.${format.extension}`));
  return paths[0];
}

function startOnFirstGesture(audio: HTMLAudioElement): void {
  cancelGestureWait();
  const start = () => {
    cancelGestureWait();
    if (current?.audio === audio) void audio.play().catch(() => undefined);
  };
  waitingForGesture = start;
  window.addEventListener('pointerdown', start);
  window.addEventListener('keydown', start);
}

function cancelGestureWait(): void {
  if (!waitingForGesture) return;
  window.removeEventListener('pointerdown', waitingForGesture);
  window.removeEventListener('keydown', waitingForGesture);
  waitingForGesture = null;
}
