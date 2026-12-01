import { describe, expect, it } from 'vitest';
import { settingsWith } from '@core/matchSettings';
import { defaultContent } from '@core/content/default';
import { armyLimit, buyOptions, commandPointsCap, commandUsed, upkeepOf } from '@core/rules';
import { newUnit } from '@core/measure';
import { dispatch } from '@core/actions';
import { blankState, unitTypeNamed, endRoundReport, withoutHeadquarters } from './helpers';
import { teamState } from '@core/teams';
import type { Building } from '@core/model';

const SOLDIER = unitTypeNamed('Soldier'),
  TANK = unitTypeNamed('Tank');
const CITY = 'City',
  FACTORY = 'Factory';

/** Reglas de las partidas de estos tests. */
const TEST_SETTINGS = settingsWith(defaultContent(), { commandPoints: 10, commandPerBuilding: 0, upkeep: 0.1, routDefeat: false });
/** Las mismas, con 3 puntos de mando mas por edificio. */
const PER_BUILDING_SETTINGS = settingsWith(defaultContent(), { commandPoints: 10, commandPerBuilding: 3, upkeep: 0.1, routDefeat: false });

describe('puntos de mando', () => {
  it('cada unidad ocupa los puntos de su tipo', () => {
    const s = blankState(TEST_SETTINGS);
    newUnit(s, SOLDIER, 0, { x: 1, y: 1 });
    newUnit(s, TANK, 0, { x: 2, y: 2 });
    newUnit(s, TANK, 1, { x: 3, y: 3 });
    expect(commandUsed(s, 0)).toBe(SOLDIER.command + TANK.command);
  });

  it('no se puede comprar si la unidad no cabe, aunque haya dinero', () => {
    const s = blankState(TEST_SETTINGS);
    teamState(s, 0).funds = 100000;
    const factory = { type: FACTORY, owner: 0 as const, x: 4, y: 4 };
    s.buildings.push(factory);
    newUnit(s, TANK, 0, { x: 1, y: 1 });
    newUnit(s, TANK, 0, { x: 2, y: 2 }); // 8 de 10
    expect(armyLimit(s, 0, TANK)).toBe('command');
    expect(buyOptions(s, factory).find((buyOption) => buyOption.unitType === TANK)?.blocked).toBe('command');
    expect(dispatch(s, 0, { kind: 'buy', at: factory, unitType: TANK.id })).toEqual({ ok: false, reason: 'command' });
    expect(teamState(s, 0).funds).toBe(100000);
    // Lo pequeño si cabe.
    const city = { type: CITY, owner: 0 as const, x: 6, y: 6 };
    s.buildings.push(city);
    expect(buyOptions(s, city).find((buyOption) => buyOption.unitType === SOLDIER)?.affordable).toBe(true);
    expect(dispatch(s, 0, { kind: 'buy', at: city, unitType: SOLDIER.id }).ok).toBe(true);
  });

  it('sin la regla solo cuenta el limite de unidades', () => {
    const s = blankState(settingsWith(defaultContent(), { commandPoints: null, maxUnits: 2 }));
    newUnit(s, TANK, 0, { x: 1, y: 1 });
    expect(armyLimit(s, 0, TANK)).toBeNull();
    newUnit(s, TANK, 0, { x: 2, y: 2 });
    expect(armyLimit(s, 0, SOLDIER)).toBe('units');
  });

  it('el tope de puntos de mando es el del ajuste, o null sin el modulo', () => {
    expect(commandPointsCap(blankState(TEST_SETTINGS), 0)).toBe(10);
    expect(commandPointsCap(blankState(settingsWith(defaultContent(), { commandPoints: null })), 0)).toBeNull();
  });

  it('cada edificio propio sube el tope de su equipo, y solo el suyo', () => {
    const s = withoutHeadquarters(blankState(PER_BUILDING_SETTINGS));
    s.buildings.push({ type: CITY, owner: 0, x: 1, y: 1 }, { type: CITY, owner: 0, x: 2, y: 1 }, { type: CITY, owner: null, x: 3, y: 1 });
    expect(commandPointsCap(s, 0)).toBe(10 + 2 * 3);
    expect(commandPointsCap(s, 1)).toBe(10);
  });

  it('al perder edificios no se repone hasta el tope de antes', () => {
    const s = withoutHeadquarters(blankState(PER_BUILDING_SETTINGS));
    teamState(s, 0).funds = 100000;
    const factory = { type: FACTORY, owner: 0 as const, x: 4, y: 4 };
    const city: Building = { type: CITY, owner: 0, x: 6, y: 6 };
    s.buildings.push(factory, city);
    for (const x of [1, 2, 3]) newUnit(s, TANK, 0, { x, y: 1 }); // 12 de 10 + 2 x 3
    expect(armyLimit(s, 0, TANK)).toBeNull();
    city.owner = 1;
    expect(armyLimit(s, 0, TANK)).toBe('command'); // 12 de 13
  });
});

describe('mantenimiento', () => {
  it('se paga el 10 % del precio de las unidades despues de cobrar', () => {
    const s = withoutHeadquarters(blankState(TEST_SETTINGS));
    for (const team of s.teams) team.funds = 0;
    s.buildings.push({ type: CITY, owner: 0, x: 1, y: 1 }); // 1000 por ronda
    newUnit(s, SOLDIER, 0, { x: 5, y: 5 }); // 1500
    newUnit(s, TANK, 0, { x: 6, y: 6 }); // 12000
    expect(upkeepOf(s, 0)).toBe(1400); // 1350 redondeado a 100
    const round = endRoundReport(s);
    expect(round.income[0]).toBe(1000);
    // No llega: se paga lo que hay y no pasa nada mas.
    expect(round.upkeep?.[0]).toBe(1000);
    expect(teamState(s, 0).funds).toBe(0);
    expect(s.units).toHaveLength(2);
    teamState(s, 0).funds = 5000;
    expect(endRoundReport(s).upkeep?.[0]).toBe(1400);
    expect(teamState(s, 0).funds).toBe(5000 + 1000 - 1400);
  });

  it('con mantenimiento 0 no se cobra nada', () => {
    const s = blankState(settingsWith(defaultContent(), { upkeep: 0 }));
    newUnit(s, TANK, 0, { x: 6, y: 6 });
    expect(upkeepOf(s, 0)).toBe(0);
    expect(endRoundReport(s).upkeep).toBeUndefined(); // sin el modulo, el resumen no tiene su parte
  });
});
