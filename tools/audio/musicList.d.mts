/** La carpeta de la musica del juego (public/assets/music). */
export const MUSIC_FOLDER: string;

/** Las pistas que hay en public/assets/music, por su id. */
export function musicTracks(): string[];

/** Reescribe src/audio/musicList.ts con lo que hay en public/assets/music. */
export function writeMusicList(): Promise<void>;
