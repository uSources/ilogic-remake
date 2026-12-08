import { describe, expect, it } from 'vitest';
import { newUnit } from '@core/measure';
import { Travellers } from '../src/view3d/systems/pulse/travellers';
import { act, blankState, PLAYER, unitTypeNamed } from './helpers';

/** [EXPERIMENTO] Pulsos: las mandadas «Ir aqui» hacen el ultimo trozo cuando ya llegan. */

const SOLDIER = unitTypeNamed('Soldier');
const NEAR = { x: 11, y: 10 };
const FAR = { x: 25, y: 10 };

describe('las mandadas ir alli', () => {
  it('la que ya llega da su ultimo trozo una vez, y despues se olvida', () => {
    const s = blankState();
    const unit = newUnit(s, SOLDIER, PLAYER, { x: 10, y: 10 });
    const travellers = new Travellers();
    travellers.remember(unit.uid, NEAR);
    const move = travellers.nextArrival(s, PLAYER);
    expect(move).toMatchObject({ kind: 'move', uid: unit.uid, to: NEAR });
    act(s, PLAYER, move!);
    expect(travellers.nextArrival(s, PLAYER)).toBeNull();
  });

  it('la que sigue de viaje (con la orden de ir alli) espera', () => {
    const s = blankState();
    const unit = newUnit(s, SOLDIER, PLAYER, { x: 10, y: 10 });
    unit.standingOrder = { kind: 'goto', at: FAR };
    const travellers = new Travellers();
    travellers.remember(unit.uid, FAR);
    expect(travellers.nextArrival(s, PLAYER)).toBeNull();
    delete unit.standingOrder;
    unit.x = FAR.x - 1;
    expect(travellers.nextArrival(s, PLAYER)).toMatchObject({ kind: 'move', to: FAR });
  });

  it('la que tiene otra orden, o ya no esta, se olvida', () => {
    const s = blankState();
    const unit = newUnit(s, SOLDIER, PLAYER, { x: 10, y: 10 });
    unit.standingOrder = { kind: 'defend', at: { x: 10, y: 10 } };
    const travellers = new Travellers();
    travellers.remember(unit.uid, NEAR);
    travellers.remember(999, NEAR);
    expect(travellers.nextArrival(s, PLAYER)).toBeNull();
    delete unit.standingOrder;
    expect(travellers.nextArrival(s, PLAYER)).toBeNull();
  });
});
