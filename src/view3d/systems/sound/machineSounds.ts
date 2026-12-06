/**
 * Lo que suena con el golpe de una maquina de un edificio (el motor lo cuenta en el fotograma en que lo
 * da: ports/machines.ts): el balancin del pozo de petroleo que llega arriba o abajo cruje y golpea. Asi
 * suena a la vez que se ve, cada pozo a su ritmo; un bucle de ambiente iria por su cuenta. Solo cerca del
 * oyente, mas flojo cuanto mas lejos y al alejar la camara, como el ambiente (`ambienceZoomLevel`,
 * listener.ts). Puro: decide que suena y como; lo hace sonar el ambiente de la partida (ambiencePlayer.ts).
 */
import type { SoundName, SoundTone } from '../../../audio/sounds';
import type { Point3 } from '../../ports/camera';
import type { MachineBeat } from '../../ports/machines';

/** El golpe de cada edificio con maquina (id de buildings.json); por el canal del ambiente (`machine_`, sfx.ts). */
const MACHINE_SOUNDS: Readonly<Record<string, SoundName>> = { Oil: 'machine_oil_pump' };

/** Se oye el golpe que da una maquina a menos de esto del oyente (casillas, por el suelo). */
const HEAR_RADIUS = 10;

const groundDistance = (a: Readonly<Point3>, b: Readonly<Point3>): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Lo que suena con `beat` y como, oyendo desde `listener` con el zoom dejando oir `zoomLevel` (0-1); null: nada. */
export function machineSoundOf(
  beat: MachineBeat,
  listener: Readonly<Point3> | null,
  zoomLevel: number,
): { sound: SoundName; tone: SoundTone } | null {
  const sound = MACHINE_SOUNDS[beat.building];
  if (!sound || !listener || zoomLevel <= 0) return null;
  const closeness = 1 - groundDistance(beat.at, listener) / HEAR_RADIUS;
  if (closeness <= 0) return null;
  return { sound, tone: { volume: closeness * zoomLevel, rate: 1 } };
}
