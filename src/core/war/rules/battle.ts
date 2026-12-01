/**
 * Las batallas de la guerra: donde salen al moverse todo a la vez, si un resultado cuadra con la
 * batalla y, mientras no haya batallas de verdad (fase 1 de docs/PLAN-CONQUISTA.md), un resultado
 * provisional al azar segun la fuerza de cada lado.
 */
import { MAX_LIFE } from '../../data';
import type { Rng } from '../../model';
import { weightedPick } from '../../util/random';
import type { BattleOutcome, Owner, TerritoryId, WarBattle, WarState, WarTeam, WarUnit } from '../model';
import { findTeam, ownerOf, starsOf, strengthOfUnits, teamsAt } from './world';

/** Los dueños distintos de unos equipos (un bando o los neutrales). */
export const ownersIn = (teams: readonly WarTeam[]): Owner[] => [...new Set(teams.map((team) => team.faction))];

/** Hay batalla donde coinciden equipos de dueños distintos. */
export function battlesIn(war: WarState): WarBattle[] {
  const occupied = [...new Set(war.teams.map((team) => team.at))];
  return occupied
    .map((territory) => ({ territory, teams: teamsAt(war, territory) }))
    .filter(({ teams }) => ownersIn(teams).length > 1)
    .map(({ territory, teams }) => ({ territory, holder: ownerOf(war, territory), teams: teams.map((team) => team.id) }));
}

/** Los equipos de una batalla que siguen en la guerra. */
export const teamsOfBattle = (war: WarState, battle: WarBattle): WarTeam[] =>
  battle.teams.map((id) => findTeam(war, id)).filter((team): team is WarTeam => team !== undefined);

export const battleAt = (war: WarState, territory: TerritoryId): WarBattle | undefined =>
  war.battles.find((battle) => battle.territory === territory);

/** Las unidades que quedan caben en las que habia: no mas de cada tipo, con vida entre 1 y la entera. */
function fitsIn(before: readonly WarUnit[], after: readonly WarUnit[]): boolean {
  const left = new Map<string, number>();
  for (const unit of before) left.set(unit.type, (left.get(unit.type) ?? 0) + 1);
  return after.every((unit) => {
    const count = left.get(unit.type) ?? 0;
    left.set(unit.type, count - 1);
    return count > 0 && Number.isInteger(unit.life) && unit.life >= 1 && unit.life <= MAX_LIFE;
  });
}

/**
 * El resultado cuadra con la batalla: solo habla de sus equipos, lo que queda de cada uno cabe en lo
 * que tenia, y gana quien la tenia o un dueño al que le queda algo.
 */
export function outcomeFits(war: WarState, battle: WarBattle, outcome: BattleOutcome): boolean {
  const teams = teamsOfBattle(war, battle);
  const named = Object.keys(outcome.survivors).map(Number);
  if (!named.every((id) => battle.teams.includes(id))) return false;
  if (!teams.every((team) => fitsIn(team.units, outcome.survivors[team.id] ?? []))) return false;
  const survivingOwners = teams.filter((team) => (outcome.survivors[team.id] ?? []).length > 0).map((team) => team.faction);
  return outcome.winner === battle.holder || survivingOwners.includes(outcome.winner);
}

/** La fuerza con la que pelea un equipo: lo que vale, y un poco mas por cada estrella. */
const STAR_BONUS = 0.1;
const fightingStrength = (war: WarState, team: WarTeam): number => strengthOfUnits(war, team.units) * (1 + STAR_BONUS * starsOf(war, team));

/** Lo que pierde quien gana: hasta esta parte de su vida, segun lo fuerte que era el otro lado. */
const WINNER_WEAR = 0.6;
/** Lo que le queda de vida a quien pierde. */
const LOSER_KEEPS = 0.35;
/** Por debajo de esta vida, la unidad no sale de la batalla. */
const MIN_LIFE_LEFT = 10;

const worn = (units: readonly WarUnit[], keeps: number): WarUnit[] =>
  units.map((unit) => ({ type: unit.type, life: Math.round(unit.life * keeps) })).filter((unit) => unit.life >= MIN_LIFE_LEFT);

/**
 * [PROVISIONAL, fase 0] Un resultado sin jugar la batalla: gana un lado al azar, con mas
 * probabilidad cuanta mas fuerza tiene (al cuadrado), y cada uno pierde vida segun la del otro.
 * Lo sustituyen las batallas de verdad y «resolver sin jugarla» con la IA (fase 1).
 */
export function provisionalOutcome(war: WarState, battle: WarBattle, roll: Rng): BattleOutcome {
  const teams = teamsOfBattle(war, battle);
  const sides = ownersIn(teams).map((owner) => ({ owner, strength: sideStrength(war, teams, owner) }));
  const winner = weightedPick(sides, (side) => side.strength ** 2, roll, null);
  if (!winner) return { winner: battle.holder, survivors: {} };
  const othersStrength = sides.reduce((sum, side) => sum + side.strength, 0) - winner.strength;
  const winnerKeeps = 1 - (WINNER_WEAR * othersStrength) / Math.max(1, othersStrength + winner.strength);
  const keepsOf = (team: WarTeam): number => (team.faction === winner.owner ? winnerKeeps : LOSER_KEEPS);
  return { winner: winner.owner, survivors: Object.fromEntries(teams.map((team) => [team.id, worn(team.units, keepsOf(team))])) };
}

const sideStrength = (war: WarState, teams: readonly WarTeam[], owner: Owner): number =>
  teams.filter((team) => team.faction === owner).reduce((sum, team) => sum + fightingStrength(war, team), 0);
