/**
 * La IA de la guerra: cada vez que se le pregunta, la siguiente orden de su bando (`nextWarAction`),
 * mirando solo su vista; cuando no le queda nada que hacer, dice que ha terminado. No manda nada:
 * lo cumple quien juega por ella (war/runner.ts) y le vuelve a preguntar con la vista al dia.
 * Lo que hace, en orden (la primera que tenga algo que hacer): reabastecer lo gastado, mirar y
 * defender la capital, reclutar, mirar lo que va a atacar y atacar. Sus pesos, en wars.json (`ai`).
 */
import type { TerritoryId, WarAction } from '../model';
import { isSupplied } from '../rules/supply';
import { resupplyPrice } from '../rules/money';
import { turnsTo, type MobileTeam } from '../rules/movement';
import { holdsCapital } from '../rules/victory';
import { capitalOf, neighboursOf, ownerOf, strengthOfUnits, strengthShareOf, teamKindOf, territoriesOf, territoryOf } from '../rules/world';
import { maxBy, minBy } from '../../util/pick';
import type { WarView } from '../view';
import { budgetLeft, idleTeams, ownTeams, spareMoney, warAiContextOf, type WarAiContext } from './context';
import { committedTo, knownStrengthAt } from './estimate';

type WarChoice = (ai: WarAiContext) => WarAction | null;

/** Un equipo gastado, en lo unido a su capital, se reabastece si le llega el dinero. */
const resupplyWorn: WarChoice = (ai) => {
  const worn = ownTeams(ai).filter(
    (team) => strengthShareOf(ai.war, team) < ai.weights.resupplyBelow && isSupplied(ai.war, ai.faction, team.at),
  );
  const affordable = worn.find((team) => resupplyPrice(ai.war, team) <= budgetLeft(ai));
  return affordable ? { kind: 'resupply', team: affordable.id } : null;
};

/** Recluta el tipo del que menos tiene (y, a igualdad, el primero de `recruitOrder`), guardando la reserva. */
const recruitTeam: WarChoice = (ai) => {
  const teams = ownTeams(ai);
  if (teams.length >= ai.weights.maxTeams || !holdsCapital(ai.war, ai.faction)) return null;
  const countOf = (kind: string): number => teams.filter((team) => team.kind === kind).length;
  const wanted = minBy(ai.weights.recruitOrder, (kind) => [countOf(kind), ai.weights.recruitOrder.indexOf(kind)]);
  if (wanted === null || teamKindOf(ai.war, wanted).price > spareMoney(ai)) return null;
  return { kind: 'recruit', teamKind: wanted };
};

const nearestTo = (ai: WarAiContext, teams: readonly MobileTeam[], territory: TerritoryId): MobileTeam | null =>
  minBy(
    teams.filter((team) => turnsTo(ai.war, team, territory) !== null),
    (team) => turnsTo(ai.war, team, territory) ?? Infinity,
  );

/** Si lo que se ve al lado de la capital es mas fuerte que lo que la guarda, manda al equipo libre mas cercano. */
const defendCapital: WarChoice = (ai) => {
  const capital = capitalOf(ai.war, ai.faction);
  const threat = neighboursOf(ai.war, capital).reduce((sum, territory) => sum + hostileStrengthAt(ai, territory), 0);
  if (threat <= committedTo(ai, capital).strength) return null;
  const helper = nearestTo(ai, idleTeams(ai), capital);
  return helper ? { kind: 'order', team: helper.id, to: capital } : null;
};

/** Lo que tienen otros bandos en un territorio (lo neutral no ataca). */
function hostileStrengthAt(ai: WarAiContext, territory: TerritoryId): number {
  const owner = ownerOf(ai.war, territory);
  if (owner === null || owner === ai.faction) return 0;
  return knownStrengthAt(ai, territory) ?? 0;
}

/** Los territorios ajenos que tocan con lo suyo. */
function frontier(ai: WarAiContext): TerritoryId[] {
  const own = territoriesOf(ai.war, ai.faction);
  const touching = own.flatMap((territory) => neighboursOf(ai.war, territory));
  return [...new Set(touching)].filter((territory) => ownerOf(ai.war, territory) !== ai.faction);
}

/** Lo que no es suyo al lado de la capital y no sabe que tiene: lo mira antes que nada. */
const watchCapital: WarChoice = (ai) => {
  if (spareMoney(ai) < ai.war.content.rules.scoutPrice) return null;
  const around = neighboursOf(ai.war, capitalOf(ai.war, ai.faction));
  const unknown = around.find((territory) => ownerOf(ai.war, territory) !== ai.faction && knownStrengthAt(ai, territory) === null);
  return unknown === undefined ? null : { kind: 'scout', territory: unknown };
};

/** Antes de atacar, mira el territorio de la frontera que mas da y del que no sabe nada reciente. */
const scoutFrontier: WarChoice = (ai) => {
  if (spareMoney(ai) < ai.war.content.rules.scoutPrice) return null;
  const unknown = frontier(ai).filter((territory) => knownStrengthAt(ai, territory) === null);
  const target = maxBy(unknown, (territory) => territoryOf(ai.war, territory).income);
  return target === null ? null : { kind: 'scout', territory: target };
};

/** Un territorio ajeno que puede tomar: le falta fuerza en camino y, con los libres, le llega. */
function canStillTake(ai: WarAiContext, territory: TerritoryId, idleStrength: number): boolean {
  const defenders = knownStrengthAt(ai, territory);
  if (defenders === null) return false;
  const needed = defenders * ai.weights.attackRatio;
  const committed = committedTo(ai, territory);
  const needsMore = committed.teams === 0 || committed.strength < needed;
  return needsMore && committed.strength + idleStrength >= needed;
}

/** Lo que tarda en llegar a un territorio el equipo libre mas cercano (null si ninguno llega). */
function turnsFromIdle(ai: WarAiContext, idle: readonly MobileTeam[], territory: TerritoryId): number | null {
  const nearest = nearestTo(ai, idle, territory);
  return nearest ? turnsTo(ai.war, nearest, territory) : null;
}

/** Ataca lo que mas da por turno de camino de lo que puede tomar, con el equipo libre mas cercano. */
const attackTarget: WarChoice = (ai) => {
  const idle = idleTeams(ai);
  const idleStrength = strengthOfUnits(
    ai.war,
    idle.flatMap((team) => team.units),
  );
  const targets = Object.keys(ai.war.owners).filter(
    (territory) =>
      ownerOf(ai.war, territory) !== ai.faction && turnsFromIdle(ai, idle, territory) !== null && canStillTake(ai, territory, idleStrength),
  );
  const target = maxBy(targets, (territory) => territoryOf(ai.war, territory).income / (1 + (turnsFromIdle(ai, idle, territory) ?? 0)));
  const attacker = target === null ? null : nearestTo(ai, idle, target);
  return target !== null && attacker ? { kind: 'order', team: attacker.id, to: target } : null;
};

/** En orden: la primera que tenga algo que hacer. */
const WAR_CHOICES: readonly WarChoice[] = [resupplyWorn, watchCapital, defendCapital, recruitTeam, scoutFrontier, attackTarget];

export function nextWarAction(view: WarView): WarAction {
  const ai = warAiContextOf(view);
  for (const choose of WAR_CHOICES) {
    const action = choose(ai);
    if (action) return action;
  }
  return { kind: 'endOrders' };
}
