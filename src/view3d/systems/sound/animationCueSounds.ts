/**
 * Lo que suena con las señales de las animaciones (el motor cuenta el fotograma en que una copia pasa
 * por una: ports/animationCues.ts): el balancin del pozo de petroleo que llega arriba o abajo cruje y
 * golpea. Asi suena a la vez que se ve, cada copia a su ritmo; un bucle de ambiente iria por su cuenta.
 * Solo cerca del oyente, mas flojo cuanto mas lejos y al alejar la camara, como el ambiente
 * (`ambienceZoomLevel`, listener.ts). Puro: decide que suena y como; lo hace sonar el ambiente de la
 * partida (ambiencePlayer.ts).
 */
import type { SoundName, SoundTone } from '../../../audio/sounds';
import type { Point3 } from '../../ports/camera';
import type { AnimationCue } from '../../ports/animationCues';
import { closenessOf, groundDistance } from './hearing';

/**
 * Lo que suena con cada señal de cada modelo (el tipo de su pieza; sus señales, en el motor:
 * engine/pieces/animationCues.ts); lo que no esta, calla. Por el canal del ambiente (`machine_`, sfx.ts).
 */
const CUE_SOUNDS: Readonly<Record<string, Readonly<Record<string, SoundName>>>> = {
  Oil: { stroke_top: 'machine_oil_pump', stroke_bottom: 'machine_oil_pump' },
};

/** Se oye lo que suena con una señal a menos de esto del oyente (casillas, por el suelo). */
const HEAR_RADIUS = 10;

/** Lo que suena con `cue` y como, oyendo desde `listener` con el zoom dejando oir `zoomLevel` (0-1); null: nada. */
export function cueSoundOf(
  cue: AnimationCue,
  listener: Readonly<Point3> | null,
  zoomLevel: number,
): { sound: SoundName; tone: SoundTone } | null {
  const sound = CUE_SOUNDS[cue.model]?.[cue.cue];
  if (!sound || !listener || zoomLevel <= 0) return null;
  const closeness = closenessOf(groundDistance(cue.at, listener), HEAR_RADIUS);
  if (closeness <= 0) return null;
  return { sound, tone: { volume: closeness * zoomLevel, rate: 1 } };
}
