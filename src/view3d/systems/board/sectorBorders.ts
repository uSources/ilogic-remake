/**
 * [CAMBIO] Las fronteras de los sectores (escaramuza de frente, docs/PLAN-FRENTE.md) tal como las ve
 * quien mira: una linea por dentro de cada lado de casilla que da a otro sector, del lado de quien
 * tiene el suyo (gris si es de nadie), apagada si el sector esta cortado (sin suministro). De quien es un sector se ve como su corazon: con niebla, un
 * corazon enemigo se ve de nadie, como su edificio. Lo dibuja engine/fx/sectorLines.ts.
 */
import { posKey, samePos } from '../../../core/geom';
import type { GameState, Pos, TeamId } from '../../../core/model';
import { sectorGrid, sectorOwner, suppliedSectors } from '../../../core/rules';
import type { OwnerSide } from '../../../ui/sides';
import { alongSide, SIDE_STEPS, SIDES, type TileSide } from './tileOutline';

/**
 * Como acaba un trozo de frontera por cada punta, para que las lineas se junten sin cruzarse:
 * - straight: sigue recta en la casilla de al lado (llega al borde de la casilla).
 * - outer: dobla dentro de su casilla (una esquina hacia fuera: se para en la otra linea).
 * - inner: dobla en la casilla de en diagonal (una esquina hacia dentro: se alarga hasta la otra linea).
 */
export type BorderEnd = 'straight' | 'outer' | 'inner';

/** Un trozo de frontera: el lado `side` de la casilla `pos`, del color del sector de esa casilla. */
export interface SectorBorder {
  readonly pos: Pos;
  readonly side: TileSide;
  readonly owner: OwnerSide;
  /** El sector esta cortado para quien lo tiene (sin suministro: `isCutOff`); se dibuja apagado. */
  readonly cutOff: boolean;
  /** Como acaba hacia atras y hacia delante a lo largo del lado (`alongSide`). */
  readonly ends: readonly [BorderEnd, BorderEnd];
}

const step = (pos: Pos, by: Pos, times = 1): Pos => ({ x: pos.x + by.x * times, y: pos.y + by.y * times });

/** El lado de una casilla que mira hacia `direction` (un paso de SIDE_STEPS). */
const sideToward = (direction: Pos): TileSide => SIDES.find((side) => samePos(SIDE_STEPS[side], direction))!;

/** Que sector hay en cada casilla (null: ninguno, o fuera del mapa). */
type SectorAt = (pos: Pos) => number | null;

/** La casilla `pos` tiene frontera por su lado `side`: al otro lado hay otro sector. */
function hasBorder(sectorAt: SectorAt, pos: Pos, side: TileSide): boolean {
  const here = sectorAt(pos);
  const there = sectorAt(step(pos, SIDE_STEPS[side]));
  return here !== null && there !== null && here !== there;
}

/** Como acaba la frontera del lado `side` de `pos` por la punta que va hacia `toward` (+1 o -1 a lo largo). */
function endOf(sectorAt: SectorAt, pos: Pos, side: TileSide, toward: number): BorderEnd {
  const direction = step({ x: 0, y: 0 }, alongSide(side), toward);
  if (hasBorder(sectorAt, pos, sideToward(direction))) return 'outer';
  const diagonal = step(step(pos, direction), SIDE_STEPS[side]);
  return sectorAt(diagonal) === sectorAt(pos) ? 'inner' : 'straight';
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
 * Las fronteras de la partida; `heartSide` dice de que lado se ve el edificio de una casilla (el de
 * boardScene). Sin complejos, ninguna. Entre dos sectores van dos lineas, una de cada uno.
 */
export function sectorBorders(s: GameState, heartSide: (heart: Pos) => OwnerSide): SectorBorder[] {
  const sectors = sectorGrid(s);
  if (!sectors) return [];
  const owners = (s.complexes ?? []).map(({ heart }) => heartSide(heart));
  const cut = cutOffSectors(s, owners);
  const sectorAt: SectorAt = (pos) => (sectors.contains(pos) ? sectors.at(pos) : null);
  const borders: SectorBorder[] = [];
  for (const { pos, value: sector } of sectors.cells())
    for (const side of SIDES)
      if (sector !== null && hasBorder(sectorAt, pos, side))
        borders.push({
          pos,
          side,
          owner: owners[sector] ?? 'neutral',
          cutOff: cut.has(sector),
          ends: [endOf(sectorAt, pos, side, -1), endOf(sectorAt, pos, side, 1)],
        });
  return borders;
}

/** Una clave que cambia si cambia alguna frontera (para no volver a dibujarlas si no). */
export const bordersKey = (borders: readonly SectorBorder[]): string =>
  borders
    .map(({ pos, side, owner, cutOff, ends }) => `${posKey(pos)}${side[0]}${owner[0]}${cutOff ? 'c' : ''}${ends[0][0]}${ends[1][0]}`)
    .join(';');
