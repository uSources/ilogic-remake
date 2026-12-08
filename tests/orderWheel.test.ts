import { describe, expect, it } from 'vitest';
import { newUnit } from '@core/measure';
import { wheelOptions } from '../src/view3d/systems/turn/orderWheel';
import { blankState, unitTypeNamed } from './helpers';

const TANK = unitTypeNamed('Tank'),
  SOLDIER = unitTypeNamed('Soldier');

describe('la rueda de ordenes de los pulsos', () => {
  it('sobre un enemigo a la vista, perseguirlo va lo primero (despues de ir)', () => {
    const s = blankState();
    const tank = newUnit(s, TANK, 0, { x: 5, y: 5 });
    const foe = newUnit(s, SOLDIER, 1, { x: 7, y: 5 });
    expect(wheelOptions(s, 0, [tank], foe)).toEqual(['goHere', 'orderToHunt', 'orderToAttack', 'orderToDefend']);
  });

  it('en una casilla vacia no se puede perseguir', () => {
    const s = blankState();
    const tank = newUnit(s, TANK, 0, { x: 5, y: 5 });
    expect(wheelOptions(s, 0, [tank], { x: 12, y: 12 })).not.toContain('orderToHunt');
  });
});
