/**
 * Como se filma la escena de combate sobre el mapa de verdad (puro, sin three.js): donde se pone la
 * escuadra de cada unidad en su casilla y desde donde la mira la camara de su mitad. Las dos camaras
 * miran de lado a la linea que va del atacante a quien recibe, asi que en las dos el atacante dispara
 * hacia la derecha de la pantalla y quien recibe, hacia la izquierda.
 */
import type { CameraPose, Point3 } from '../../ports/camera';

/**
 * La escuadra: filas de cuatro a lo largo de la linea del ataque (asi, vista de lado, no se tapan), una
 * detras de otra hacia la camara y corridas media figura una si y otra no; algo echada hacia atras, para
 * que quede hueco con la del enemigo si esta al lado. Dentro de su casilla.
 */
const SQUAD = { columns: 4, spacing: 0.17, rowSpacing: 0.16, rowShift: 0.085, back: 0.12 };

/** Una figura de la escuadra: su sitio en el suelo y hacia donde mira (radianes; 0: hacia +z). */
export interface SquadSlot {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

/** Hacia donde queda `to` desde `from`, en el suelo (de largo 1; si estan en el mismo sitio, hacia +x). */
function groundDirection(from: Point3, to: Point3): { x: number; z: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  return length > 0 ? { x: dx / length, z: dz / length } : { x: 1, z: 0 };
}

/**
 * Donde va cada una de las `count` figuras de la unidad que esta en `own` y mira a `enemy`, con la camara
 * hacia `toCamera` (en el suelo): la primera fila, la mas cerca de ella (las que caen son las ultimas).
 */
export function squadSlots(count: number, own: Point3, enemy: Point3, toCamera: { x: number; z: number }): SquadSlot[] {
  const forward = groundDirection(own, enemy);
  const heading = Math.atan2(forward.x, forward.z);
  const rows = Math.ceil(count / SQUAD.columns);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / SQUAD.columns);
    const inRow = Math.min(count - row * SQUAD.columns, SQUAD.columns);
    const along = ((index % SQUAD.columns) - (inRow - 1) / 2) * SQUAD.spacing + (row % 2) * SQUAD.rowShift - SQUAD.back;
    const nearer = ((rows - 1) / 2 - row) * SQUAD.rowSpacing;
    return {
      x: own.x + forward.x * along + toCamera.x * nearer,
      z: own.z + forward.z * along + toCamera.z * nearer,
      heading,
    };
  });
}

/** Lo que sale la escuadra de una casilla con edificio, hacia la camara: delante de el, no dentro. */
const IN_FRONT = 0.5;

/** Hacia donde queda la camara desde la linea del ataque, en el suelo (a la izquierda del ataque; desde el otro lado, a su derecha). */
export function cameraSide(line: { attacker: Point3; target: Point3 }, otherSide: boolean): { x: number; z: number } {
  const attack = groundDirection(line.attacker, line.target);
  return otherSide ? { x: attack.z, z: -attack.x } : { x: -attack.z, z: attack.x };
}

/** El sitio de la escuadra de la unidad que esta en `spot` encima de un edificio: delante de el, del lado de la camara. */
export function inFrontOf(spot: Point3, line: { attacker: Point3; target: Point3 }, otherSide: boolean): Point3 {
  const toward = cameraSide(line, otherSide);
  return { x: spot.x + toward.x * IN_FRONT, y: spot.y, z: spot.z + toward.z * IN_FRONT };
}

/** La camara de cada mitad: baja, de lado, y se acerca despacio mientras dura la escena. */
export const HALF_CAMERA = {
  /** Las inclinaciones que se prueban, de la mas baja a la mas alta, hasta una que no tape nada. */
  pitches: [0.2, 0.42, 0.7],
  /** De donde empieza y a donde llega acercandose (casillas). */
  farDistance: 2.5,
  nearDistance: 1.9,
  /** Lo que se acerca de golpe al recibir (por 1 de `punch`). */
  punchDistance: 0.4,
  /** A que altura del suelo se mira y cuanto se adelanta el punto mirado hacia el enemigo (con `lean` 0 y 1). */
  lookHeight: 0.3,
  lookAhead: 0.05,
  leanAhead: 0.55,
} as const;

/** Como esta ahora la camara de una mitad: lo cerca (0: lejos; 1: cerca), lo que mira hacia el enemigo y el golpe que acaba de recibir. */
export interface HalfFraming {
  readonly closeness: number;
  readonly lean: number;
  readonly punch: number;
  readonly pitch: number;
  /** Mira desde el otro lado de la linea (cuando el de siempre cae fuera del mapa o esta tapado): el ataque va hacia la izquierda. */
  readonly otherSide: boolean;
}

/**
 * La pose de la camara de la mitad de la unidad que esta en `own`: mira a su escuadra (algo adelantada
 * hacia `enemy`), de lado a la linea de `attacker` a `target`, con la direccion del ataque a la derecha.
 */
export function halfPose(own: Point3, enemy: Point3, line: { attacker: Point3; target: Point3 }, framing: HalfFraming): CameraPose {
  const toward = groundDirection(own, enemy);
  const ahead = HALF_CAMERA.lookAhead + framing.lean * HALF_CAMERA.leanAhead;
  const attack = groundDirection(line.attacker, line.target);
  const distance =
    HALF_CAMERA.farDistance +
    (HALF_CAMERA.nearDistance - HALF_CAMERA.farDistance) * framing.closeness -
    framing.punch * HALF_CAMERA.punchDistance;
  return {
    target: { x: own.x + toward.x * ahead, y: own.y + HALF_CAMERA.lookHeight, z: own.z + toward.z * ahead },
    distance,
    // De lado: la derecha de la pantalla es la direccion del atacante a quien recibe (desde el otro lado, la izquierda).
    yaw: Math.atan2(-attack.z, attack.x) + (framing.otherSide ? Math.PI : 0),
    pitch: framing.pitch,
  };
}
