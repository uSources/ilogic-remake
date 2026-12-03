/**
 * Contenido del juego en ficheros de configuracion (src/core/content/*.json): unidades, edificios,
 * terreno, tipos de movimiento, temas de mapa, generador de mapas, clima, misiones, reglas
 * por defecto y pesos de la IA.
 * Ver docs/CONTENIDO.md.
 *
 * Cada parte tiene su modulo con `validate*` y, si hace falta, `build*` (units.ts, buildings.ts...);
 * aqui solo se leen los ficheros, se validan todos juntos (para dar todos los errores a la vez) y se
 * resuelven los tipos (resolve.ts). `loadContent` da el resultado, un GameContent congelado, que
 * cada partida lleva en `GameState.content`.
 */
import { deepFreeze, mutableCopy, type DeepReadonly } from '../util/freeze';
import aiFile from './ai.json';
import buildingsFile from './buildings.json';
import complexesFile from './complexes.json';
import mapgenFile from './mapgen.json';
import missionsFile from './missions.json';
import movementsFile from './movements.json';
import settingsFile from './settings.json';
import terrainFile from './terrain.json';
import themesFile from './themes.json';
import unitsFile from './units.json';
import weatherFile from './weather.json';
import { validateAi } from './ai';
import { validateBuildings } from './buildings';
import { Checker, uniqueIds } from './check';
import { validateComplexes, type ComplexDef } from './complexes';
import { validateMapgen, type MapgenDef } from './mapgen';
import { validateMissions, type MissionDef } from './missions';
import { validateMovements, type MovementDef } from './movements';
import { resolveContent, type Content, type ResolvedContent } from './resolve';
import { validateSettings, type SettingsFile } from './settings';
import { validateTerrain } from './terrain';
import { validateTextLetters } from './textLetters';
import { validateThemes, type ThemeDef } from './themes';
import type { BuildingDef, ContentContext, TerrainDef, UnitDef } from './types';
import { validateUnits } from './units';
import { validateWeather, type WeatherDef } from './weather';

export * from './types';
export { catalogOf, entryOf, findEntry, isEntryId, type Catalog, type Identified } from './catalog';
export type { Content } from './resolve';
export type { AiWeights } from './ai';
export type { BuildingType } from './buildings';
export type { ComplexDef, ComplexEffectDef, ComplexPlacement, ComplexShapeDef, ComplexType } from './complexes';
export { COMPLEX_EFFECTS, COMPLEX_SHAPES } from './complexes';
export type { MapgenDef, MapgenSettings } from './mapgen';
export type { MissionBuilding, MissionDef, MissionObjective, MissionTeam, MissionUnit } from './missions';
export type { MovementDef, MovementMotion, MovementType } from './movements';
export type { TerrainType } from './terrain';
export type { MountainRanges, TerrainChance, Theme, ThemeDef, ThemeGenerator } from './themes';
export type { UnitAttack, UnitType } from './units';
export { ABILITY_KINDS, ABILITY_SHAPES } from './abilities';
export type { WeatherDef, WeatherType } from './weather';

/** Lee los ficheros JSON del juego (sin validar). */
export function readContentFiles(): Content {
  return {
    units: (unitsFile as unknown as { units: UnitDef[] }).units,
    buildings: (buildingsFile as unknown as { buildings: BuildingDef[] }).buildings,
    complexes: (complexesFile as unknown as { complexes: ComplexDef[] }).complexes,
    terrain: (terrainFile as unknown as { terrain: TerrainDef[] }).terrain,
    themes: (themesFile as unknown as { themes: ThemeDef[] }).themes,
    mapgen: mapgenFile as unknown as MapgenDef,
    settings: settingsFile as unknown as SettingsFile,
    ai: aiFile,
    weather: (weatherFile as unknown as { weather: WeatherDef[] }).weather,
    missions: (missionsFile as unknown as { missions: MissionDef[] }).missions,
    movements: (movementsFile as unknown as { movements: MovementDef[] }).movements,
  };
}

/** Las listas que tienen que estar para poder validar lo demas (las demas partes las nombran por id). */
const LISTS = ['movements', 'units', 'buildings', 'terrain', 'themes'] as const;

function contextOf(files: Content, check: Checker): ContentContext {
  return {
    movementIds: [...uniqueIds(check, 'movimiento', files.movements)],
    unitIds: uniqueIds(check, 'unidad', files.units),
    buildingIds: uniqueIds(check, 'edificio', files.buildings),
    terrainIds: uniqueIds(check, 'terreno', files.terrain),
    themeIds: uniqueIds(check, 'tema', files.themes),
  };
}

/** Comprueba todo el contenido y devuelve todos los errores (vacio si esta bien). */
export function validateContent(files: Content): string[] {
  const check = new Checker();
  for (const name of LISTS) if (!Array.isArray(files[name])) return [`${name}.json: tiene que tener una lista "${name}"`];
  const context = contextOf(files, check);
  validateMovements(files.movements, check);
  validateUnits(files.units, context, check);
  validateBuildings(files.buildings, context, check);
  validateTerrain(files.terrain, files.movements, check);
  validateTextLetters(files.terrain, files.buildings, check);
  validateThemes(files.themes, context.terrainIds, check);
  validateMapgen(files.mapgen, context, check);
  validateComplexes(files.complexes, files.buildings, context, check);
  validateSettings(files.settings, check);
  validateAi(files.ai, check);
  validateWeather(files.weather, context, check);
  validateMissions(files.missions, context, check);
  return check.errors;
}

/**
 * El contenido de una partida: los ficheros tal cual (nombres, notas...) y sus tipos resueltos
 * (`units`, `buildings`, `terrain`, `themes`, `weather`, por id con `entryOf`). Esta
 * congelado: nadie lo cambia mientras se juega. Cada partida lleva el suyo (ver core/gameContent.ts).
 */
export type GameContent = Readonly<ResolvedContent> & { readonly files: DeepReadonly<Content> };

declare module '../model/state' {
  /** El contenido de una partida (`GameState.content`) es un GameContent. */
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- solo le da su forma
  interface MatchContent extends GameContent {}
}

/** Lee, valida y resuelve el contenido (congelado). Si algo esta mal, lanza un error que dice que. */
export function loadContent(source: DeepReadonly<Content>): GameContent {
  // Una copia propia: quien la da puede seguir cambiando la suya.
  const files = mutableCopy<Content>(source);
  const errors = validateContent(files);
  if (errors.length) throw new Error(`Contenido del juego no valido (src/core/content):\n- ${errors.join('\n- ')}`);
  const content: GameContent = { files, ...resolveContent(files) };
  deepFreeze(content);
  return content;
}
