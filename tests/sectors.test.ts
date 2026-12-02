import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { newGameState } from '@core/gameState';
import { blankMap } from '@core/mapGrid';
import { settingsWith } from '@core/matchSettings';
import type { GameState, Pos } from '@core/model';
import { canMoveOn, sectorGrid, sectorOwner, terrainMoveCost } from '@core/rules';
import { duel } from '@core/teams';
import { sectorBorders, type SectorBorder } from '../src/view3d/systems/board/sectorBorders';
import { BLANK_SEEDS } from './helpers';

/** [CAMBIO] Los sectores de la escaramuza de frente: cada casilla de tierra es del corazon mas cercano a pie. */

const SIZE = 6;
/** Un mapa llano de 6x6 con dos complejos: el del equipo 0 a la izquierda y uno neutral a la derecha. */
function twoSectors(): GameState {
  const content = defaultContent();
  const s = newGameState({
    map: blankMap(SIZE, content.plainTerrain.id),
    settings: settingsWith(content, { buildingLayout: 'complexes' }),
    content,
    mode: 'skirmish',
    teams: duel('human', 'ai'),
    seeds: BLANK_SEEDS,
  });
  s.buildings.push({ type: 'Stronghold', owner: 0, x: 1, y: 2 }, { type: 'Stronghold', owner: null, x: 4, y: 2 });
  s.complexes = [
    { type: 'Outpost', heart: { x: 1, y: 2 } },
    { type: 'Outpost', heart: { x: 4, y: 2 } },
  ];
  return s;
}

const landMovement = () => defaultContent().mapgen.landMovement;
/** Un terreno que cuesta mas de 1 a pie (las montañas) y otro por el que no se va (el agua). */
const footTerrain = (wanted: (cost: number | null) => boolean) =>
  defaultContent().terrain.list.find((terrain) =>
    wanted(canMoveOn(landMovement(), terrain) ? terrainMoveCost(landMovement(), terrain) : null),
  )!;
const column = (s: GameState, x: number, id: string) => s.map[x]!.fill(id);

/** Lleva el corazon del complejo `index` (y su edificio) a `pos`. */
function moveHeart(s: GameState, index: number, pos: Pos): void {
  const heart = s.complexes![index]!.heart;
  Object.assign(
    s.buildings.find((building) => building.x === heart.x && building.y === heart.y)!,
    pos,
  );
  s.complexes![index]!.heart = pos;
}

const bordersAt = (borders: readonly SectorBorder[], pos: Pos) =>
  borders.filter((border) => border.pos.x === pos.x && border.pos.y === pos.y);

describe('sectores', () => {
  it('sin complejos no hay sectores ni fronteras', () => {
    const s = twoSectors();
    delete s.complexes;
    expect(sectorGrid(s)).toBeNull();
    expect(sectorBorders(s, () => 'neutral')).toEqual([]);
  });

  it('cada casilla es del corazon mas cercano: la mitad izquierda del primero, la derecha del segundo', () => {
    const sectors = sectorGrid(twoSectors())!;
    for (let y = 0; y < SIZE; y++) {
      expect([0, 1, 2].map((x) => sectors.at({ x, y }))).toEqual([0, 0, 0]);
      expect([3, 4, 5].map((x) => sectors.at({ x, y }))).toEqual([1, 1, 1]);
    }
  });

  it('el sector es de quien tiene el corazon', () => {
    const s = twoSectors();
    expect(s.complexes!.map((complex) => sectorOwner(s, complex))).toEqual([0, null]);
  });

  it('lo que no se pisa a pie (el agua) no es de ningun sector', () => {
    const s = twoSectors();
    s.map[0]![0] = footTerrain((cost) => cost === null).id;
    expect(sectorGrid(s)!.at({ x: 0, y: 0 })).toBeNull();
  });

  it('se mide a pie: una cordillera cerca de un corazon le quita terreno', () => {
    const s = twoSectors();
    moveHeart(s, 1, { x: 5, y: 2 });
    // En linea recta la columna 3 esta a 2 de cada corazon (es del primero); a pie, las montañas de
    // la columna 2 se lo encarecen al primero.
    column(s, 2, footTerrain((cost) => cost !== null && cost > 1).id);
    const sectors = sectorGrid(s)!;
    for (let y = 0; y < SIZE; y++) expect([2, 3].map((x) => sectors.at({ x, y }))).toEqual([0, 1]);
  });

  it('se mide a pie: lo que queda al otro lado del agua es del corazon al que se llega por tierra', () => {
    const s = twoSectors();
    moveHeart(s, 0, { x: 2, y: 2 });
    moveHeart(s, 1, { x: 5, y: 5 });
    column(s, 3, footTerrain((cost) => cost === null).id);
    const sectors = sectorGrid(s)!;
    // En linea recta, (4, 2) esta a 2 del primero y a 4 del segundo; a pie el primero no llega.
    expect(sectors.at({ x: 4, y: 2 })).toBe(1);
    expect(sectors.at({ x: 3, y: 2 })).toBeNull();
  });

  it('una linea a cada lado de la frontera, del color de su sector, que sigue recta', () => {
    const s = twoSectors();
    const borders = sectorBorders(s, (heart) => (heart.x === 1 ? 'own' : 'neutral'));
    expect(borders).toHaveLength(SIZE * 2);
    expect(bordersAt(borders, { x: 2, y: 3 })).toEqual([
      { pos: { x: 2, y: 3 }, side: 'east', owner: 'own', cutOff: true, ends: ['straight', 'straight'] },
    ]);
    expect(bordersAt(borders, { x: 3, y: 3 })).toEqual([
      { pos: { x: 3, y: 3 }, side: 'west', owner: 'neutral', cutOff: false, ends: ['straight', 'straight'] },
    ]);
  });

  it('en una esquina las lineas se paran (hacia fuera) o se alargan (hacia dentro) para juntarse', () => {
    const s = twoSectors();
    // Un tercer sector en la esquina de arriba a la izquierda: la frontera dobla.
    s.buildings.push({ type: 'Stronghold', owner: null, x: 0, y: 0 });
    s.complexes!.push({ type: 'Outpost', heart: { x: 0, y: 0 } });
    const borders = sectorBorders(s, () => 'neutral');
    const sectors = sectorGrid(s)!;
    expect(sectors.at({ x: 0, y: 0 })).toBe(2);
    expect(sectors.at({ x: 1, y: 1 })).not.toBe(2);
    // Una casilla con frontera al sur y al este: las dos lineas se paran en la esquina que comparten.
    const tiles = borders.filter((border) => border.side === 'south').map((border) => border.pos);
    const corner = tiles.find((pos) => bordersAt(borders, pos).some((border) => border.side === 'east'))!;
    expect(corner).toBeDefined();
    const sideOf = (side: string) => bordersAt(borders, corner).find((border) => border.side === side)!;
    expect(sideOf('south').ends[1]).toBe('outer');
    expect(sideOf('east').ends[1]).toBe('outer');
    // Y alguna se alarga en una esquina hacia dentro.
    expect(borders.some((border) => border.ends.includes('inner'))).toBe(true);
  });
});
