import { describe, expect, it } from 'vitest';
import { pulsePauses, type PulseSnapshot } from '../src/view3d/systems/pulse/pulsePauses';

/** Una foto a mano: vida por uid, edificios propios y quien va de viaje. */
const snapshot = (life: [number, number][], buildings: string[] = [], travelling: number[] = []): PulseSnapshot => ({
  life: new Map(life),
  buildings: new Set(buildings),
  travelling: new Set(travelling),
});

const full = snapshot([
  [1, 100],
  [2, 100],
]);

describe('la pausa inteligente de los pulsos', () => {
  it('sin cambios no se para', () => {
    expect(pulsePauses(full, full, false)).toEqual({ pauses: [], fighting: false });
  });

  it('se para cuando empieza un combate (te dan o pierdes una unidad)', () => {
    expect(pulsePauses(full, snapshot([[1, 60]]), false)).toEqual({ pauses: ['combat'], fighting: true });
  });

  it('un combate que sigue no para en cada pulso', () => {
    expect(pulsePauses(full, snapshot([[1, 60]]), true)).toEqual({ pauses: [], fighting: true });
  });

  it('perder un edificio para siempre', () => {
    expect(pulsePauses(snapshot([], ['3,4']), snapshot([]), true).pauses).toEqual(['buildingLost']);
  });

  it('se para cuando una unidad viva llega a donde se la mando ir (la muerta no cuenta)', () => {
    const before = snapshot(
      [
        [1, 100],
        [2, 100],
      ],
      [],
      [1, 2],
    );
    expect(pulsePauses(before, snapshot([[1, 100]], [], [1]), true).pauses).toEqual([]);
    expect(pulsePauses(before, snapshot([[1, 100]], [], []), true).pauses).toEqual(['arrived']);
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
    expect(pulsePauses(before, now, false)).toEqual({ pauses: [], fighting: false });
  });
});
