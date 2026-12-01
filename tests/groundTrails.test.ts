import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { newUnit } from '@core/measure';
import { groundTrailOf, printOf, UNIT_TRAIL_TYPES, type GroundTrail } from '../src/view3d/systems/board/groundTrails';
import { boardScene } from '../src/view3d/systems/board/boardScene';
import { blankState, PLAYER, unitTypeNamed } from './helpers';

/** Las marcas de las primeras `times` veces que deja huella. */
const printsOf = (trail: GroundTrail, times: number) => Array.from({ length: times }, (_, count) => printOf(trail, count));

const UNITS = defaultContent().units.list;
const trailOfUnit = (id: string): GroundTrail => {
  const unit = UNITS.find((candidate) => candidate.id === id);
  if (!unit) throw new Error(`no hay unidad ${id}`);
  return groundTrailOf(unit.id, unit.motion);
};

describe('lo que dejan las unidades en el suelo', () => {
  it('las orugas y los coches, dos rodadas a la vez; la moto, una por el centro', () => {
    for (const id of ['Tank', 'Car']) expect(printsOf(trailOfUnit(id), 2).map((print) => print.length)).toEqual([2, 2]);
    expect(printsOf(trailOfUnit('FSoldier'), 3)).toEqual([[0], [0], [0]]);
  });

  it('el aerodeslizador no deja rodadas, pero levanta polvo', () => {
    const hover = trailOfUnit('WTank');
    expect(printsOf(hover, 2)).toEqual([[], []]);
    expect(hover.dust).toBeGreaterThan(0);
  });

  it('la infanteria, un pie y otro, sin polvo; los aviones, nada', () => {
    const feet = trailOfUnit('Soldier');
    const [left, right, leftAgain] = printsOf(feet, 3);
    expect(left).toEqual(leftAgain);
    expect(left).toEqual(right?.map((aside) => -aside));
    expect(feet.dust).toBe(0);
    expect(printsOf(trailOfUnit('Bomber'), 2)).toEqual([[], []]);
  });

  it('lo que va sobre ruedas o cadenas levanta polvo', () => {
    for (const unit of UNITS.filter((candidate) => candidate.motion === 'drive'))
      expect(trailOfUnit(unit.id).dust, unit.id).toBeGreaterThan(0);
  });

  it('las excepciones son unidades que existen', () => {
    const ids = new Set(UNITS.map((unit) => unit.id));
    expect(UNIT_TRAIL_TYPES.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('cada pieza del tablero lleva la suya', () => {
    const s = blankState({ fog: false });
    const biker = newUnit(s, unitTypeNamed('FSoldier'), PLAYER, { x: 2, y: 2 });
    const look = boardScene(s, PLAYER).units.find((unit) => unit.uid === biker.uid);
    expect(look?.trail).toEqual(trailOfUnit('FSoldier'));
  });
});
