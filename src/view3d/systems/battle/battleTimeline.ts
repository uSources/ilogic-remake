/**
 * El orden de la escena de combate (puro, sin three.js): que pasa y cuanto se espera, como pasos
 * (datos) que cumple engine/battle/battleView.ts uno tras otro. Se abre mientras entran las escuadras;
 * en cada golpe, la camara de quien dispara se adelanta, salen sus disparos con su arma (battleFire.ts,
 * weapons.ts), llega el golpe (con un critico, todo se para un instante) y reaccionan las figuras de
 * quien lo recibe; entre golpes, una pausa; al final se queda quieta un momento y se cierra.
 */
import type { SoundName } from '../../../audio/sounds';
import type { BattleBlow, BattleFighter, BattleHalf, BattleScript } from '../../ports/battle';
import { blowReactions, volleyOf, type BlowReactions, type FigureShape, type Shot } from './battleFire';
import { halfViewOf, riseBetween } from './battleShots';
import { volleyEffects, type VolleyEffects } from './shotEffects';
import { weaponOf, type Weapon } from './weapons';

export type BattleStep =
  /** Se abre desde el centro mientras las dos escuadras entran a su sitio (battleShots.ts); ya abierta, tapa el tablero. */
  | { kind: 'open'; seconds: number }
  | { kind: 'wait'; seconds: number }
  /** La camara de esa mitad se adelanta hacia el enemigo o vuelve (halfCamera.ts); no se espera. */
  | { kind: 'lean'; half: BattleHalf; isLeaning: boolean }
  /**
   * Los disparos de un lado con su arma: cada bala sale (por donde diga su arma: bulletFlight.ts), pasa
   * a la otra mitad y llega a su objetivo, con lo que se ve en la boca y al llegar (`effects`:
   * shotEffects.ts). `rise`: lo que sube de una escuadra a la otra (las que vuelan van altas); si el
   * objetivo vuela (`missesInAir`), las que fallan revientan en el aire. Cada sonido, cuando se ve:
   * el disparo al salir de la boca y `landingSound` (el golpe o el fallo) al llegar cada bala.
   */
  | VolleyStep
  /** Ya han llegado los disparos a esa mitad (y ha sonado cada uno al llegar): sale el daño y su camara lo recibe. */
  | { kind: 'hit'; half: BattleHalf; blow: BattleBlow }
  /** Todo se para un instante (un critico), menos la camara, que tiembla. */
  | { kind: 'freeze'; seconds: number }
  /** Baja la vida de esa mitad y reaccionan sus figuras: caen unas y se sacude la tocada que aguanta. */
  | { kind: 'react'; half: BattleHalf; blow: BattleBlow; reactions: BlowReactions }
  /** Se cierra y vuelve el tablero. */
  | { kind: 'close'; seconds: number };

export interface VolleyStep {
  readonly kind: 'volley';
  readonly from: BattleHalf;
  readonly shots: readonly Shot[];
  readonly weapon: Weapon;
  readonly rise: number;
  readonly missesInAir: boolean;
  readonly effects: VolleyEffects;
  /** Lo que suena al llegar cada bala que se oye (`Shot.isHeard`): el golpe segun a quien le da o el fallo. */
  readonly landingSound: SoundName;
}

export type BattleStepKind = BattleStep['kind'];
export type BattleStepOf<K extends BattleStepKind> = Extract<BattleStep, { kind: K }>;

/**
 * Lo que dura cada momento, en segundos: abrirse, el respiro tras entrar, la pausa entre golpes, la
 * parada de un critico, lo quieta que se queda al final y cerrarse (lo que tarda cada bala, su arma).
 */
const TIMES = { open: 0.35, settle: 0.2, between: 0.4, critStop: 0.2, hold: 0.6, close: 0.3 };

/** La otra mitad. */
export const otherHalf = (half: BattleHalf): BattleHalf => (half === 'left' ? 'right' : 'left');

/** Cuantas figuras le quedan vivas a cada mitad. */
type AliveCounts = Readonly<Record<BattleHalf, number>>;

/** Cada mitad: quien pelea y como son sus figuras (como las mide el motor). */
type Sides = Readonly<Record<BattleHalf, { readonly fighter: BattleFighter; readonly shape: FigureShape }>>;

/** Los pasos de la escena de ese guion, con figuras de esa forma en cada mitad (como las mide el motor). */
export function battleSteps(script: BattleScript, shapes: Readonly<Record<BattleHalf, FigureShape>>): BattleStep[] {
  const steps: BattleStep[] = [{ kind: 'open', seconds: TIMES.open }, wait(TIMES.settle)];
  const sides: Sides = { left: { fighter: script.left, shape: shapes.left }, right: { fighter: script.right, shape: shapes.right } };
  let alive: AliveCounts = { left: script.left.figures, right: script.right.figures };
  for (const blow of script.blows) {
    steps.push(...blowSteps(blow, alive, sides), wait(TIMES.between));
    alive = { ...alive, [otherHalf(blow.from)]: blow.figuresAfter };
  }
  steps.push(wait(TIMES.hold), { kind: 'close', seconds: TIMES.close });
  return steps;
}

/** Un golpe: la camara de quien dispara se adelanta mientras salen sus disparos; llega, se para si es critico y reaccionan las que lo reciben. */
function blowSteps(blow: BattleBlow, alive: AliveCounts, sides: Sides): BattleStep[] {
  const target = otherHalf(blow.from);
  const criticalStop: BattleStep[] = blow.critical ? [{ kind: 'freeze', seconds: TIMES.critStop }] : [];
  return [
    { kind: 'lean', half: blow.from, isLeaning: true },
    volleyStep(blow, alive, sides),
    { kind: 'lean', half: blow.from, isLeaning: false },
    { kind: 'hit', half: target, blow },
    ...criticalStop,
    { kind: 'react', half: target, blow, reactions: blowReactions(blow, alive[target]) },
  ];
}

/** Los disparos de un golpe, con el arma de quien dispara, desde su altura hasta la de su objetivo. */
function volleyStep(blow: BattleBlow, alive: AliveCounts, sides: Sides): VolleyStep {
  const target = otherHalf(blow.from);
  const shooter = sides[blow.from];
  const receiver = sides[target];
  const weapon = weaponOf(shooter.fighter.weapon);
  const shooters = { alive: alive[blow.from], shape: shooter.shape, burst: weapon.burst };
  const shots = volleyOf(blow, shooters, { alive: alive[target], shape: receiver.shape });
  const [from, to] = [halfViewOf(shooter.fighter.flies), halfViewOf(receiver.fighter.flies)];
  const effects = volleyEffects(weapon, to.inAir);
  const rise = riseBetween(from, to);
  return { kind: 'volley', from: blow.from, shots, weapon, rise, missesInAir: to.inAir, effects, landingSound: blow.hitSound };
}

const wait = (seconds: number): BattleStep => ({ kind: 'wait', seconds });
