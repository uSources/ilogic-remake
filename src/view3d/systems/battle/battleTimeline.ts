/**
 * El orden de la escena de combate (puro, sin three.js): que pasa y cuanto se espera, como pasos
 * (datos) que cumple engine/battle/battleView.ts uno tras otro. Se abre mientras entran las escuadras;
 * en cada golpe, la camara de quien dispara se adelanta, salen sus disparos (battleFire.ts), llega el
 * golpe (con un critico, todo se para un instante) y reaccionan las figuras de quien lo recibe; entre
 * golpes, una pausa; al final se queda quieta un momento y se cierra.
 */
import type { BattleBlow, BattleHalf, BattleScript } from '../../ports/battle';
import { blowReactions, volleyOf, type BlowReactions, type FigureShape, type Shot } from './battleFire';

export type BattleStep =
  /** Se abre desde el centro mientras las dos escuadras entran a su sitio (battleShots.ts); ya abierta, tapa el tablero. */
  | { kind: 'open'; seconds: number }
  | { kind: 'wait'; seconds: number }
  /** La camara de esa mitad se adelanta hacia el enemigo o vuelve (halfCamera.ts); no se espera. */
  | { kind: 'lean'; half: BattleHalf; isLeaning: boolean }
  /** Los disparos de un lado: cada bala sale, tarda `crossing` en pasar a la otra mitad y llega a su objetivo. */
  | { kind: 'volley'; from: BattleHalf; shots: readonly Shot[]; crossing: number }
  /** Llega el golpe a esa mitad: suena, sale el daño y su camara lo recibe. */
  | { kind: 'hit'; half: BattleHalf; blow: BattleBlow }
  /** Todo se para un instante (un critico), menos la camara, que tiembla. */
  | { kind: 'freeze'; seconds: number }
  /** Baja la vida de esa mitad y reaccionan sus figuras: caen unas y se sacude la tocada que aguanta. */
  | { kind: 'react'; half: BattleHalf; blow: BattleBlow; reactions: BlowReactions }
  /** Se cierra y vuelve el tablero. */
  | { kind: 'close'; seconds: number };

export type BattleStepKind = BattleStep['kind'];
export type BattleStepOf<K extends BattleStepKind> = Extract<BattleStep, { kind: K }>;

/**
 * Lo que dura cada momento, en segundos: abrirse, el respiro tras entrar, lo que tarda una bala en
 * pasar de una mitad a la otra, la pausa entre golpes, la parada de un critico, lo quieta que se queda
 * al final y cerrarse.
 */
const TIMES = { open: 0.35, settle: 0.2, crossing: 0.12, between: 0.4, critStop: 0.2, hold: 0.6, close: 0.3 };

/** La otra mitad. */
export const otherHalf = (half: BattleHalf): BattleHalf => (half === 'left' ? 'right' : 'left');

/** Cuantas figuras le quedan vivas a cada mitad. */
type AliveCounts = Readonly<Record<BattleHalf, number>>;

/** Los pasos de la escena de ese guion, con figuras de esa forma en cada mitad (como las mide el motor). */
export function battleSteps(script: BattleScript, shapes: Readonly<Record<BattleHalf, FigureShape>>): BattleStep[] {
  const steps: BattleStep[] = [{ kind: 'open', seconds: TIMES.open }, wait(TIMES.settle)];
  let alive: AliveCounts = { left: script.left.figures, right: script.right.figures };
  for (const blow of script.blows) {
    steps.push(...blowSteps(blow, alive, shapes), wait(TIMES.between));
    alive = { ...alive, [otherHalf(blow.from)]: blow.figuresAfter };
  }
  steps.push(wait(TIMES.hold), { kind: 'close', seconds: TIMES.close });
  return steps;
}

/** Un golpe: la camara de quien dispara se adelanta mientras salen sus disparos; llega, se para si es critico y reaccionan las que lo reciben. */
function blowSteps(blow: BattleBlow, alive: AliveCounts, shapes: Readonly<Record<BattleHalf, FigureShape>>): BattleStep[] {
  const target = otherHalf(blow.from);
  const shooters = { alive: alive[blow.from], shape: shapes[blow.from] };
  const receivers = { alive: alive[target], shape: shapes[target] };
  const criticalStop: BattleStep[] = blow.critical ? [{ kind: 'freeze', seconds: TIMES.critStop }] : [];
  return [
    { kind: 'lean', half: blow.from, isLeaning: true },
    { kind: 'volley', from: blow.from, shots: volleyOf(blow, shooters, receivers), crossing: TIMES.crossing },
    { kind: 'lean', half: blow.from, isLeaning: false },
    { kind: 'hit', half: target, blow },
    ...criticalStop,
    { kind: 'react', half: target, blow, reactions: blowReactions(blow, receivers.alive) },
  ];
}

const wait = (seconds: number): BattleStep => ({ kind: 'wait', seconds });
