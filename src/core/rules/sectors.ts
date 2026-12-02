/**
 * [CAMBIO] Los sectores de la escaramuza de frente (docs/PLAN-FRENTE.md): con complejos en el mapa
 * (`GameState.complexes`), cada casilla de tierra es del complejo cuyo corazon tiene mas cerca a pie
 * (no en linea recta: las montañas y el agua separan sectores), y el sector es de quien tiene ese
 * corazon (`sectorOwner`, queries.ts). Se calcula, no se guarda: el mapa y los complejos no cambian
 * en la partida, asi que se calcula una vez; de quien es cada sector cambia con las capturas.
 *
 * Suministro: un sector de un equipo esta conectado si se llega a el desde su complejo de salida
 * pasando solo por sectores suyos; los demas estan cortados (lo que eso quita es del modulo
 * sectorSupply).
 */
import { entryOf } from '../content';
import { neighbors4 } from '../geom';
import type { GameState, MapComplex, Pos, TeamId } from '../model';
import type { Grid } from '../util/grid';
import { reachableFrom } from '../util/graph';
import { nearestSources, terrainEnterCost } from './distance';
import { sectorOwner } from './queries';

/** Los sectores de una partida: el de cada casilla y con cuales toca cada uno. */
export interface SectorMap {
  /** El puesto en `s.complexes` del sector de cada casilla (null donde no se llega a pie). */
  readonly tiles: Grid<number | null>;
  /** Los sectores que tocan con cada uno (alguna casilla al lado de otra suya). */
  readonly neighbors: readonly ReadonlySet<number>[];
}

/** Los ya calculados, por la lista de complejos de su partida (no cambia en la partida; las copias la copian). */
const SECTOR_MAPS = new WeakMap<readonly MapComplex[], SectorMap>();

/**
 * Los sectores de la partida (null si no tiene complejos). Cada casilla es del corazon al que se
 * llega antes a pie (mapgen.json, "landMovement") contando lo que cuesta cada terreno (terrain.json,
 * "moveCost"; sin el tiempo, para que las fronteras no se muevan). A igual coste, del primero.
 */
export function sectorMap(s: GameState): SectorMap | null {
  const complexes = s.complexes;
  if (!complexes?.length) return null;
  const known = SECTOR_MAPS.get(complexes);
  if (known) return known;
  const hearts = complexes.map((complex) => complex.heart);
  const tiles = nearestSources(s, hearts, terrainEnterCost(s, s.content.mapgen.landMovement)).source;
  const map: SectorMap = { tiles, neighbors: neighborsOf(tiles, complexes.length) };
  SECTOR_MAPS.set(complexes, map);
  return map;
}

/** El sector de cada casilla (ver `sectorMap`), o null si la partida no tiene complejos. */
export const sectorGrid = (s: GameState): Grid<number | null> | null => sectorMap(s)?.tiles ?? null;

/** Con cuales toca cada sector. */
function neighborsOf(tiles: Grid<number | null>, count: number): Set<number>[] {
  const neighbors = Array.from({ length: count }, () => new Set<number>());
  for (const { pos, value: sector } of tiles.cells()) {
    if (sector === null) continue;
    for (const next of neighbors4(tiles, pos)) {
      const other = tiles.at(next);
      if (other !== null && other !== sector) neighbors[sector]!.add(other);
    }
  }
  return neighbors;
}

/** Los sectores conectados de `team`: los suyos a los que se llega desde su complejo de salida por sectores suyos. */
export function suppliedSectors(s: GameState, team: TeamId): Set<number> {
  const map = sectorMap(s);
  const complexes = s.complexes ?? [];
  if (!map) return new Set();
  const indexes = complexes.map((_, index) => index);
  const isOwn = (index: number) => sectorOwner(s, complexes[index]!) === team;
  const isHome = (index: number) => entryOf(s.content.complexes, complexes[index]!.type, 'complejo').isHome;
  const homes = indexes.filter((index) => isOwn(index) && isHome(index));
  return reachableFrom(homes, (index) => [...map.neighbors[index]!].filter(isOwn));
}

/**
 * La casilla esta, para `team`, en un sector sin suministro: uno que no es suyo o que no esta
 * conectado. Sin complejos, o fuera de los sectores (el agua), no hay frente y nunca lo esta.
 */
export function isCutOff(s: GameState, team: TeamId, pos: Pos): boolean {
  const sector = sectorGrid(s)?.at(pos) ?? null;
  return sector !== null && !suppliedSectors(s, team).has(sector);
}
