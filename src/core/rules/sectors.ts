/**
 * [CAMBIO] Los sectores de la escaramuza de frente (docs/PLAN-FRENTE.md): con complejos en el mapa
 * (`GameState.complexes`), cada casilla de tierra es del complejo cuyo corazon tiene mas cerca, y el
 * sector es de quien tiene ese corazon. Se calcula, no se guarda: cambia solo con las capturas.
 */
import { manhattan } from '../geom';
import { createLayer, mapGrid } from '../mapGrid';
import type { GameState, MapComplex, TeamId } from '../model';
import type { Grid } from '../util/grid';
import { minBy } from '../util/pick';
import { buildingAt, canWalk } from './queries';

/**
 * El sector de cada casilla: el puesto de su complejo en `s.complexes`, o null en las que no son de
 * tierra (el agua, por donde no se va a pie: mapgen.json, "landMovement"). Null si la partida no tiene
 * complejos. A igual distancia de dos corazones, del primero de la lista.
 */
export function sectorGrid(s: GameState): Grid<number | null> | null {
  const complexes = s.complexes;
  if (!complexes?.length) return null;
  const sectors = createLayer<number | null>(s, null);
  const indexes = complexes.map((_, index) => index);
  for (const { pos } of mapGrid(s).cells()) {
    if (!canWalk(s, pos, s.content.mapgen.landMovement)) continue;
    sectors.set(
      pos,
      minBy(indexes, (index) => [manhattan(complexes[index]!.heart, pos), index]),
    );
  }
  return sectors;
}

/** De quien es el sector de un complejo: del dueño de su corazon (null, de nadie). */
export function sectorOwner(s: GameState, complex: MapComplex): TeamId | null {
  return buildingAt(s, complex.heart)?.owner ?? null;
}
