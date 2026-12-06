/**
 * Lo que cuenta el motor de las maquinas que se mueven en los edificios (el balancin del pozo de
 * petroleo) para quien quiera oirlo: en el fotograma en que dan su golpe, que edificio y donde. Que suena
 * con cada golpe lo decide un sistema (systems/sound/machineSounds.ts); el motor no sabe de sonidos.
 */
import type { Point3 } from './camera';

export interface MachineBeat {
  /** El tipo del edificio (id de buildings.json): 'Oil'. */
  readonly building: string;
  readonly at: Readonly<Point3>;
}

/** Quien oye los golpes de las maquinas. */
export type MachineListener = (beat: MachineBeat) => void;
