/**
 * El guion de la escena de combate (ports/battle.ts) a partir del suceso del ataque: el atacante a la
 * izquierda, quien recibe a la derecha, una figura por cada 10 de vida y los golpes en orden (el ataque
 * y, si sobrevive y responde, el contraataque). Y si se pone la escena: segun la opcion del jugador y
 * si se ven las dos unidades. Puro: se prueba sin navegador.
 */
import { MAX_LIFE } from '../../../core/data';
import type { MovementMotion } from '../../../core/content';
import type { CriticalKind, GameEvent, Pos, TeamId } from '../../../core/model';
import type { BattleScenes } from '../../../settings';
import type { OwnerSide } from '../../../ui/sides';
import type { BattleBlow, BattleFighter, BattleHalf, BattleScript } from '../../ports/battle';
import type { PieceLookup } from '../../ports/stage';
import { fighterSounds, hitSound, type Surface } from '../sound/soundCues';

/** La vida que es una figura: con 100 de vida salen 10; con 35, 4 (la que esta tocada tambien cuenta). */
export const LIFE_PER_FIGURE = MAX_LIFE / 10;

/** Las figuras de una unidad con `life` de vida. */
export const figuresOf = (life: number): number => Math.max(0, Math.ceil(life / LIFE_PER_FIGURE));

/** Las figuras de una escuadra entera (con toda la vida). */
export const FULL_SQUAD = figuresOf(MAX_LIFE);

type AttackEvent = Extract<GameEvent, { kind: 'attack' }>;

/**
 * Lo que hace falta saber para el guion: de que lado es cada equipo; de cada clase de unidad, su
 * nombre, su arma (null si no ataca) y como se mueve; el suelo de cada casilla (sus pasos) y donde
 * esta la pieza de una unidad en el tablero (el atacante: el suceso no lo dice).
 */
export interface BattleLookup {
  sideOf(team: TeamId): OwnerSide;
  nameOf(unitType: string): string;
  weaponOf(unitType: string): string | null;
  motionOf(unitType: string): MovementMotion;
  surfaceAt(pos: Pos): Surface;
  tileOf(uid: number): Pos | null;
}

/** Si toca escena en este ataque con la opcion `scenes`: hacen falta las dos unidades a la vista. */
export function wantsBattle(event: AttackEvent, scenes: BattleScenes, viewer: TeamId, pieces: PieceLookup): boolean {
  if (scenes === 'never' || (scenes === 'mine' && event.actor !== viewer) || event.attacker === null) return false;
  return !!pieces.pieceOf(event.attacker)?.isVisible && !!pieces.pieceOf(event.target)?.isVisible;
}

/** Una de las dos, como sale en la escena. */
interface FighterOf {
  readonly uid: number;
  readonly unitType: string;
  readonly team: TeamId;
  readonly life: number;
  readonly at: Pos;
}

function fighter({ uid, unitType, team, life, at }: FighterOf, lookup: BattleLookup): BattleFighter {
  const motion = lookup.motionOf(unitType);
  return {
    uid,
    unitType,
    side: lookup.sideOf(team),
    name: lookup.nameOf(unitType),
    at,
    lifeBefore: life,
    figures: figuresOf(life),
    weapon: lookup.weaponOf(unitType),
    flies: motion === 'fly',
    sounds: fighterSounds(unitType, motion, lookup.surfaceAt(at)),
  };
}

/** Un golpe: quien dispara, a quien (con la vida con la que empieza), lo que le quita y si es critico. */
interface BlowOf {
  readonly from: BattleHalf;
  readonly target: BattleFighter;
  readonly damage: number;
  readonly critical: CriticalKind | null;
}

function blow({ from, target, damage, critical }: BlowOf, lookup: BattleLookup): BattleBlow {
  const { lifeBefore } = target;
  const lifeAfter = Math.max(0, lifeBefore - damage);
  const landing = hitSound(lookup.motionOf(target.unitType), damage);
  return { from, damage, lifeBefore, lifeAfter, figuresAfter: figuresOf(lifeAfter), critical, hitSound: landing };
}

/** El guion de un ataque (ya con su atacante: ver `wantsBattle`); null si no se sabe donde esta el atacante. */
export function battleScriptOf(event: AttackEvent, attacker: number, lookup: BattleLookup): BattleScript | null {
  const { combat } = event;
  const attackerAt = lookup.tileOf(attacker);
  if (!attackerAt) return null;
  const leftOf = { uid: attacker, unitType: combat.attackerType, team: combat.attackerTeam, life: combat.attackerLife, at: attackerAt };
  const rightOf = { uid: event.target, unitType: combat.defenderType, team: combat.defenderTeam, life: combat.defenderLife, at: event.at };
  const [left, right] = [fighter(leftOf, lookup), fighter(rightOf, lookup)];
  const attack = blow({ from: 'left', target: right, damage: event.damage, critical: combat.critical ?? null }, lookup);
  const answered = event.counter > 0 && !event.killed;
  const counter: BlowOf = { from: 'right', target: left, damage: event.counter, critical: combat.counterCritical ?? null };
  return { left, right, blows: answered ? [attack, blow(counter, lookup)] : [attack] };
}
