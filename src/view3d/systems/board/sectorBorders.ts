/**
 * [CAMBIO] Las fronteras de los sectores (escaramuza de frente, docs/PLAN-FRENTE.md) tal como las ve
 * quien mira: de que sector es cada casilla y como se ve cada sector, del lado de quien lo tiene (gris
 * si es de nadie) y apagado si esta cortado (sin suministro). De quien es un sector se ve como su
 * corazon: con niebla, un corazon enemigo se ve de nadie, como su edificio. Lo pinta el suelo
 * (engine/terrain/sectorPaint.ts): una banda por dentro de cada lado que da a otro sector.
 */
import type { GameState, Pos, TeamId } from '../../../core/model';
import { sectorGrid, sectorOwner, suppliedSectors } from '../../../core/rules';
import type { Grid } from '../../../core/util/grid';
import type { OwnerSide } from '../../../ui/sides';

/** Como se ve un sector. */
export interface SectorLook {
  readonly owner: OwnerSide;
  /** El sector esta cortado para quien lo tiene (sin suministro: `isCutOff`); se pinta apagado. */
  readonly cutOff: boolean;
}

/** Los sectores de la partida: el de cada casilla (null: ninguno, como el agua) y como se ve cada uno. */
export interface SectorView {
  readonly tiles: Grid<number | null>;
  readonly looks: readonly SectorLook[];
}

/**
 * Los sectores cortados para quien los tiene, de los que se ve el dueño (`owners`, como se ve su
 * corazon: con niebla, uno enemigo se ve de nadie y no se dice si esta cortado).
 */
function cutOffSectors(s: GameState, owners: readonly OwnerSide[]): Set<number> {
  const supplied = new Map<TeamId, Set<number>>();
  const suppliedOf = (team: TeamId) => supplied.get(team) ?? supplied.set(team, suppliedSectors(s, team)).get(team)!;
  const cut = new Set<number>();
  (s.complexes ?? []).forEach((complex, sector) => {
    const team = sectorOwner(s, complex);
    if (team !== null && owners[sector] !== 'neutral' && !suppliedOf(team).has(sector)) cut.add(sector);
  });
  return cut;
}

/**
 * Los sectores de la partida; `heartSide` dice de que lado se ve el edificio de una casilla (el de
 * boardScene). Sin complejos, null.
 */
export function sectorView(s: GameState, heartSide: (heart: Pos) => OwnerSide): SectorView | null {
  const tiles = sectorGrid(s);
  if (!tiles) return null;
  const owners = (s.complexes ?? []).map(({ heart }) => heartSide(heart));
  const cut = cutOffSectors(s, owners);
  return { tiles, looks: owners.map((owner, sector) => ({ owner, cutOff: cut.has(sector) })) };
}

/**
 * Una clave que cambia si cambia como se ve algun sector (para no volver a pintarlos si no). De que
 * sector es cada casilla no cambia en la partida.
 */
export const sectorsKey = (view: SectorView | null): string =>
  view ? view.looks.map(({ owner, cutOff }) => `${owner[0]}${cutOff ? 'c' : ''}`).join(';') : '';
