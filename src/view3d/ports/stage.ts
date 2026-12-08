/**
 * Lo que los sucesos animados (systems/events) piden al motor: leer como esta una pieza, moverla y
 * poner efectos en un sitio. Los sitios son datos (`Spot`: la boca o los pies de una pieza, una
 * casilla), no puntos del mundo: el motor los convierte (engine/fx/spots.ts). Lo implementa el motor
 * (engine/fx/) y los tests, con puertos falsos (docs/PLAN-VISTA3D.md, "Los puertos").
 */
import type { SoundName } from '../../audio/sounds';
import type { MovementMotion } from '../../core/content';
import type { Pos } from '../../core/model';

/**
 * Las clases de bocanada (humo y polvo): el motor dice como se ve cada una (particles.ts, PUFFS). La
 * estela de un cohete (`trail`) y el estallido del antiaereo (`flak`), de la escena de combate.
 */
export type PuffKind = 'smoke' | 'darkSmoke' | 'dust' | 'gunSmoke' | 'trail' | 'flak';

/** Un sitio del tablero donde sale un efecto. */
export type Spot =
  /** De donde sale (y a donde llega) un disparo: el cuerpo de la pieza, algo por encima. */
  | { kind: 'muzzle'; uid: number }
  /** El suelo bajo la pieza. */
  | { kind: 'feet'; uid: number }
  /** El suelo de una casilla, `lift` casillas por encima. */
  | { kind: 'tile'; pos: Pos; lift: number };

/** Lo que se sabe de la pieza de una unidad al ir a animarla. */
export interface ShownPiece {
  /** La clase de unidad (id de units.json): su disparo, su motor y su caida. */
  readonly unitType: string;
  /** Como se mueve (movements.json, "motion"): su paso, su disparo y si deja restos. */
  readonly motion: MovementMotion;
  /** La niebla no la tapa: lo que no se ve no se anima (no se delata). */
  readonly isVisible: boolean;
}

export interface PieceLookup {
  /** La pieza de esa unidad tal como esta ahora (null: no hay pieza). */
  pieceOf(uid: number): ShownPiece | null;
  /** Distancia en el mundo (casillas) de la boca de una pieza a la de otra: de lejos se dispara en arco. */
  shotDistance(shooter: number, target: number): number;
}

/** Las animaciones de su modelo que se piden por nombre (el resto, como 'fire', las pone el motor). */
export type PieceClip = 'drive' | 'idle';

/** Mover las piezas. Si no hay pieza de esa unidad, no se hace nada. */
export interface PieceStage {
  playClip(uid: number, clip: PieceClip): void;
  /** Un paso de una casilla a la de al lado, girando hacia alli y dejando huella. */
  walk(uid: number, from: Pos, to: Pos): Promise<void>;
  /** Gira la torreta (o la pieza entera) hacia otra pieza. */
  aim(uid: number, target: number): Promise<void>;
  /** El golpe de vuelta al disparar. */
  recoil(uid: number): Promise<void>;
  /** La sacudida al recibir un golpe. */
  shake(uid: number): Promise<void>;
  /** Enseña esa vida en la chapa de la unidad, sin animar. */
  showLife(uid: number, life: number): void;
  /** La vida de la unidad baja de `from` a `to`: su porcentaje cuenta hacia abajo y sus tramos se vacian. */
  drainLife(uid: number, from: number, to: number): Promise<void>;
  /** Dos saltitos en su sitio. */
  hop(uid: number): Promise<void>;
  /** Desaparece de golpe (dentro de su explosion): un vehiculo o avion deja sus restos quemados en el suelo. */
  fall(uid: number, leavesWreck: boolean): Promise<void>;
}

/** Efectos de un momento en un sitio del tablero. */
export interface EffectStage {
  /** En arco si `isArc` (artilleria, misiles). */
  projectile(from: Spot, to: Spot, isArc: boolean): Promise<void>;
  sparks(at: Spot, power: number): Promise<void>;
  /** Un texto que sube y se desvanece. */
  text(at: Spot, text: string, color: string): Promise<void>;
  puff(kind: PuffKind, at: Spot, count: number): void;
  /** Una explosion en `at` cuyos cascotes caen hasta `ground`; `size` 1 es la de un vehiculo. */
  explosion(at: Spot, ground: Spot, size: number): Promise<void>;
  /** Una mancha quemada en el suelo. */
  scorch(at: Spot): void;
  /** La caja de suministros cae en paracaidas en esa casilla y se abre (sale de ella el refuerzo de un sector). */
  supplyDrop(at: Pos): Promise<void>;
}

/**
 * Pedir que suene un efecto del tablero desde un sitio (`at`): suena a ese lado del oyente y mas flojo
 * lejos (src/audio/spatial.ts). Sin sitio, como la interfaz. Lo implementa el motor
 * (engine/fx/soundStage.ts), que convierte el sitio en un punto del mundo.
 */
export interface SoundStage {
  play(sound: SoundName, at?: Spot): void;
}
