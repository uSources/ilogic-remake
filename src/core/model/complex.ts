import type { Pos } from './geometry';
import type { TeamId } from './team';

/** La ultima unidad que ha dado un sector (regla del modo frente `sectorReinforcements`). */
export interface SectorReinforcement {
  /** A quien se la dio (quien tenia el sector entonces). */
  team: TeamId;
  /** Que unidad es: mientras siga viva y sea de ese equipo, el sector no da otra. */
  uid: number;
  /** El dia en que la dio: la siguiente, `every` dias despues (complexes.json). */
  day: number;
}

/**
 * [CAMBIO] Un complejo de edificios del mapa (regla `buildingLayout` = 'complexes'): su tipo y la
 * casilla de su corazon, el edificio que decide de quien es su sector (docs/PLAN-FRENTE.md). Lo
 * apunta el generador; los sectores salen de aqui, no de mirar que edificio es cada uno.
 */
export interface MapComplex {
  /** Tipo de complejo: su id en complexes.json. */
  type: string;
  /** La casilla de su corazon (en ella hay un edificio del tipo `heart` del complejo). */
  heart: Pos;
  /** [CAMBIO] La ultima unidad que ha dado su sector (sin poner: ninguna todavia). */
  reinforcement?: SectorReinforcement;
}
