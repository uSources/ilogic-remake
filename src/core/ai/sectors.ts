/**
 * [CAMBIO] Lo que la IA valora de los sectores de la escaramuza de frente (docs/PLAN-FRENTE.md) al
 * elegir que capturar: el corazon de un sector es lo que da el sector (y mas si lo deja conectado);
 * un edificio de un sector que no es suyo, o cortado, no le sirve (ni cura ni saca unidades). Se
 * mide en pasos de ventaja, como la Base enemiga (`hqCaptureHeadStart`). Sin complejos, todo 0: la
 * escaramuza de siempre no cambia.
 */
import { samePos } from '../geom';
import type { Building, GameState } from '../model';
import { sectorMap, suppliedSectors } from '../rules/sectors';
import type { PlayCtx } from '../autopilot/context';

/** Pasos de ventaja de cada edificio para `me` por su sector (negativos: cuenta como mas lejos). */
export type SectorHeadStart = (building: Building) => number;

/** Los pasos de ventaja por sector de esta partida para quien juega (se calcula una vez por decision). */
export function sectorHeadStart(s: GameState, play: PlayCtx): SectorHeadStart {
  const map = sectorMap(s);
  if (!map) return () => 0;
  const weights = play.profile.weights;
  const supplied = suppliedSectors(s, play.me);
  const linksToMine = (sector: number) => [...map.neighbors[sector]!].some((other) => supplied.has(other));
  return (building) => {
    const sector = map.tiles.at(building);
    if (sector === null) return 0;
    if (samePos(s.complexes![sector]!.heart, building))
      return weights.sectorHeartHeadStart + (linksToMine(sector) ? weights.sectorLinkHeadStart : 0);
    return supplied.has(sector) ? 0 : -weights.foreignSectorPenalty;
  };
}
