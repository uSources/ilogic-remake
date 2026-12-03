import type { Pos } from './geometry';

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
}
