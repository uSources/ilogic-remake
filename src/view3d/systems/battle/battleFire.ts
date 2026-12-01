/**
 * Los disparos de la escena de combate (puro, sin three.js): que figuras pierden vida con un golpe y como
 * reacciona cada una, que disparo va a cual, cuando sale y por donde llega cada bala. Cada figura que
 * dispara hace un disparo por ronda, con una bala por boca de su arma (dos, si tiene dos cañones: se ve,
 * pero el daño es el de uno; una ametralladora, una rafaga por boca), y cada disparo va a una figura
 * que pierde vida; si hay mas dañadas que tiradores, otra ronda. Todas las balas van por el carril de
 * su figura (rectas, en arco o cayendo, segun el arma: bulletFlight.ts): la escuadra forma al
 * tresbolillo (battleShots.ts) y ninguna tiene a otra en su carril. Lo dibuja engine/battle/battleView.ts.
 */
import type { BattleBlow } from '../../ports/battle';
import type { Point3 } from '../../ports/camera';
import { LIFE_PER_FIGURE } from './battleScript';
import type { SquadSlot } from './battleShots';

/** Un punto de una figura por el suelo, desde su sitio, quieta y mirando al enemigo: lo que queda por delante y hacia la camara (+z). */
export interface GroundOffset {
  readonly ahead: number;
  readonly aside: number;
}

/**
 * Lo que ocupa una figura por el suelo, quieta y mirando al enemigo: una caja con su centro desde el
 * sitio de la figura (un cañon largo la alarga hacia delante) y la mitad de su largo (en x) y de su ancho (en z).
 */
export interface Footprint extends GroundOffset {
  readonly halfLength: number;
  readonly halfWidth: number;
}

/** De abajo arriba, donde empieza y acaba el modelo de una figura (casillas sobre el suelo de su escuadra: los aviones vuelan). */
export interface Stature {
  readonly bottom: number;
  readonly top: number;
}

/**
 * Como es una figura, quieta y mirando al enemigo: lo que ocupa por el suelo, de abajo arriba y donde
 * tiene las bocas del arma (dos, si tiene dos cañones; de cada una sale una bala).
 */
export interface FigureShape {
  readonly footprint: Footprint;
  readonly stature: Stature;
  readonly muzzles: readonly GroundOffset[];
}

/** Un lado de un golpe, para sus disparos: cuantas figuras le quedan vivas y como es cada una. */
export interface VolleySide {
  readonly alive: number;
  readonly shape: FigureShape;
}

/** El lado que dispara: ademas, las balas seguidas que suelta cada boca en cada disparo (su arma: weapons.ts). */
export interface Gunners extends VolleySide {
  readonly burst: number;
}

/** Como acaba un disparo: en el suelo delante de su objetivo (el golpe falla), en el objetivo o en el objetivo con un critico. */
export type Impact = 'miss' | 'hit' | 'critical';

/** Un disparo de un golpe: quien dispara y a quien va (indices en el orden de las vivas), en que ronda y cuando, como acaba y si suena, y sus balas. */
export interface Shot {
  readonly shooter: number;
  readonly target: number;
  readonly round: number;
  /** Cuando sale, en segundos desde que empieza el golpe. */
  readonly at: number;
  readonly impact: Impact;
  /** Si suena: el de la primera figura de cada ronda suena por todos (una descarga, no diez disparos encima). */
  readonly isHeard: boolean;
  readonly bullets: readonly Bullet[];
}

/** Una bala de un disparo: de que boca sale, cuanto despues de la primera y lo que se aparta del centro de su objetivo al llegar. */
export interface Bullet {
  readonly barrel: number;
  /** Segundos despues de la primera bala de la primera boca (pa-pam; ra-ta-ta). */
  readonly delay: number;
  /** Hacia la camara (+z): las de varias bocas no llegan una encima de otra. */
  readonly aside: number;
}

/** Como reaccionan al golpe las figuras que lo reciben (indices en el orden de las vivas): las que caen y la tocada que aguanta y se sacude. */
export interface BlowReactions {
  readonly falling: readonly number[];
  readonly flinching: readonly number[];
}

/**
 * Cuando sale cada disparo, en segundos: de una figura a la siguiente de la ronda, de una ronda a la
 * siguiente, de una boca a la siguiente de la misma figura y de una bala a la siguiente de una rafaga.
 */
const VOLLEY = { between: 0.08, round: 0.5, barrel: 0.07, burst: 0.06 };
/**
 * Lo que se apartan a lo ancho las balas de varias bocas al llegar, de la primera a la ultima (por lo
 * ancha que es la figura): menos que el hueco que deja la escuadra a cada lado de la figura (un cuarto
 * de su ancho, battleShots.ts), para que ninguna entre en el carril de al lado.
 */
const ARRIVAL_SPREAD = 0.4;

/** Los indices de `start` a `end` (sin el). */
const indicesBetween = (start: number, end: number): number[] =>
  Array.from({ length: Math.max(end - start, 0) }, (_, index) => start + index);

/** Las figuras (indices en el orden de las `aliveCount` vivas) que pierden vida con el golpe: las que caen y la que queda tocada. */
export function damagedFigures(blow: BattleBlow, aliveCount: number): number[] {
  if (blow.damage <= 0) return [];
  return indicesBetween(Math.min(Math.floor(blow.lifeAfter / LIFE_PER_FIGURE), aliveCount), aliveCount);
}

/** Como reaccionan al golpe: caen las que pasan de las figuras que le quedan; de las dañadas, la que aguanta se sacude. */
export function blowReactions(blow: BattleBlow, aliveCount: number): BlowReactions {
  return {
    falling: indicesBetween(blow.figuresAfter, aliveCount),
    flinching: damagedFigures(blow, aliveCount).filter((figure) => figure < blow.figuresAfter),
  };
}

/**
 * Los disparos de un golpe: uno por tirador en cada ronda y tantas rondas como hagan falta para que
 * cada dañada reciba el suyo. En la primera disparan todos (los que sobran se reparten entre las
 * dañadas); en las siguientes, solo los que hacen falta. Si falla (ninguna dañada), cada tirador el
 * suyo, repartidos entre las vivas.
 */
export function volleyOf(blow: BattleBlow, shooter: Gunners, target: VolleySide): Shot[] {
  if (shooter.alive <= 0 || target.alive <= 0) return [];
  const damaged = damagedFigures(blow, target.alive);
  const impact = impactOf(blow, damaged.length > 0);
  const aimedAt = damaged.length > 0 ? damaged : indicesBetween(0, target.alive);
  const bullets = bulletsOf(shooter, target.shape);
  return Array.from({ length: Math.max(shooter.alive, damaged.length) }, (_, index) => {
    const figure = index % shooter.alive;
    const round = Math.floor(index / shooter.alive);
    const at = round * VOLLEY.round + figure * VOLLEY.between;
    return { shooter: figure, target: aimedAt[index % aimedAt.length]!, round, at, impact, isHeard: figure === 0, bullets };
  });
}

/** Como acaban los disparos de un golpe: si no daña a nadie, fallan. */
function impactOf(blow: BattleBlow, hurts: boolean): Impact {
  if (!hurts) return 'miss';
  return blow.critical ? 'critical' : 'hit';
}

/**
 * Las balas de cada disparo: por cada boca del arma, una (o su rafaga, una tras otra por el mismo
 * sitio), y al llegar, las de cada boca repartidas a lo ancho de su objetivo.
 */
function bulletsOf(shooter: Gunners, target: FigureShape): Bullet[] {
  const count = shooter.shape.muzzles.length;
  return shooter.shape.muzzles.flatMap((_, barrel) =>
    indicesBetween(0, shooter.burst).map((round) => ({
      barrel,
      delay: barrel * VOLLEY.barrel + round * VOLLEY.burst,
      aside: spreadOf(barrel, count) * ARRIVAL_SPREAD * target.footprint.halfWidth,
    })),
  );
}

/** Donde va la `index` de `count` cosas repartidas a lo ancho: de 0.5 (la primera, hacia la camara) a -0.5 (la ultima); una sola, en el centro. */
const spreadOf = (index: number, count: number): number => (count > 1 ? 0.5 - index / (count - 1) : 0);

/** La cara de delante de la caja de una figura (la que mira al enemigo), en su linea. */
export function frontOf(slot: SquadSlot, footprint: Footprint, facing: 1 | -1): SquadSlot {
  return { x: slot.x + facing * (footprint.ahead + footprint.halfLength), z: slot.z };
}

/** A que altura da lo que llega a una figura: a esa parte de su modelo, de abajo arriba. */
const HIT_HEIGHT = 0.45;
/** Donde revienta lo que falla a una que vuela: por delante de ella y por encima de donde le daria (por lo que mide). */
const AIR_MISS = { ahead: 0.35, up: 0.5 };

const heightOf = ({ stature }: FigureShape): number => stature.top - stature.bottom;
const hitHeightOf = (shape: FigureShape): number => shape.stature.bottom + HIT_HEIGHT * heightOf(shape);

/**
 * Hacia donde va lo que llega a la figura de `slot` por su carril (apartado `aside` hacia la camara):
 * a esa altura de su modelo (lo que toca de verdad lo busca el motor, con un rayo hacia aqui).
 */
export const aimPoint = (slot: SquadSlot, shape: FigureShape, aside: number): Point3 => ({
  x: slot.x,
  y: hitHeightOf(shape),
  z: slot.z + aside,
});

/**
 * Donde acaba lo que falla a la figura de `slot` (de una escuadra que mira hacia `facing`), por su
 * carril: en el suelo delante de ella o, si esta en el aire, reventando por delante y por encima.
 */
export function missPoint(slot: SquadSlot, shape: FigureShape, facing: 1 | -1, aside: number, inAir: boolean): Point3 {
  const { footprint } = shape;
  const front = frontOf({ x: slot.x, z: slot.z + aside }, footprint, facing);
  const ground = { x: front.x + facing * footprint.halfLength, y: 0, z: front.z };
  if (!inAir) return ground;
  const height = heightOf(shape);
  return { x: ground.x + facing * AIR_MISS.ahead * height, y: hitHeightOf(shape) + AIR_MISS.up * height, z: ground.z };
}
