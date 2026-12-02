/**
 * [CAMBIO] Los sectores de la escaramuza de frente (docs/PLAN-FRENTE.md): con complejos en el mapa
 * (`GameState.complexes`), cada casilla de tierra es del complejo cuyo corazon tiene mas cerca a pie
 * (no en linea recta: las montañas y el agua separan sectores), y el sector es de quien tiene ese
 * corazon. Se calcula, no se guarda: cambia solo con las capturas.
 */
import type { GameState, MapComplex, TeamId } from '../model';
import type { Grid } from '../util/grid';
import { nearestSources, terrainEnterCost } from './distance';
import { buildingAt } from './queries';

/**
 * El sector de cada casilla: el puesto de su complejo en `s.complexes`, el del corazon al que se llega
 * antes a pie (mapgen.json, "landMovement") contando lo que cuesta cada terreno (terrain.json,
 * "moveCost"; sin el tiempo, para que las fronteras no se muevan). Null donde no se llega a pie (el
 * agua) y si la partida no tiene complejos. A igual coste de dos corazones, del primero de la lista.
 */
export function sectorGrid(s: GameState): Grid<number | null> | null {
  const hearts = s.complexes?.map((complex) => complex.heart);
  if (!hearts?.length) return null;
  return nearestSources(s, hearts, terrainEnterCost(s, s.content.mapgen.landMovement)).source;
}

/** De quien es el sector de un complejo: del dueño de su corazon (null, de nadie). */
export function sectorOwner(s: GameState, complex: MapComplex): TeamId | null {
  return buildingAt(s, complex.heart)?.owner ?? null;
}
