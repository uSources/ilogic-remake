/**
 * Las guerras de la Conquista (wars.json): sus reglas, los tipos de equipo, los pesos de la IA y cada
 * mundo con sus territorios, sus bandos y las guarniciones neutrales. Aqui se comprueba el fichero y
 * se resuelve en un `WarContent` congelado, que cada guerra lleva consigo (`WarState.content`, como el
 * de la partida). Ver docs/CONTENIDO.md, "Guerras", y docs/PLAN-CONQUISTA.md.
 *
 * Lo que tiene que cuadrar entre partes: los vecinos van en los dos sentidos, cada territorio es de un
 * bando o de nadie (no de dos), la capital es de su bando, los equipos y las guarniciones estan en
 * territorios que existen y las unidades de los equipos son de units.json.
 */
import type { ControllerKind } from '../model';
import { deepFreeze, mutableCopy, type DeepReadonly } from '../util/freeze';
import { catalogOf, type Catalog } from './catalog';
import { Checker, uniqueIds, type Scope } from './check';
import type { Texts } from './types';

/** Las reglas de la guerra que son numeros. */
export interface WarRulesDef {
  /** Territorios que se recorren en tren por turno dentro de lo unido a la capital. */
  trainReach: number;
  scoutPrice: number;
  spyPrice: number;
  /** Victorias que hacen falta para cada estrella, de menos a mas. */
  starsAt: number[];
}

/** Como juega la IA de la guerra (sus pesos, como los de ai.json para la partida). */
export interface WarAiDef {
  /** Lo que guarda sin gastar al reclutar. */
  reserve: number;
  /** Cuanta mas fuerza que el defensor quiere para atacar (1.3 = un 30 % mas). */
  attackRatio: number;
  /** Reabastece un equipo que esta por debajo de esta parte de su fuerza. */
  resupplyBelow: number;
  /** Que recluta primero si le llega. */
  recruitOrder: string[];
  maxTeams: number;
  /** Cuantos equipos deja siempre en su capital (los mas antiguos que haya alli). */
  capitalGuard: number;
  /** Cuantos turnos se fia de lo que supo de un territorio; mas viejo, lo vuelve a mirar antes de atacarlo. */
  freshIntelTurns: number;
}

/** Un tipo de equipo: su composicion fija, lo que cuesta reclutarlo y mantenerlo, y como se mueve. */
export interface TeamKindDef {
  id: string;
  name: Texts;
  /** Ids de units.json. */
  units: string[];
  price: number;
  /** Lo que cuesta por turno de guerra. */
  upkeep: number;
  /** Territorios por turno a pie. */
  footSpeed: number;
  /** Ve gratis lo que hay en los territorios de al lado (Reconocimiento). */
  patrols?: true;
}

export interface TerritoryDef {
  id: string;
  name: Texts;
  /** Id de un tema de themes.json: como es su mapa de batalla y como se ve en la isla. */
  biome: string;
  /** Lo que da por turno de guerra a quien lo tiene. */
  income: number;
  neighbours: string[];
}

/** Un equipo con el que empieza un bando. */
export interface StartingTeamDef {
  kind: string;
  at: string;
}

export interface FactionDef {
  id: string;
  name: Texts;
  controller: ControllerKind;
  /** Uno de sus territorios: si lo pierde, pierde la guerra. */
  capital: string;
  budget: number;
  territories: string[];
  teams: StartingTeamDef[];
}

/** Lo que defiende un territorio neutral (una milicia sin tipo de equipo). */
export interface GarrisonDef {
  at: string;
  units: string[];
}

export interface WorldDef {
  id: string;
  title: Texts;
  territories: TerritoryDef[];
  factions: FactionDef[];
  garrisons: GarrisonDef[];
}

/** wars.json tal cual. */
export interface WarsFile {
  rules: WarRulesDef;
  ai: WarAiDef;
  teamKinds: TeamKindDef[];
  worlds: WorldDef[];
}

/** Lo que se pregunta al contenido de la partida para comprobar y resolver el de la guerra. */
export interface WarUnitsContext {
  /** Lo que vale cada unidad (su precio en units.json): la fuerza de un equipo. */
  unitCosts: Readonly<Record<string, number>>;
  themeIds: ReadonlySet<string>;
}

/** El contenido de las guerras, resuelto y congelado. */
export interface WarContent {
  readonly files: DeepReadonly<WarsFile>;
  readonly rules: DeepReadonly<WarRulesDef>;
  readonly ai: DeepReadonly<WarAiDef>;
  readonly teamKinds: Catalog<DeepReadonly<TeamKindDef>>;
  readonly worlds: Catalog<DeepReadonly<WorldDef>>;
  readonly unitCosts: Readonly<Record<string, number>>;
}

const MONEY = { min: 0, int: true };

function validateRules(rules: WarRulesDef, check: Checker): void {
  const scope = check.scope('wars.json, rules');
  scope.num('trainReach', rules.trainReach, { min: 1, int: true });
  scope.num('scoutPrice', rules.scoutPrice, MONEY);
  scope.num('spyPrice', rules.spyPrice, MONEY);
  const isRising =
    Array.isArray(rules.starsAt) && rules.starsAt.every((wins, i) => Number.isInteger(wins) && wins > (rules.starsAt[i - 1] ?? 0));
  scope.expect(isRising, 'starsAt tiene que ser una lista de enteros que suben');
}

function validateAi(ai: WarAiDef, kindIds: ReadonlySet<string>, check: Checker): void {
  const scope = check.scope('wars.json, ai');
  scope.num('reserve', ai.reserve, MONEY);
  scope.num('attackRatio', ai.attackRatio, { min: 0 });
  scope.num('resupplyBelow', ai.resupplyBelow, { min: 0, max: 1 });
  scope.num('maxTeams', ai.maxTeams, { min: 1, int: true });
  scope.num('capitalGuard', ai.capitalGuard, { min: 0, int: true });
  scope.num('freshIntelTurns', ai.freshIntelTurns, { min: 0, int: true });
  scope.refs('recruitOrder', ai.recruitOrder, kindIds);
}

function validateTeamKind(kind: TeamKindDef, units: WarUnitsContext, check: Checker): void {
  const scope = check.scope(`tipo de equipo ${kind.id}`);
  scope.texts('name', kind.name);
  checkUnitList(scope, kind.units, units);
  scope.num('price', kind.price, MONEY);
  scope.num('upkeep', kind.upkeep, MONEY);
  scope.num('footSpeed', kind.footSpeed, { min: 1, int: true });
}

function checkUnitList(scope: Scope, list: unknown, units: WarUnitsContext): void {
  const known = new Set(Object.keys(units.unitCosts));
  if (scope.expect(Array.isArray(list) && list.length > 0, 'units tiene que ser una lista con alguna unidad'))
    scope.refs('units', list, known);
}

/** Los vecinos existen, no se repiten y van en los dos sentidos. */
function validateTerritories(world: WorldDef, ids: ReadonlySet<string>, units: WarUnitsContext, check: Checker): void {
  const neighboursOf = new Map(world.territories.map((territory) => [territory.id, territory.neighbours]));
  for (const territory of world.territories) {
    const scope = check.scope(`mundo ${world.id}, territorio ${territory.id}`);
    scope.texts('name', territory.name);
    scope.known('biome', territory.biome, units.themeIds, 'el tema ');
    scope.num('income', territory.income, MONEY);
    if (!scope.refs('neighbours', territory.neighbours, ids)) continue;
    scope.expect(new Set(territory.neighbours).size === territory.neighbours.length, 'neighbours repite algun territorio');
    scope.expect(!territory.neighbours.includes(territory.id), 'no puede ser vecino de si mismo');
    for (const neighbour of territory.neighbours) {
      scope.expect(neighboursOf.get(neighbour)?.includes(territory.id) === true, `${neighbour} no lo tiene de vecino`);
    }
  }
}

function validateFaction(
  faction: FactionDef,
  world: WorldDef,
  ids: ReadonlySet<string>,
  kindIds: ReadonlySet<string>,
  check: Checker,
): void {
  const scope = check.scope(`mundo ${world.id}, bando ${faction.id}`);
  scope.texts('name', faction.name);
  scope.expect(faction.controller === 'human' || faction.controller === 'ai', 'controller tiene que ser "human" o "ai"');
  scope.num('budget', faction.budget, MONEY);
  scope.refs('territories', faction.territories, ids);
  scope.expect(faction.territories.includes(faction.capital), 'su capital tiene que ser uno de sus territorios');
  for (const team of faction.teams) {
    scope.known('teams.kind', team.kind, kindIds, 'el tipo de equipo ');
    scope.known('teams.at', team.at, ids, 'el territorio ');
  }
}

/** Ningun territorio es de dos bandos, y cada guarnicion esta en uno de nadie. */
function validateOwnership(world: WorldDef, units: WarUnitsContext, check: Checker): void {
  const scope = check.scope(`mundo ${world.id}`);
  const owned = world.factions.flatMap((faction) => faction.territories);
  scope.expect(new Set(owned).size === owned.length, 'algun territorio es de dos bandos');
  for (const garrison of world.garrisons) {
    scope.expect(!owned.includes(garrison.at), `la guarnicion de ${garrison.at} tiene que estar en un territorio de nadie`);
    checkUnitList(check.scope(`mundo ${world.id}, guarnicion de ${garrison.at}`), garrison.units, units);
  }
}

function validateWorld(world: WorldDef, kindIds: ReadonlySet<string>, units: WarUnitsContext, check: Checker): void {
  const scope = check.scope(`mundo ${world.id}`);
  scope.texts('title', world.title);
  if (!scope.expect(Array.isArray(world.territories) && Array.isArray(world.factions), 'faltan territories o factions')) return;
  const ids = uniqueIds(check, `mundo ${world.id}, territorio`, world.territories);
  uniqueIds(check, `mundo ${world.id}, bando`, world.factions);
  validateTerritories(world, ids, units, check);
  for (const faction of world.factions) validateFaction(faction, world, ids, kindIds, check);
  validateOwnership(world, units, check);
}

/** Comprueba wars.json y devuelve todos los errores (vacio si esta bien). */
export function validateWars(file: WarsFile, units: WarUnitsContext): string[] {
  const check = new Checker();
  if (!Array.isArray(file.teamKinds) || !Array.isArray(file.worlds))
    return ['wars.json: tiene que tener las listas "teamKinds" y "worlds"'];
  const kindIds = uniqueIds(check, 'tipo de equipo', file.teamKinds);
  uniqueIds(check, 'mundo', file.worlds);
  validateRules(file.rules, check);
  validateAi(file.ai, kindIds, check);
  for (const kind of file.teamKinds) validateTeamKind(kind, units, check);
  for (const world of file.worlds) validateWorld(world, kindIds, units, check);
  return check.errors;
}

/** Lee, valida y resuelve el contenido de las guerras (congelado). Si algo esta mal, lanza un error que dice que. */
export function loadWarContent(source: DeepReadonly<WarsFile>, units: WarUnitsContext): WarContent {
  const files = mutableCopy<WarsFile>(source);
  const errors = validateWars(files, units);
  if (errors.length) throw new Error(`Contenido de las guerras no valido (src/core/content/wars.json):\n- ${errors.join('\n- ')}`);
  const content: WarContent = {
    files,
    rules: files.rules,
    ai: files.ai,
    teamKinds: catalogOf(files.teamKinds),
    worlds: catalogOf(files.worlds),
    unitCosts: { ...units.unitCosts },
  };
  deepFreeze(content);
  return content;
}
