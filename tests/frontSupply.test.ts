import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { newGameState } from '@core/gameState';
import { GAME_MODES } from '@core/modes';
import { blankMap } from '@core/mapGrid';
import { settingsWith } from '@core/matchSettings';
import type { GameState } from '@core/model';
import { buyProblem, incomeOf, isCutOff, isRuleOn, productionBlock, suppliedSectors } from '@core/rules';
import { newUnit } from '@core/rules/lifecycle';
import { endRound } from '@core/rules/round';
import { duel } from '@core/teams';
import { sectorBorders } from '../src/view3d/systems/board/sectorBorders';
import { BLANK_SEEDS } from './helpers';
import { playCtx } from '@core/autopilot/context';
import { autopilotProfileOf } from '@core/autopilot/defaultProfile';
import { sectorHeadStart } from '@core/ai/sectors';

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
    // Las reglas que fija el modo (GAME_MODES.front): sin cobrar por edificios, sin mantenimiento ni mando.
    settings: settingsWith(content, GAME_MODES.front.fixedSettings),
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

  it('un sector cortado no da reserva: solo los conectados', () => {
    const s = cutFront();
    const reserveOf = (type: string) => s.content.complexes.byId[type]!.gives[0]!.amount;
    expect(incomeOf(s, 0)).toBe(reserveOf(s.content.homeComplex.id));
    middleHeart(s).owner = 0;
    expect(incomeOf(s, 0)).toBe(reserveOf(s.content.homeComplex.id) + 2 * reserveOf('Outpost'));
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

describe('la IA y los sectores', () => {
  const weights = defaultContent().ai;
  const headStartFor = (s: GameState, team: number) => sectorHeadStart(s, playCtx(team, autopilotProfileOf(s.content)));

  it('el corazon de un sector cuenta como mas cerca, y mas si lo deja conectado', () => {
    const s = cutFront();
    const forZero = headStartFor(s, 0);
    // El de en medio toca con el de salida (conectado): corazon y enlace.
    expect(forZero(middleHeart(s))).toBe(weights.sectorHeartHeadStart + weights.sectorLinkHeadStart);
    // Para el equipo 1 no hay nada suyo conectado (no tiene complejo de salida): solo corazon.
    expect(headStartFor(s, 1)(s.buildings.find((building) => building.x === 1)!)).toBe(weights.sectorHeartHeadStart);
  });

  it('un edificio de un sector cortado o ajeno cuenta como mas lejos', () => {
    const s = cutFront();
    expect(headStartFor(s, 0)(factoryOf(s))).toBe(-weights.foreignSectorPenalty);
    middleHeart(s).owner = 0;
    expect(headStartFor(s, 0)(factoryOf(s))).toBe(0);
  });

  it('sin complejos no cambia nada', () => {
    const s = cutFront();
    delete s.complexes;
    expect(headStartFor(s, 0)(factoryOf(s))).toBe(0);
  });
});
