/**
 * Combate: desde donde se dispara y a quien, proteccion del terreno, probabilidad de acierto, daño
 * esperado, si hay contraataque y la tirada de daño. Lo que dice el arma de cada tipo esta en
 * weapons.ts; lo que pasa en un ataque (lo que cambia en la partida) es la accion 'attack' y su
 * COMBAT_RESOLUTION (actions/combat.ts).
 */

import { buildingTypeOf, terrainAt } from '../gameContent';
import { posOf } from '../geom';
import { canFight, firesAfterMove, isAlive, areEnemies, isOnMap } from '../util/predicates';
import type { HitModifier } from '../ruleModules/hooks';
import { damageModelOf, hooksOf } from '../ruleModules/ruleset';
import { rank } from './rank';
import type { ActionRejection, CombatInfo, CriticalKind, Dice, Engagement, GameState, Pos, Unit } from '../model';
import { reachableTiles, type MoveRange } from './movement';
import { buildingAt } from './queries';
import { sightOf, type Sight } from './visibility';
import { reversed } from './engagement';
import { canStillFire } from './unitTurn';
import { basePower, canDamage, inAttackRange } from './weapons';

// ---- Alcance y objetivos ----

/** El alcance de una unidad, o como sacarlo si hace falta (fireOrigins solo lo pide si puede moverse y disparar). */
export type LazyMoveRange = MoveRange | (() => MoveRange);

/**
 * Casillas desde las que `unit` puede disparar este turno: donde esta y, si puede moverse y disparar
 * y se pasa su alcance `range`, las que alcanza (las que acepte `allowed`). Es el unico sitio que
 * decide desde donde se dispara segun firesAfterMove: quien no sabe aun si hara falta el alcance lo
 * pasa como funcion.
 */
export function fireOrigins(s: GameState, unit: Unit, range: LazyMoveRange | null, allowed?: (pos: Pos) => boolean): Pos[] {
  const origins: Pos[] = [posOf(unit)];
  if (!range || !firesAfterMove(s, unit)) return origins;
  const reachable = reachableTiles(typeof range === 'function' ? range() : range);
  origins.push(...(allowed ? reachable.filter((pos) => allowed(pos)) : reachable));
  return origins;
}

/**
 * Por que `target` no es un objetivo para `attacker`, este donde este (null = lo es): un enemigo vivo
 * en el mapa que su equipo ve (`sees`) y al que le hace daño. No mira distancias ni si le queda disparo.
 */
export function targetProblem(s: GameState, attacker: Unit, target: Unit, sees: Sight): ActionRejection | null {
  if (!areEnemies(s, target, attacker) || !isOnMap(target) || !isAlive(target) || !sees(target)) return 'notTarget';
  return canDamage(s, attacker, target) ? null : 'notTarget';
}

/**
 * Por que `attacker` no puede atacar ahora a `target` desde `from` (null = puede): lucha y le queda
 * disparo, el objetivo lo es (targetProblem, con lo que ve su equipo: `sees`) y lo tiene a tiro desde
 * `from` (donde esta, si no se dice: la casilla a la que iria, para elegir desde donde atacar).
 */
export function attackProblem(
  s: GameState,
  attacker: Unit,
  target: Unit,
  sees: Sight = sightOf(s, attacker.team),
  from: Pos = attacker,
): ActionRejection | null {
  if (!canFight(s, attacker)) return 'noFighter';
  if (!canStillFire(s, attacker)) return 'spent';
  const problem = targetProblem(s, attacker, target, sees);
  if (problem) return problem;
  return inAttackRange(s, attacker, from, target) ? null : 'notTarget';
}

/** Objetivos atacables desde la posicion actual (Ilogic.getAtkMap; ver attackProblem). */
export function attackTargets(s: GameState, attacker: Unit, sees: Sight = sightOf(s, attacker.team)): Unit[] {
  return s.units.filter((target) => attackProblem(s, attacker, target, sees) === null);
}

// ---- Probabilidad de acierto ----

/**
 * Factor de proteccion de una casilla (terreno por edificio, si lo hay): multiplica la probabilidad
 * de que acierten a quien esta en ella. 1 = sin proteccion.
 */
export function tileProtection(s: GameState, pos: Pos): number {
  const building = buildingAt(s, pos);
  const terrainProtection = terrainAt(s, pos).protection;
  return terrainProtection * (building ? buildingTypeOf(s, building).protection : 1);
}

/**
 * Proteccion de la casilla que le queda al defensor frente a este atacante: la de la casilla (segun
 * el modelo de daño, que puede contarla segun la vida del defensor), menos la parte que perfora el
 * atacante (la mayor de las que aporten los modulos; piercing).
 */
function coverLeft(s: GameState, { attacker, defender }: Engagement): number {
  const protection = damageModelOf(s).cover(tileProtection(s, defender.at), defender.life);
  const piercing = Math.max(0, ...hooksOf(s, 'coverPiercing').map((rule) => rule.ignoredCover(s, attacker.unit)));
  return protection + (1 - protection) * piercing;
}

/**
 * Lo que da la probabilidad de acierto en cualquier partida: el poder del atacante contra ese tipo
 * (units.json) por la proteccion que le queda al defensor. Lo que cambia segun la partida (habilidades,
 * veterania, flanqueo, clima) lo aportan sus modulos de reglas (`hitModifiersOf`).
 */
export const HIT_MODIFIERS: readonly HitModifier[] = [
  { id: 'power', factor: (s, { attacker, defender }) => basePower(s, attacker.unit, defender.unit) },
  { id: 'cover', factor: coverLeft },
];

/**
 * [CAMBIO] Todo lo que cambia el acierto en esta partida, en el orden en que se multiplica: el poder
 * y la proteccion, y despues lo de sus modulos de reglas (en su orden). Una regla nueva que cambie el
 * acierto es una entrada mas en su modulo: la prevision y la IA la ven solas
 * porque todas pasan por hitChance. El orden importa (redondeo de coma flotante: las partidas de
 * referencia lo notarian).
 */
export const hitModifiersOf = (s: GameState): HitModifier[] => [...HIT_MODIFIERS, ...hooksOf(s, 'hitModifiers')];

/** [CAMBIO] Si el ataque es critico y por que (lo dice el modificador del acierto que lo hace: la regla de los criticos), o null. */
export function criticalOf(s: GameState, fight: Engagement): CriticalKind | null {
  for (const modifier of hitModifiersOf(s)) {
    const kind = modifier.critical?.(s, fight);
    if (kind) return kind;
  }
  return null;
}

/** Probabilidad de acierto de cada "disparo" (uno por punto de vida del atacante). Puede pasar de 1. */
export function hitChance(s: GameState, fight: Engagement): number {
  return hitModifiersOf(s).reduce((chance, modifier) => chance * modifier.factor(s, fight), 1);
}

/** La probabilidad de acierto como probabilidad de verdad (sin pasar de 1). */
export function cappedHitChance(s: GameState, fight: Engagement): number {
  return Math.min(1, hitChance(s, fight));
}

/** Dano esperado (para la IA y para mostrarlo en pantalla). */
export function expectedDamage(s: GameState, fight: Engagement): number {
  return Math.min(fight.defender.life, damageModelOf(s).mean(fight.attacker.life, cappedHitChance(s, fight)));
}

// ---- El ataque ----

/** Daño que hace el atacante al defensor en una tirada (sin pasar de la vida que le queda). */
export function strike(s: GameState, fight: Engagement, dice: Dice): number {
  return Math.min(fight.defender.life, damageModelOf(s).roll(fight.attacker.life, cappedHitChance(s, fight), dice));
}

/** [CAMBIO] El defensor responde al ataque: lo deja alguna regla de contraataque de los modulos (`counterRules`). */
export function canCounter(s: GameState, fight: Engagement): boolean {
  return hooksOf(s, 'counterRules').some((rule) => rule.allows(s, fight));
}

/** Como estan las dos unidades antes de luchar, para enseñar el combate despues (ver CombatInfo). */
export function combatInfoBefore(s: GameState, fight: Engagement): CombatInfo {
  const { attacker, defender } = fight;
  return {
    attackerType: attacker.unit.type,
    defenderType: defender.unit.type,
    attackerTeam: attacker.unit.team,
    defenderTeam: defender.unit.team,
    attackerLife: attacker.life,
    defenderLife: defender.life,
    attackerRank: rank(attacker.unit),
    defenderRank: rank(defender.unit),
    hit: cappedHitChance(s, fight),
    counterHit: canCounter(s, fight) ? cappedHitChance(s, reversed(fight)) : null,
    critical: criticalOf(s, fight),
    counterCritical: canCounter(s, fight) ? criticalOf(s, reversed(fight)) : null,
  };
}
