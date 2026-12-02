import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { newGameState } from '@core/gameState';
import { blankMap } from '@core/mapGrid';
import { settingsWith } from '@core/matchSettings';
import type { GameState } from '@core/model';
import { buyProblem, isCutOff, isRuleOn, productionBlock, suppliedSectors } from '@core/rules';
import { newUnit } from '@core/rules/lifecycle';
import { endRound } from '@core/rules/round';
import { duel } from '@core/teams';
import { sectorBorders } from '../src/view3d/systems/board/sectorBorders';
import { BLANK_SEEDS } from './helpers';

/**
 * [CAMBIO] El suministro de la escaramuza de frente: tus edificios en un sector al que no llegas desde
 * tu complejo de salida por sectores tuyos no curan ni sacan unidades.
 */

/**
 * Un mapa llano de 9x3 con tres sectores en fila: el de salida del equipo 0 a la izquierda, uno del
 * equipo 1 en medio y otro del equipo 0 a la derecha, con una Fabrica, cortado por el de en medio.
 */
function cutFront(): GameState {
  const content = defaultContent();
  const s = newGameState({
    map: blankMap(9, content.plainTerrain.id),
    settings: settingsWith(content, { buildingLayout: 'complexes' }),
    content,
    mode: 'front',
    teams: duel('human', 'ai'),
    seeds: BLANK_SEEDS,
  });
  s.buildings.push(
    { type: content.hq.id, owner: 0, x: 1, y: 4 },
    { type: 'Stronghold', owner: 1, x: 4, y: 4 },
    { type: 'Stronghold', owner: 0, x: 7, y: 4 },
    { type: 'Factory', owner: 0, x: 7, y: 5 },
  );
  s.complexes = [
    { type: content.homeComplex.id, heart: { x: 1, y: 4 } },
    { type: 'Outpost', heart: { x: 4, y: 4 } },
    { type: 'Outpost', heart: { x: 7, y: 4 } },
  ];
  return s;
}

const factoryOf = (s: GameState) => s.buildings.find((building) => building.type === 'Factory')!;
const middleHeart = (s: GameState) => s.buildings.find((building) => building.x === 4 && building.y === 4)!;

describe('suministro de los sectores', () => {
  it('el modo lo lleva', () => {
    expect(isRuleOn(cutFront(), 'sectorSupply')).toBe(true);
  });

  it('conectado: el de salida y los suyos que tocan con el; el de detras del rival, cortado', () => {
    const s = cutFront();
    expect([...suppliedSectors(s, 0)]).toEqual([0]);
    expect(isCutOff(s, 0, factoryOf(s))).toBe(true);
    expect(isCutOff(s, 0, { x: 1, y: 1 })).toBe(false);
  });

  it('en un sector cortado no se saca nada, y se dice por que', () => {
    const s = cutFront();
    const factory = factoryOf(s);
    const tank = s.content.units.byId.Tank!;
    expect(productionBlock(s, factory)).toBe('cutOff');
    expect(buyProblem(s, 0, factory, tank)).toBe('cutOff');
  });

  it('al quedarse el sector de en medio, el de detras vuelve a estar conectado', () => {
    const s = cutFront();
    middleHeart(s).owner = 0;
    expect([...suppliedSectors(s, 0)].sort()).toEqual([0, 1, 2]);
    expect(productionBlock(s, factoryOf(s))).toBeNull();
  });

  it('un edificio de un sector cortado no cura', () => {
    const s = cutFront();
    const unit = newUnit(s, s.content.units.byId.Tank!, 0, factoryOf(s));
    unit.life = 5;
    endRound(s);
    expect(unit.life).toBe(5);
    middleHeart(s).owner = 0;
    endRound(s);
    expect(unit.life).toBeGreaterThan(5);
  });

  it('en el tablero, las fronteras del sector cortado van apagadas', () => {
    const s = cutFront();
    const borders = sectorBorders(s, (heart) => (heart.x === 4 ? 'enemy' : 'own'));
    const cutOf = (x: number) => new Set(borders.filter((border) => border.pos.x === x).map((border) => border.cutOff));
    expect(cutOf(6)).toEqual(new Set([true]));
    expect(cutOf(2)).toEqual(new Set([false]));
  });

  it('la escaramuza de siempre no lo lleva', () => {
    const s = cutFront();
    const skirmish = newGameState({
      map: s.map,
      settings: s.settings,
      content: s.content,
      mode: 'skirmish',
      teams: duel('human', 'ai'),
      seeds: BLANK_SEEDS,
    });
    expect(isRuleOn(skirmish, 'sectorSupply')).toBe(false);
  });
});
