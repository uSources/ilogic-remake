/**
 * El guion de la escena de combate (ports/battle.ts) a partir del suceso del ataque: el atacante a la
 * izquierda, quien recibe a la derecha, una figura por cada 10 de vida y los golpes en orden (el ataque
 * y, si sobrevive y responde, el contraataque). Y si se pone la escena: segun la opcion del jugador y
 * si se ven las dos unidades. Puro: se prueba sin navegador.
 */
import { MAX_LIFE } from '../../../core/data';
import type { CriticalKind, GameEvent, TeamId } from '../../../core/model';
import type { BattleScenes } from '../../../settings';
import type { OwnerSide } from '../../../ui/sides';
import type { BattleBlow, BattleFighter, BattleHalf, BattleScript } from '../../ports/battle';
import type { PieceLookup } from '../../ports/stage';

/** La vida que es una figura: con 100 de vida salen 10; con 35, 4 (la que esta tocada tambien cuenta). */
export const LIFE_PER_FIGURE = MAX_LIFE / 10;

/** Las figuras de una unidad con `life` de vida. */
export const figuresOf = (life: number): number => Math.max(0, Math.ceil(life / LIFE_PER_FIGURE));

/** Las figuras de una escuadra entera (con toda la vida). */
export const FULL_SQUAD = figuresOf(MAX_LIFE);

type AttackEvent = Extract<GameEvent, { kind: 'attack' }>;

/** Lo que hace falta saber para el guion: de que lado es cada equipo y, de cada clase de unidad, su nombre, su arma (null si no ataca) y si vuela. */
export interface BattleLookup {
  sideOf(team: TeamId): OwnerSide;
  nameOf(unitType: string): string;
  weaponOf(unitType: string): string | null;
  fliesOf(unitType: string): boolean;
}

/** Si toca escena en este ataque con la opcion `scenes`: hacen falta las dos unidades a la vista. */
export function wantsBattle(event: AttackEvent, scenes: BattleScenes, viewer: TeamId, pieces: PieceLookup): boolean {
  if (scenes === 'never' || (scenes === 'mine' && event.actor !== viewer) || event.attacker === null) return false;
  return !!pieces.pieceOf(event.attacker)?.isVisible && !!pieces.pieceOf(event.target)?.isVisible;
}

function fighter(uid: number, unitType: string, team: TeamId, life: number, at: BattleFighter['at'], lookup: BattleLookup): BattleFighter {
  return {
    uid,
    unitType,
    side: lookup.sideOf(team),
    name: lookup.nameOf(unitType),
    at,
    lifeBefore: life,
    figures: figuresOf(life),
    weapon: lookup.weaponOf(unitType),
    flies: lookup.fliesOf(unitType),
  };
}

function blow(from: BattleHalf, lifeBefore: number, damage: number, critical: CriticalKind | null): BattleBlow {
  const lifeAfter = Math.max(0, lifeBefore - damage);
  return { from, damage, lifeBefore, lifeAfter, figuresAfter: figuresOf(lifeAfter), critical };
}

/** El guion de un ataque (ya con su atacante: ver `wantsBattle`). */
export function battleScriptOf(event: AttackEvent, attacker: number, lookup: BattleLookup): BattleScript {
  const { combat } = event;
  const left = fighter(attacker, combat.attackerType, combat.attackerTeam, combat.attackerLife, null, lookup);
  const right = fighter(event.target, combat.defenderType, combat.defenderTeam, combat.defenderLife, event.at, lookup);
  const attack = blow('left', combat.defenderLife, event.damage, combat.critical ?? null);
  const answered = event.counter > 0 && !event.killed;
  const counter = answered ? [blow('right', combat.attackerLife, event.counter, combat.counterCritical ?? null)] : [];
  return { left, right, blows: [attack, ...counter] };
}
