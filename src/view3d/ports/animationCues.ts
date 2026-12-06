/**
 * Lo que cuenta el motor de las animaciones de sus modelos para quien quiera seguirlas: en el fotograma
 * en que la animacion de una copia pasa por una de sus señales (un punto con nombre de la vuelta de un
 * clip: el balancin del pozo de petroleo que llega arriba), que modelo, que clip, que señal y donde. Lo
 * que pasa con cada señal (que suena: systems/sound/animationCueSounds.ts) lo decide un sistema; el motor
 * no sabe de sonidos. Asi lo que va con una animacion va a la vez que se ve, cada copia a su ritmo.
 */
import type { Point3 } from './camera';

export interface AnimationCue {
  /** El modelo animado: el tipo de su pieza (id de units.json o de buildings.json), como 'Oil'. */
  readonly model: string;
  /** El clip por el que va ('idle', 'drive', 'fire'). */
  readonly clip: string;
  /** La señal por la que acaba de pasar, como 'stroke_top'. */
  readonly cue: string;
  readonly at: Readonly<Point3>;
}

/** Quien sigue las señales de las animaciones. */
export type CueListener = (cue: AnimationCue) => void;
