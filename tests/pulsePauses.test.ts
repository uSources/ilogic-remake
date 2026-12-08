import { describe, expect, it } from 'vitest';
import { NOBODY_FIGHTING, pulsePauses, type PulseSnapshot } from '../src/view3d/systems/pulse/pulsePauses';

/** Una foto a mano: vida por uid, edificios propios y quien lleva orden. */
const snapshot = (life: [number, number][], buildings: string[] = [], withOrder: number[] = []): PulseSnapshot => ({
  life: new Map(life),
  buildings: new Set(buildings),
  withOrder: new Set(withOrder),
});

const full = snapshot([
  [1, 100],
  [2, 100],
]);

describe('la pausa inteligente de los pulsos', () => {
  it('sin cambios no se para', () => {
    expect(pulsePauses(full, full, NOBODY_FIGHTING)).toEqual({ pauses: [], fighting: new Set() });
  });

  it('se para cuando atacan a una unidad (le dan o la pierdes)', () => {
    expect(pulsePauses(full, snapshot([[1, 60]]), NOBODY_FIGHTING)).toEqual({ pauses: ['combat'], fighting: new Set([1, 2]) });
  });

  it('una pelea que sigue no para en cada pulso', () => {
    const now = snapshot([
      [1, 60],
      [2, 100],
    ]);
    expect(pulsePauses(full, now, new Set([1]))).toEqual({ pauses: [], fighting: new Set([1]) });
  });

  it('atacar a otra unidad en plena pelea si para', () => {
    const now = snapshot([
      [1, 60],
      [2, 70],
    ]);
    expect(pulsePauses(full, now, new Set([1])).pauses).toEqual(['combat']);
  });

  it('perder un edificio para siempre', () => {
    expect(pulsePauses(snapshot([], ['3,4']), snapshot([]), NOBODY_FIGHTING).pauses).toEqual(['buildingLost']);
  });

  it('se para cuando una unidad viva cumple su orden (la muerta no cuenta)', () => {
    const before = snapshot(
      [
        [1, 100],
        [2, 100],
      ],
      [],
      [1, 2],
    );
    expect(pulsePauses(before, snapshot([[1, 100]], [], [1]), new Set([2])).pauses).toEqual([]);
    expect(pulsePauses(before, snapshot([[1, 100]], [], []), new Set([2])).pauses).toEqual(['orderDone']);
  });

  it('curarse o ganar unidades y edificios no para', () => {
    const before = snapshot([[1, 50]]);
    const now = snapshot(
      [
        [1, 70],
        [2, 100],
      ],
      ['1,1'],
    );
    expect(pulsePauses(before, now, NOBODY_FIGHTING)).toEqual({ pauses: [], fighting: new Set() });
  });
});
