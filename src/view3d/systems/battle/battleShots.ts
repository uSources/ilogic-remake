/**
 * Como se filma la escena de combate (puro, sin three.js): donde se pone cada figura de la escuadra en
 * su escenario y desde donde la mira la camara de su mitad. Cada escenario tiene su escuadra en el
 * centro, mirando hacia el enemigo (+x a la izquierda de la pantalla, -x a la derecha); la camara la
 * mira en tres cuartos, desde delante y algo hacia donde mira, baja, para que se le vean las caras.
 */
import type { BattleHalf } from '../../ports/battle';
import type { CameraPose } from '../../ports/camera';

/** Una figura de la escuadra: su sitio en el suelo de su escenario (x hacia el enemigo, z hacia la camara). */
export interface SquadSlot {
  readonly x: number;
  readonly z: number;
}

/**
 * La escuadra: filas de cuatro a lo largo de la linea del ataque (asi no se tapan), una detras de otra
 * hacia el fondo y corridas media figura una si y otra no. La primera fila, la de delante (caen las de
 * atras). Las distancias, por lo que mide la figura por el suelo (un soldado, menos que un tanque).
 */
const SQUAD = { columns: 4, gap: 1.15, rowGap: 1.05, rowShift: 0.5 };

/** Donde va cada una de las `count` figuras de una escuadra de figuras de `size`, mirando hacia `facing` (1: +x). */
export function squadSlots(count: number, size: number, facing: 1 | -1): SquadSlot[] {
  const rows = Math.ceil(count / SQUAD.columns);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / SQUAD.columns);
    const inRow = Math.min(count - row * SQUAD.columns, SQUAD.columns);
    const along = ((index % SQUAD.columns) - (inRow - 1) / 2 + (row % 2) * SQUAD.rowShift) * SQUAD.gap * size;
    const back = (row - (rows - 1) / 2) * SQUAD.rowGap * size;
    return { x: along * facing, z: -back };
  });
}

/** Lo que ocupa una escuadra por el suelo (de punta a punta), para encuadrarla. */
export function squadWidth(slots: readonly SquadSlot[], size: number): number {
  if (slots.length === 0) return size;
  const xs = slots.map((slot) => slot.x);
  return Math.max(...xs) - Math.min(...xs) + size;
}

/** La camara de cada mitad. */
export const HALF_CAMERA = {
  /** Lo que gira desde delante hacia donde mira la escuadra (radianes): tres cuartos. */
  turn: 0.5,
  /** Lo que gira mas mientras dura la escena (un paseo lento). */
  drift: 0.12,
  pitch: 0.13,
  /** La distancia por cada casilla de ancho de la escuadra, y lo que se le suma (de lejos y ya cerca). */
  perWidth: 1.25,
  farExtra: 3.4,
  nearExtra: 2.5,
  /** Lo que se acerca de golpe al recibir (por 1 de `punch`) y al disparar (por 1 de `lean`). */
  punch: 0.9,
  push: 0.5,
  /** A que altura se mira (por lo que mide de alto la figura) y lo que se adelanta el punto mirado hacia el enemigo al disparar. */
  lookHeight: 1.5,
  leanAhead: 0.8,
} as const;

/** Como esta ahora la camara de una mitad: lo avanzada que va la escena (0 a 1), lo que mira hacia el enemigo y el golpe que acaba de recibir. */
export interface HalfFraming {
  readonly progress: number;
  readonly lean: number;
  readonly punch: number;
}

/** De que lado mira la escuadra de esa mitad: la de la izquierda, hacia la derecha (+x). */
export const facingOf = (half: BattleHalf): 1 | -1 => (half === 'left' ? 1 : -1);

/** La pose de la camara de una mitad, para una escuadra de `width` de ancho y figuras de `height` de alto. */
export function halfPose(half: BattleHalf, width: number, height: number, framing: HalfFraming): CameraPose {
  const facing = facingOf(half);
  const extra = HALF_CAMERA.farExtra + (HALF_CAMERA.nearExtra - HALF_CAMERA.farExtra) * framing.progress;
  const distance = width * HALF_CAMERA.perWidth + extra - framing.punch * HALF_CAMERA.punch - framing.lean * HALF_CAMERA.push;
  return {
    target: { x: facing * framing.lean * HALF_CAMERA.leanAhead, y: height * HALF_CAMERA.lookHeight, z: 0 },
    distance,
    // yaw 0: la camara delante (en +z); gira hacia donde mira la escuadra, y un poco mas con la escena.
    yaw: facing * (HALF_CAMERA.turn + HALF_CAMERA.drift * framing.progress),
    pitch: HALF_CAMERA.pitch,
  };
}
