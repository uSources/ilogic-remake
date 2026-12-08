/**
 * Opciones de "Nueva partida": reglas, mapa y economia. Se recuerdan entre partidas.
 */
import { defaultContent } from './core/content/default';
import { entryOf } from './core/content';
import { skirmishConfig, type RandomMapConfig, type RandomMapMode } from './core/match';
import type { ControllerKind, MatchSettings } from './core/model';
import { CONTROLLER_KINDS } from './core/teams';
import { fillIn, fmtNum, nameOf, settings, t } from './settings';

export interface NewGameOptions {
  size: number;
  /** Tema del mapa (id de themes.json) o null para uno al azar. */
  theme: string | null;
  fog: boolean;
  /** [CAMBIO] Clima que cambia cada pocos dias. */
  weather: boolean;
  funds: number;
  income: number;
  dayLimit: number | null;
  /** Puntos de mando de base por equipo, sin contar los de cada edificio (null = sin limite de puntos). */
  command: number | null;
  /** Mantenimiento por ronda, tanto por uno del precio de las unidades. */
  upkeep: number;
  /** Quien juega el otro equipo: la IA u otra persona en esta misma pantalla (por turnos). */
  rival: ControllerKind;
  /** Codigo de mapa escrito por el jugador ('' = al azar). */
  code: string;
  /** Ajuste elegido en la pantalla de nueva partida. */
  preset: PresetId;
}

export type PresetId = 'normal' | 'quick' | 'front' | 'custom';
export const PRESET_IDS: PresetId[] = ['normal', 'quick', 'front', 'custom'];

/**
 * [CAMBIO] El modo de cada ajuste: «Frente» es la escaramuza de frente (docs/PLAN-FRENTE.md), que
 * fija el dinero, los ingresos, el mando y el mantenimiento por su cuenta (GAME_MODES.front).
 */
const PRESET_MODES: Record<PresetId, RandomMapMode> = { normal: 'skirmish', quick: 'skirmish', front: 'front', custom: 'skirmish' };

/** Los ajustes que se ofrecen por la red: solo los de la escaramuza de siempre (el servidor no sabe de otros modos). */
export const ONLINE_PRESET_IDS: PresetId[] = PRESET_IDS.filter((id) => PRESET_MODES[id] === 'skirmish');

const NORMAL = { size: 32, fog: true, weather: true, funds: 5000, income: 1, dayLimit: null, command: 10, upkeep: 0.1 };

/** Ajustes ya hechos (el tema del mapa no cambia: lo elige el jugador o la vista previa). */
export const PRESETS: Record<Exclude<PresetId, 'custom'>, Omit<NewGameOptions, 'theme' | 'code' | 'preset' | 'rival'>> = {
  normal: NORMAL,
  quick: { size: 20, fog: true, weather: true, funds: 5000, income: 1.5, dayLimit: 20, command: 10, upkeep: 0.1 },
  front: NORMAL,
};

export function applyPreset(options: NewGameOptions, id: PresetId): NewGameOptions {
  return id === 'custom' ? { ...options, preset: id } : { ...options, ...PRESETS[id], preset: id };
}

export const DEFAULT_OPTIONS: NewGameOptions = {
  size: 32,
  theme: null,
  fog: true,
  weather: true,
  funds: 5000,
  income: 1,
  dayLimit: null,
  command: 10,
  upkeep: 0.1,
  rival: 'ai',
  code: '',
  preset: 'normal',
};

/** Valores posibles de cada opcion (en orden). */
export const CHOICES = {
  size: [20, 32, 40] as const,
  fog: [true, false] as const,
  weather: [true, false] as const,
  funds: [3000, 5000, 8000, 12000] as const,
  income: [0.5, 1, 1.5, 2] as const,
  dayLimit: [null, 20, 30, 40, 60] as const,
  command: [null, 5, 10, 20] as const,
  upkeep: [0, 0.05, 0.1, 0.15] as const,
  /** Al azar o uno de themes.json (se lee al pedirlo, no al cargar el modulo). */
  get theme(): readonly (string | null)[] {
    return [null, ...defaultContent().themes.list.map((theme) => theme.id)];
  },
  rival: CONTROLLER_KINDS,
};
export type ChoiceKey = keyof typeof CHOICES;

const STORAGE_KEY = 'ilogic.newgame';

/** Las opciones guardadas que siguen siendo validas; las demas, las de siempre. */
function optionsFromSaved(saved: Partial<NewGameOptions>): NewGameOptions {
  const options = { ...DEFAULT_OPTIONS };
  for (const key of Object.keys(CHOICES) as ChoiceKey[]) {
    const value = saved[key];
    if ((CHOICES[key] as readonly unknown[]).includes(value)) (options as Record<string, unknown>)[key] = value;
  }
  if (PRESET_IDS.includes(saved.preset as PresetId)) options.preset = saved.preset as PresetId;
  return { ...options, code: '' };
}

export function loadOptions(): NewGameOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<NewGameOptions> | null;
    return saved ? optionsFromSaved(saved) : { ...DEFAULT_OPTIONS };
  } catch {
    return { ...DEFAULT_OPTIONS };
  }
}

export function saveOptions(options: NewGameOptions): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...options, code: '' }));
  } catch {
    // sin almacenamiento
  }
}

/**
 * La partida nueva de estas opciones con el mapa de `seed`: la persona contra la IA u otra persona
 * en esta pantalla. Contra la IA, es la misma que da la misma semilla en `npm run play`
 * (skirmishConfig).
 */
export function matchConfigFor(options: NewGameOptions, seed: number): RandomMapConfig {
  return skirmishConfig({
    mode: PRESET_MODES[options.preset],
    seed,
    size: options.size,
    theme: options.theme,
    settingChanges: settingChangesFor(options),
    teams: [{ controller: 'human' }, { controller: options.rival }],
  });
}

/** Lo que las opciones cambian de las reglas de siempre (`settingsWith(contenido, settingChangesFor(opciones))`). */
export function settingChangesFor(options: NewGameOptions): Partial<MatchSettings> {
  return {
    fog: options.fog,
    weather: options.weather,
    initialFunds: options.funds,
    incomeScale: options.income,
    dayLimit: options.dayLimit,
    commandPoints: options.command,
    upkeep: options.upkeep,
  };
}

/** Codigo de mapa: la semilla en base 36, en mayusculas (p. ej. "K3F9A2"). */
export const seedToCode = (seed: number): string => (seed >>> 0).toString(36).toUpperCase();

/** Lo mas largo que puede ser un codigo: 7 cifras en base 36 cubren todas las semillas de 32 bits. */
export const MAX_CODE_LENGTH = 7;
const MAX_SEED = 0xffffffff;
// De 1 a MAX_CODE_LENGTH cifras en base 36. Escrito tal cual (no con new RegExp y una plantilla):
// scripts/build-single.mjs mete el codigo con String.replace, y un "$" seguido de comilla invertida
// en el codigo se tomaria como patron de reemplazo y romperia el juego empaquetado.
const CODE_PATTERN = /^[0-9a-z]{1,7}$/;

export function codeToSeed(code: string): number | null {
  const cleaned = code.trim().toLowerCase();
  if (!CODE_PATTERN.test(cleaned)) return null;
  const seed = parseInt(cleaned, 36);
  return Number.isFinite(seed) && seed <= MAX_SEED ? seed : null;
}

export const randomSeed = (): number => Math.floor(Math.random() * MAX_SEED) >>> 0;

const SMALL_SIZE = 20;
const LARGE_SIZE = 40;

const isSpanish = () => settings.lang === 'es';
const percent = (value: unknown) => `${Math.round((value as number) * 100)} %`;
const onOff = (value: unknown) => (value ? (isSpanish() ? 'Sí' : 'On') : isSpanish() ? 'No' : 'Off');
const noLimit = () => (isSpanish() ? 'Sin límite' : 'None');

function sizeLabel(value: unknown): string {
  const note =
    value === SMALL_SIZE ? (isSpanish() ? ' pequeño' : ' small') : value === LARGE_SIZE ? (isSpanish() ? ' grande' : ' large') : '';
  return `${String(value)}×${String(value)}${note}`;
}

/** Los puntos de mando de base y los que suma cada edificio (el tope crece al conquistar). */
function commandLabel(value: unknown): string {
  if (value === null) return noLimit();
  return fillIn(t('commandChoice'), { base: Number(value), n: defaultContent().defaultSettings.commandPerBuilding });
}

/** Texto de cada valor de cada opcion, para la pantalla. */
const CHOICE_LABELS: Record<ChoiceKey, (value: unknown) => string> = {
  size: sizeLabel,
  theme: (value) =>
    value === null ? (isSpanish() ? 'Al azar' : 'Random') : nameOf(entryOf(defaultContent().themes, value as string, 'tema')),
  fog: onOff,
  weather: onOff,
  funds: (value) => fmtNum(value as number),
  income: percent,
  dayLimit: (value) => (value === null ? noLimit() : `${Number(value)} ${isSpanish() ? 'días' : 'days'}`),
  command: commandLabel,
  upkeep: (value) => (value === 0 ? (isSpanish() ? 'No' : 'Off') : percent(value)),
  rival: (value) => t(value === 'human' ? 'rivalHuman' : 'rivalAi'),
};

/** Texto de cada valor, para la pantalla. */
export function choiceLabel(key: ChoiceKey, value: unknown): string {
  return CHOICE_LABELS[key](value);
}
