import { describe, expect, it } from 'vitest';
import { settingsWith } from '@core/matchSettings';
import { defaultContent } from '@core/content/default';
import { changeSettings } from '@core/gameState';
import { currentDefeat, matchResult } from '@core/rules';
import { newUnit } from '@core/measure';
import { teamState } from '@core/teams';
import type { Building, GameState } from '@core/model';
import { act, blankState, unitTypeNamed } from './helpers';

/** Derrota sin ejercito (ruleModules/rout.ts): sin unidades y sin poder sacar ninguna. */

const SOLDIER = unitTypeNamed('Soldier');
const TANK = unitTypeNamed('Tank');
const ENEMY = 1;

/** Una escena con la regla puesta: cada equipo con su Base (que no fabrica) y sin dinero. */
function routScene(): GameState {
  const s = blankState();
  changeSettings(s, settingsWith(defaultContent(), { routDefeat: true, upkeep: 0 }));
  for (const team of s.teams) team.funds = 0;
  newUnit(s, SOLDIER, 0, { x: 1, y: 1 });
  return s;
}

/** Una ciudad del enemigo (saca soldados) en una casilla libre. */
function enemyCity(s: GameState): Building {
  const city: Building = { type: 'City', owner: ENEMY, x: 6, y: 6 };
  s.buildings.push(city);
  return city;
}

describe('derrota sin ejercito', () => {
  it('cae quien no tiene unidades ni donde sacar alguna', () => {
    expect(currentDefeat(routScene(), ENEMY)).toBe('routed');
  });

  it('con una unidad, aunque no pueda fabricar, sigue en pie', () => {
    const s = routScene();
    newUnit(s, SOLDIER, ENEMY, { x: 8, y: 8 });
    expect(currentDefeat(s, ENEMY)).toBeNull();
  });

  it('sin unidades sigue en pie si puede reponer: edificio libre que fabrica y dinero', () => {
    const s = routScene();
    // Sin ingresos: solo cuenta el dinero que tiene.
    changeSettings(s, settingsWith(defaultContent(), { routDefeat: true, upkeep: 0, incomeScale: 0 }));
    enemyCity(s);
    teamState(s, ENEMY).funds = SOLDIER.cost;
    expect(currentDefeat(s, ENEMY)).toBeNull();
    teamState(s, ENEMY).funds = SOLDIER.cost - 100;
    expect(currentDefeat(s, ENEMY)).toBe('routed');
  });

  it('cuenta lo que cobra al acabar el dia: con la caja vacia no cae si al dia siguiente puede comprar', () => {
    const s = routScene();
    enemyCity(s); // la ciudad y la Base pagan mas que un soldado
    expect(currentDefeat(s, ENEMY)).toBeNull();
  });

  it('un edificio ocupado por el enemigo no sirve para reponer', () => {
    const s = routScene();
    const city = enemyCity(s);
    newUnit(s, TANK, 0, city);
    expect(currentDefeat(s, ENEMY)).toBe('routed');
  });

  it('destruir la ultima unidad de un bando que no puede reponer gana la partida', () => {
    const s = routScene();
    const tank = newUnit(s, TANK, 0, { x: 5, y: 5 });
    const last = newUnit(s, SOLDIER, ENEMY, { x: 5, y: 6 });
    last.life = 1;
    act(s, 0, { kind: 'attack', uid: tank.uid, target: last.uid });
    expect(matchResult(s)).toEqual({ status: 'decided', winners: [0], reason: 'routed' });
  });

  it('sin Base y sin ejercito cuenta la Base, que va antes (DEFEAT_PRIORITY)', () => {
    const s = routScene();
    enemyCity(s);
    s.buildings = s.buildings.filter((building) => !(building.owner === ENEMY && building.type !== 'City'));
    expect(currentDefeat(s, ENEMY)).toBe('hq');
  });

  it('sin la regla, sin unidades solo cae quien tampoco tiene edificios', () => {
    const s = routScene();
    changeSettings(s, settingsWith(defaultContent(), { routDefeat: false }));
    expect(currentDefeat(s, ENEMY)).toBeNull();
  });
});
