/**
 * Como se mueve un equipo por el mundo (decidido con el usuario, idea 35 de docs/IDEAS.md): moverse
 * cuesta turnos de guerra. Dentro de lo unido a su capital va en tren (`rules.trainReach` territorios
 * por turno); fuera, a pie (`footSpeed` de su tipo). Al entrar en un territorio que no es de su bando
 * se para: ahi hay batalla o lo toma. Despues del tren puede seguir a pie en el mismo turno.
 */
import type { TerritoryId, WarState, WarTeam } from '../model';
import { suppliedTerritories } from './supply';
import { neighboursOf, ownerOf, teamKindOf } from './world';

/** Un paso de un equipo: adonde llega y si va en tren. */
export interface MoveStep {
  to: TerritoryId;
  byTrain: boolean;
}

/** El camino mas corto (en territorios, sin el de salida) de un territorio a otro; null si no hay. */
export function pathBetween(war: WarState, from: TerritoryId, to: TerritoryId): TerritoryId[] | null {
  const cameFrom = new Map<TerritoryId, TerritoryId>([[from, from]]);
  const queue = [from];
  for (const current of queue) {
    if (current === to) return pathBack(cameFrom, from, to);
    const fresh = neighboursOf(war, current).filter((next) => !cameFrom.has(next));
    for (const next of fresh) cameFrom.set(next, current);
    queue.push(...fresh);
  }
  return null;
}

function pathBack(cameFrom: ReadonlyMap<TerritoryId, TerritoryId>, from: TerritoryId, to: TerritoryId): TerritoryId[] {
  const path: TerritoryId[] = [];
  for (let current = to; current !== from; current = cameFrom.get(current) ?? from) path.unshift(current);
  return path;
}

/** Un equipo que se mueve: el de un bando, con su tipo (las guarniciones neutrales no se mueven). */
export type MobileTeam = WarTeam & { kind: string; faction: string };

export const isMobile = (team: WarTeam): team is MobileTeam => team.kind !== null && team.faction !== null;

/** Lo que tiene un equipo para moverse en un turno. */
interface Legs {
  train: number;
  foot: number;
}

/**
 * Los pasos de un turno por `path` desde `from`: en tren mientras salga y llegue a lo unido a su
 * capital y le queden viajes; si no, a pie. Se para al entrar en un territorio que no es de su bando.
 */
function turnLeg(
  war: WarState,
  team: MobileTeam,
  from: TerritoryId,
  path: readonly TerritoryId[],
  supplied: ReadonlySet<TerritoryId>,
): MoveStep[] {
  const left: Legs = { train: war.content.rules.trainReach, foot: teamKindOf(war, team.kind).footSpeed };
  const steps: MoveStep[] = [];
  let here = from;
  for (const next of path) {
    const byTrain = left.train > 0 && supplied.has(here) && supplied.has(next);
    if (!byTrain && left.foot === 0) break;
    if (byTrain) left.train -= 1;
    else left.foot -= 1;
    steps.push({ to: next, byTrain });
    if (ownerOf(war, next) !== team.faction) break;
    here = next;
  }
  return steps;
}

/** Lo que avanza este turno un equipo hacia su orden (nada si no tiene, o si es una guarnicion). */
export function stepsThisTurn(war: WarState, team: WarTeam): MoveStep[] {
  if (team.order === null || !isMobile(team)) return [];
  const path = pathBetween(war, team.at, team.order);
  if (!path) return [];
  return turnLeg(war, team, team.at, path, suppliedTerritories(war, team.faction));
}

/**
 * Cuantos turnos tardaria un equipo en llegar a `to` si nada cambiara por el camino (para «llega en N
 * turnos» y para la IA); null si no hay camino. Cada territorio ajeno que cruza le para un turno.
 */
export function turnsTo(war: WarState, team: WarTeam, to: TerritoryId): number | null {
  if (!isMobile(team)) return null;
  const path = pathBetween(war, team.at, to);
  if (!path) return null;
  const supplied = suppliedTerritories(war, team.faction);
  let turns = 0;
  for (let rest = path, from = team.at; rest.length > 0; turns += 1) {
    const leg = turnLeg(war, team, from, rest, supplied);
    if (leg.length === 0) return null;
    from = leg.at(-1)?.to ?? from;
    rest = rest.slice(leg.length);
  }
  return turns;
}

/** Los territorios a los que llega un equipo este turno, cada uno con si es en tren. */
export function reachThisTurn(war: WarState, team: WarTeam): Map<TerritoryId, MoveStep> {
  const reach = new Map<TerritoryId, MoveStep>();
  if (!isMobile(team)) return reach;
  const supplied = suppliedTerritories(war, team.faction);
  for (const target of Object.keys(war.owners)) {
    const path = target === team.at ? null : pathBetween(war, team.at, target);
    const leg = path ? turnLeg(war, team, team.at, path, supplied) : [];
    const last = leg.at(-1);
    if (last?.to === target) reach.set(target, last);
  }
  return reach;
}
