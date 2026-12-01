/**
 * Como se filma la escena de combate (puro, sin three.js): donde se pone cada figura de la escuadra en
 * su escenario y desde donde la mira la camara de su mitad. Cada escenario tiene su escuadra en el
 * centro, mirando hacia el enemigo (+x a la izquierda de la pantalla, -x a la derecha); la camara la
 * mira en tres cuartos, desde delante y algo hacia donde mira: a las de tierra, desde arriba y baja,
 * para que se le vean las caras; a las que vuelan, altas y desde abajo, con el cielo detras.
 */
import type { BattleHalf } from '../../ports/battle';
import type { CameraPose } from '../../ports/camera';
import type { FigureShape } from './battleFire';
import { FULL_SQUAD } from './battleScript';

/** Una curva de 0 a 1 que arranca y frena suave (lo que se ha hecho de algo, de 0 a 1). */
export const smoothStep = (progress: number): number => progress * progress * (3 - 2 * progress);

/** Una figura de la escuadra: su sitio en el suelo de su escenario (x hacia el enemigo, z hacia la camara). */
export interface SquadSlot {
  readonly x: number;
  readonly z: number;
}

/**
 * La escuadra: dos filas de cara al enemigo, al tresbolillo. Cada figura va en su carril (una franja
 * del suelo a lo largo de la linea del ataque), una si y otra no en la fila de delante y en la de
 * detras: asi ninguna tiene a otra delante y todas disparan rectas. Los carriles van lo justo de
 * juntos para que la bala de uno pase al lado de las figuras de los de al lado (que, por eso, van en
 * la otra fila: si no, se pisarian). Lo que se aparta la bala (por lo ancha que es la figura) y lo que
 * queda entre una fila y la otra (por lo larga que es).
 */
const SQUAD = { laneClearance: 0.25, rankGap: 0.15 };

/** Lo que va de un carril al de al lado y de la fila de delante a la de detras, para figuras de esa forma. */
export function squadSpacing(shape: FigureShape): { lane: number; rank: number } {
  const { footprint, muzzles } = shape;
  const widestMuzzle = Math.max(0, ...muzzles.map((muzzle) => Math.abs(muzzle.aside)));
  return {
    lane: footprint.halfWidth * (1 + SQUAD.laneClearance) + Math.abs(footprint.aside) + widestMuzzle,
    rank: footprint.halfLength * 2 * (1 + SQUAD.rankGap),
  };
}

/** Donde va cada una de las `count` figuras de una escuadra de figuras de esa forma, mirando hacia `facing` (1: +x). La primera, la mas cerca de la camara (caen las del fondo). */
export function squadSlots(count: number, shape: FigureShape, facing: 1 | -1): SquadSlot[] {
  const { lane, rank } = squadSpacing(shape);
  const ranks = Math.min(count, 2);
  return Array.from({ length: count }, (_, index) => {
    const isBehind = index % 2 === 1;
    const along = (ranks - 1) * (isBehind ? -rank / 2 : rank / 2);
    return { x: along * facing, z: ((count - 1) / 2 - index) * lane };
  });
}

/**
 * Lo que encuadra siempre la camara de cada mitad, de lado a lado: una escuadra entera de la unidad
 * mas ancha (10 cazas, que miden 7,2 vistos por la camara, `squadWidth`). Es igual en todas las
 * escenas, tenga la escuadra las figuras que tenga y sea de lo que sea: cada unidad se ve a su tamaño
 * frente a las demas (un soldado, mas pequeño que un tanque) y, si le quedan pocas, se ven pocas, con
 * sitio vacio alrededor. Si llega una unidad mas ancha, se sube.
 */
export const FRAME_WIDTH = 7.3;

/**
 * Lo que va lo que se dispara desde una figura hasta salir del cuadro, y lo que viene lo que le llega
 * desde fuera (casillas, algo mas que lo que encuadra la camara: `FRAME_WIDTH`).
 */
export const OFF_FRAME = 9;

/** De donde sale una figura al entrar (detras de su sitio, en su carril) y cuanto espera para echar a andar (segundos). */
export interface SlotEntrance {
  readonly from: SquadSlot;
  readonly delay: number;
}

/**
 * La entrada de la escuadra al abrirse la escena: cada figura llega a su sitio por su carril, desde
 * detras (lejos del enemigo) y frenando. Echan a andar de la mas cercana a la camara a la del fondo y
 * las de la fila de detras un poco despues que las de al lado de delante: asi van siempre detras de
 * ellas y nunca se pisan. Lo lejos que salen, por lo ancho que encuadra la camara (que entren desde el
 * borde); los tiempos, en segundos.
 */
const ENTRANCE = { reach: 1, extra: 2, stagger: 0.04, rankDelay: 0.1, walk: 0.7 };

/** Como entra cada figura de la escuadra (en el orden de `slots`), que mira hacia `facing`. */
export function squadEntrance(slots: readonly SquadSlot[], facing: 1 | -1): SlotEntrance[] {
  const distance = FRAME_WIDTH * ENTRANCE.reach + ENTRANCE.extra;
  const front = Math.max(...slots.map((slot) => facing * slot.x));
  return slots.map((slot, index) => ({
    from: { x: slot.x - facing * distance, z: slot.z },
    delay: index * ENTRANCE.stagger + (facing * slot.x < front ? ENTRANCE.rankDelay : 0),
  }));
}

/** Lo que dura la entrada entera, hasta que llega la ultima. */
export const entranceSeconds = (entrances: readonly SlotEntrance[]): number =>
  Math.max(0, ...entrances.map((entrance) => entrance.delay)) + ENTRANCE.walk;

/** Donde va una figura `elapsed` segundos despues de empezar la entrada (frenando al llegar) y si ya esta en su sitio, `slot`. */
export function enteringAt(slot: SquadSlot, entrance: SlotEntrance, elapsed: number): { at: SquadSlot; arrived: boolean } {
  const progress = Math.max((elapsed - entrance.delay) / ENTRANCE.walk, 0);
  if (progress >= 1) return { at: slot, arrived: true };
  const braking = 1 - (1 - progress) ** 3;
  return { at: { x: entrance.from.x + (slot.x - entrance.from.x) * braking, z: slot.z }, arrived: false };
}

/** La camara de cada mitad. */
export const HALF_CAMERA = {
  /** Lo que gira desde delante hacia donde mira la escuadra (radianes): tres cuartos. */
  turn: 0.785,
  /** Lo que gira mas mientras dura la escena (un paseo lento); lo que mira hacia abajo, el de su escuadra (`HalfView`). */
  drift: 0.06,
  /** La distancia por cada casilla de ancho de lo que encuadra (`FRAME_WIDTH`), y lo que se le suma (de lejos y ya cerca). */
  perWidth: 2.3,
  farExtra: 6.5,
  nearExtra: 4.8,
  /** Lo que se acerca de golpe al recibir (por 1 de `punch`) y al disparar (por 1 de `lean`). */
  punch: 1.6,
  push: 0.9,
  /** A que altura se mira (por lo que mide de alto la figura) y lo que se adelanta el punto mirado hacia el enemigo al disparar. */
  lookHeight: 0.4,
  leanAhead: 0.8,
} as const;

/**
 * Lo que ocupa una escuadra de lado a lado vista desde la camara de su mitad (de punta a punta, con lo
 * que mide una figura): la camara la mira en tres cuartos, asi que cuentan lo largo y lo hondo.
 */
export function squadWidth(slots: readonly SquadSlot[], size: number, facing: 1 | -1): number {
  if (slots.length === 0) return size;
  const yaw = facing * HALF_CAMERA.turn;
  const across = slots.map((slot) => slot.x * Math.cos(yaw) - slot.z * Math.sin(yaw));
  return Math.max(...across) - Math.min(...across) + size;
}

/** El suelo que ocupa una escuadra: de ancho (como lo ve la camara) y de fondo (por z). */
export interface SquadGround {
  readonly width: number;
  readonly depth: number;
}

/**
 * El suelo de una escuadra entera de figuras de esa forma (y `size` de grandes), que el escenario deja
 * sin decorado: el mismo hueco tenga las figuras que tenga, asi que las que faltan se notan.
 */
export function fullSquadGround(shape: FigureShape, size: number, facing: 1 | -1): SquadGround {
  const slots = squadSlots(FULL_SQUAD, shape, facing);
  const deepest = Math.max(...slots.map((slot) => Math.abs(slot.z)));
  return { width: squadWidth(slots, size, facing), depth: deepest * 2 + size };
}

/**
 * Desde donde se filma una escuadra: a que altura va (casillas sobre su suelo), lo que mira hacia
 * abajo la camara (radianes; negativo, hacia arriba) y si esta en el aire (lo que le falla revienta
 * alli, no en el suelo). Las de tierra, en su suelo y desde arriba (se ve su terreno); las que vuelan,
 * altas y desde abajo: con el cielo detras, lo que sueltan (las bombas) sale por abajo del cuadro en
 * vez de caer en su suelo, y lo que les llega desde tierra, desde abajo.
 */
export interface HalfView {
  readonly altitude: number;
  readonly pitch: number;
  readonly inAir: boolean;
}

export const HALF_VIEWS = {
  ground: { altitude: 0, pitch: 0.6, inAir: false },
  sky: { altitude: 6, pitch: -0.32, inAir: true },
} as const satisfies Readonly<Record<string, HalfView>>;

/** Desde donde se filma una escuadra que vuela o no (lo unico que lo decide: la escena, sus disparos y su camara). */
export const halfViewOf = (flies: boolean): HalfView => (flies ? HALF_VIEWS.sky : HALF_VIEWS.ground);

/** Lo que sube lo que va de una escuadra filmada asi (`from`) a otra (`to`): de tierra a un avion, positivo. */
export const riseBetween = (from: HalfView, to: HalfView): number => to.altitude - from.altitude;

/** Como esta ahora la camara de una mitad: lo avanzada que va la escena (0 a 1), lo que mira hacia el enemigo y el golpe que acaba de recibir. */
export interface HalfFraming {
  readonly progress: number;
  readonly lean: number;
  readonly punch: number;
}

/** De que lado mira la escuadra de esa mitad: la de la izquierda, hacia la derecha (+x). */
export const facingOf = (half: BattleHalf): 1 | -1 => (half === 'left' ? 1 : -1);

/** La pose de la camara de una mitad, con figuras de `height` de alto y filmadas asi (`view`): encuadra siempre lo mismo (`FRAME_WIDTH`). */
export function halfPose(half: BattleHalf, height: number, view: HalfView, framing: HalfFraming): CameraPose {
  const facing = facingOf(half);
  const extra = HALF_CAMERA.farExtra + (HALF_CAMERA.nearExtra - HALF_CAMERA.farExtra) * framing.progress;
  const distance = FRAME_WIDTH * HALF_CAMERA.perWidth + extra - framing.punch * HALF_CAMERA.punch - framing.lean * HALF_CAMERA.push;
  return {
    target: { x: facing * framing.lean * HALF_CAMERA.leanAhead, y: view.altitude + height * HALF_CAMERA.lookHeight, z: 0 },
    distance,
    // yaw 0: la camara delante (en +z); gira hacia donde mira la escuadra, y un poco mas con la escena.
    yaw: facing * (HALF_CAMERA.turn + HALF_CAMERA.drift * framing.progress),
    pitch: view.pitch,
  };
}
