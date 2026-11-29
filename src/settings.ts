/**
 * Configuracion del jugador (idioma, autoguardado, volumenes, teclas).
 * En el original se guardaba en data/config al cerrar la ventana;
 * aqui se guarda en localStorage en cada cambio.
 */
import type { Texts } from './core/content';
import { parseKeyOverrides, type KeyOverrides } from './controls/keyboard';
import { DEFAULT_VOLUMES, parseVolumes, type Volumes } from './audio/volumes';
import { TEXTS, type TextKey } from './i18n';

export type { TextKey };

export type Lang = 'es' | 'en';

export type Speed = 'normal' | 'fast' | 'instant';

export interface Settings {
  lang: Lang;
  autosave: boolean;
  /**
   * El volumen de cada canal: el general, la musica, los efectos del tablero (disparos, pasos), el
   * ambiente (el mar en la costa, la lluvia...), las voces de las unidades y la interfaz (menus, botones).
   */
  volumes: Volumes;
  /** Callar todo mientras la pestaña del juego esta escondida (otra pestaña, ventana minimizada). */
  muteInBackground: boolean;
  /** Al soltar una unidad donde no tiene nada mas que hacer, espera sola. */
  autoWait: boolean;
  /** Tras terminar con una unidad, el cursor salta a la siguiente sin mover. */
  autoNext: boolean;
  /** Velocidad de las animaciones de tus unidades y de las del enemigo. */
  speedOwn: Speed;
  speedEnemy: Speed;
  /** La escena de combate: en todos los ataques, solo en los tuyos o nunca; y como: de cerca o a pantalla partida. */
  battleScenes: BattleScenes;
  battleStyle: BattleStyle;
  /** Tamaño de la interfaz HTML (0.9, 1 o 1.25). */
  uiScale: number;
  /** Reducir el movimiento aunque el sistema no lo pida. */
  reduceMotion: boolean;
  /** Empezar cada partida con la zona de amenaza enemiga a la vista. */
  alwaysThreat: boolean;
  /** [CAMBIO] Al terminar el turno con unidades sin mover, el boton pide confirmarlo. */
  warnIdle: boolean;
  /** Los dibujos de las unidades y los edificios en los paneles y menus: los nuevos o los de 2013. */
  terrainArt: 'new' | 'classic';
  /** Teclas del mapa que el jugador ha cambiado (solo esas; las de serie, en controls/keyboard.ts). */
  keys: KeyOverrides;
}

const STORAGE_KEY = 'ilogic.settings';

const DEFAULTS: Settings = {
  lang: 'es',
  autosave: false,
  volumes: DEFAULT_VOLUMES,
  muteInBackground: false,
  autoWait: true,
  autoNext: false,
  speedOwn: 'normal',
  speedEnemy: 'normal',
  battleScenes: 'always',
  battleStyle: 'closeup',
  uiScale: 1,
  reduceMotion: false,
  alwaysThreat: false,
  warnIdle: true,
  terrainArt: 'new',
  keys: {},
};
export const UI_SCALES = [0.9, 1, 1.25];
const LANGS: Lang[] = ['es', 'en'];
const SPEEDS: Speed[] = ['normal', 'fast', 'instant'];
/** Cuando sale la escena de combate: en todos los ataques, solo en los de quien mira, o nunca. */
export type BattleScenes = 'always' | 'mine' | 'never';
export const BATTLE_SCENES: readonly BattleScenes[] = ['always', 'mine', 'never'];
/** Como es la escena de combate: la camara se acerca en el tablero, o la pantalla se parte en dos. */
export type BattleStyle = 'closeup' | 'split';
export const BATTLE_STYLES: readonly BattleStyle[] = ['closeup', 'split'];
const TERRAIN_ARTS: Settings['terrainArt'][] = ['new', 'classic'];

/** Lo guardado si es uno de los valores validos; si no (o no estaba, o es de otra version), `fallback`. */
const oneOf = <T>(saved: unknown, valid: readonly T[], fallback: T): T => (valid.includes(saved as T) ? (saved as T) : fallback);

/**
 * Las opciones guardadas, sin fiarse de lo que haya: cada campo se comprueba y, si no vale, se queda
 * el de por defecto. Las que empiezan encendidas solo se apagan con un `false` guardado.
 */
export function parseSaved(saved: Partial<Settings>): Settings {
  return {
    lang: oneOf(saved.lang, LANGS, DEFAULTS.lang),
    autosave: !!saved.autosave,
    volumes: parseVolumes(saved.volumes),
    muteInBackground: !!saved.muteInBackground,
    autoWait: saved.autoWait !== false,
    autoNext: !!saved.autoNext,
    speedOwn: oneOf(saved.speedOwn, SPEEDS, DEFAULTS.speedOwn),
    speedEnemy: oneOf(saved.speedEnemy, SPEEDS, DEFAULTS.speedEnemy),
    battleScenes: oneOf(saved.battleScenes, BATTLE_SCENES, DEFAULTS.battleScenes),
    battleStyle: oneOf(saved.battleStyle, BATTLE_STYLES, DEFAULTS.battleStyle),
    uiScale: oneOf(saved.uiScale, UI_SCALES, DEFAULTS.uiScale),
    reduceMotion: !!saved.reduceMotion,
    alwaysThreat: !!saved.alwaysThreat,
    warnIdle: saved.warnIdle !== false,
    terrainArt: oneOf(saved.terrainArt, TERRAIN_ARTS, DEFAULTS.terrainArt),
    keys: parseKeyOverrides(saved.keys),
  };
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    return parseSaved(JSON.parse(raw) as Partial<Settings>);
  } catch {
    // Sin almacenamiento (modo privado...) o con algo que no es JSON: las de por defecto.
    return { ...DEFAULTS };
  }
}

export const settings: Settings = loadSettings();

/** Aplica a la pagina lo que depende de las opciones (tamaño de la interfaz, menos movimiento, idioma). */
export function applySettings(): void {
  const hud = document.getElementById('hud');
  if (hud) (hud.style as CSSStyleDeclaration & { zoom: string }).zoom = String(settings.uiScale);
  document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion);
  document.documentElement.lang = settings.lang;
}

export function saveSettings(): void {
  applySettings();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Sin almacenamiento disponible (modo privado, etc.): se ignora.
  }
}

/** Como se escriben los numeros y las listas en el idioma del juego. */
const locale = (): string => (settings.lang === 'es' ? 'es-ES' : 'en-US');

/** Numero con separador de miles del idioma del juego (1.000 / 1,000). */
export const fmtNum = (value: number): string => value.toLocaleString(locale());

/** Una lista como se dice en el idioma del juego: «Soldado, Jeep y Tanque» / «Soldier, Jeep, and Tank». */
export const fmtList = (items: readonly string[]): string => new Intl.ListFormat(locale(), { type: 'conjunction' }).format(items);

/** Texto de la interfaz en el idioma elegido (los textos, por tema, en src/i18n/). */
export function t(key: TextKey): string {
  return TEXTS[settings.lang][key];
}

/**
 * El nombre en el idioma elegido de un tipo del contenido (unidad, edificio, terreno, clima, tema,
 * general): el de src/core/content/*.json, p. ej. `nameOf(unitTypeOf(s, unit))`.
 */
export const nameOf = (entry: { readonly name: Texts }): string => inLang(entry.name);
/** Un texto del contenido (en los dos idiomas), en el del juego. */
export const inLang = (texts: Texts): string => texts[settings.lang];
