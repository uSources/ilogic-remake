/**
 * La musica: una sola pista sonando a la vez (como el Clip unico del original). El menu y la partida
 * tienen cada uno su lista (musicPlaylists.ts) y al acabar una pista empieza la siguiente, para no oir
 * siempre la misma; con una sola, en bucle. Con <audio> del navegador (sin motor de juego). Los
 * navegadores no dejan sonar nada hasta la primera tecla o clic: si aun no se puede, empieza con ella.
 */
import { asset, assetsAvailable } from '../assets';
import { settings } from '../settings';
import { masterGain } from './audioContext';
import { gamePlaylist, menuPlaylist, nextTrack, sameTracks, type MusicTrack, type Playlist } from './musicPlaylists';
import { gainOf, isAudible } from './volumes';

export type { MusicTrack, Playlist } from './musicPlaylists';

/** Las del menu, en un orden nuevo cada vez. */
export const menuMusic = (): Playlist => menuPlaylist(Math.random);
/** Las de una partida del tema `themeId` (id de themes.json): la suya primero. */
export const gameMusic = (themeId: string): Playlist => gamePlaylist(themeId, Math.random);

/** La musica con Opciones al maximo: por debajo de los efectos. */
const MUSIC_VOLUME = 0.6;
/** Formatos, del preferido al de reserva (el navegador usa el primero que sepa tocar). */
const FORMATS = [
  { extension: 'ogg', type: 'audio/ogg' },
  { extension: 'mp3', type: 'audio/mpeg' },
] as const;

let current: { track: MusicTrack; audio: HTMLAudioElement } | null = null;
/** La lista que toca (la del menu o la de la partida), suene o no: al volver a subir la musica, esa. */
let wantedPlaylist: Playlist | null = null;
let waitingForGesture: (() => void) | null = null;

/** Lo que suena la musica ahora: Opciones (general y musica) y si la pestaña esta escondida. */
const musicVolume = (): number => MUSIC_VOLUME * masterGain() * gainOf(settings.volumes.music);

/**
 * Pone la lista `playlist` desde su primera pista; si ya suena una con las mismas pistas (otra vez al
 * menu), sigue la que va. Con la musica o el general callados en Opciones no suena (ni se baja), pero
 * se recuerda para cuando se suban.
 */
export function playMusic(playlist: Playlist): void {
  const isSameMusic = wantedPlaylist && sameTracks(wantedPlaylist, playlist) && current && !current.audio.paused;
  if (isSameMusic) return applyMusicVolume();
  wantedPlaylist = playlist;
  startPlaylistAt(playlist, playlist[0]);
}

/**
 * Hace sonar `track` de la lista y, al acabar, la siguiente. La que no se puede tocar (en la version de
 * un fichero solo va lo incrustado, y en la web puede fallar la descarga) se salta; si no suena ninguna, nada.
 */
function startPlaylistAt(playlist: Playlist, track: MusicTrack | undefined, tracksLeftToTry = playlist.length): void {
  stopMusic();
  if (!track || tracksLeftToTry <= 0 || !isAudible(settings.volumes, 'music')) return;
  const skip = () => startPlaylistAt(playlist, nextTrack(playlist, track), tracksLeftToTry - 1);
  const audio = audioFor(track, playlist.length === 1);
  if (!audio) return skip();
  current = { track, audio };
  const isCurrent = () => current?.audio === audio;
  audio.addEventListener('error', () => isCurrent() && skip(), { once: true });
  audio.addEventListener('ended', () => isCurrent() && startPlaylistAt(playlist, nextTrack(playlist, track)), { once: true });
  void audio.play().catch(() => startOnFirstGesture(audio));
}

/**
 * La musica, a los volumenes de ahora: callada en Opciones, para; si vuelve a oirse, empieza la lista
 * que tocaba. Tambien pone `muted`: en el iPhone el volumen de un <audio> no se puede cambiar, pero callarlo si.
 */
export function applyMusicVolume(): void {
  if (!isAudible(settings.volumes, 'music')) return stopMusic();
  if (!current) {
    if (wantedPlaylist) startPlaylistAt(wantedPlaylist, wantedPlaylist[0]);
    return;
  }
  const volume = musicVolume();
  current.audio.volume = volume;
  current.audio.muted = volume === 0;
}

function stopMusic(): void {
  cancelGestureWait();
  current?.audio.pause();
  current = null;
}

/** El <audio> de una pista en el primer formato que sepa tocar el navegador (null si ninguno). */
function audioFor(track: MusicTrack, loop: boolean): HTMLAudioElement | null {
  const probe = document.createElement('audio');
  const paths = assetsAvailable(FORMATS.map((format) => `assets/music/${track}.${format.extension}`));
  const path = paths.find((candidate) => FORMATS.some((format) => candidate.endsWith(format.extension) && probe.canPlayType(format.type)));
  if (!path) return null;
  const audio = new Audio(asset(path));
  audio.loop = loop;
  audio.volume = musicVolume();
  audio.muted = audio.volume === 0;
  return audio;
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
