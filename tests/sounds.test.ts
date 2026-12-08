import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SOUND_IDS } from '../src/audio/sounds';
import { SOUND_VARIANTS } from '../src/audio/soundList';
import { variedRate, variedTone } from '../src/audio/toneSpread';
import { nextVariant } from '../src/audio/variants';
import { defaultContent } from '@core/content/default';
import {
  captureSound,
  endSound,
  hitSound,
  menuSound,
  selectSound,
  stepSounds,
  surfaceOf,
  UNIT_SOUND_TYPES,
  unitSounds,
} from '../src/view3d/systems/sound/soundCues';
import { blankState } from './helpers';

describe('efectos de sonido', () => {
  it('cada sonido tiene todos sus WAV', () => {
    const missing = SOUND_IDS.flatMap((sound) =>
      Array.from({ length: SOUND_VARIANTS[sound] }, (_, index) => `public/assets/sfx/${sound}_${index + 1}.wav`),
    ).filter((path) => !existsSync(path));
    expect(missing).toEqual([]);
  });

  it('una variante al azar, nunca la misma dos veces seguidas', () => {
    const rolls = [0, 0.3, 0.6, 0.99];
    expect(new Set(rolls.map((roll) => nextVariant(5, 3, roll)))).toEqual(new Set([1, 2, 4, 5]));
    expect(rolls.map((roll) => nextVariant(4, 0, roll))).toEqual([1, 2, 3, 4]);
    expect(rolls.map((roll) => nextVariant(1, 1, roll))).toEqual([1, 1, 1, 1]);
  });

  it('un efecto cambia un poco de tono y de volumen cada vez, dentro de su margen', () => {
    expect([0, 0.5, 1].map((roll) => variedRate(1, 0.12, roll))).toEqual([0.88, 1, 1.12]);
    const spread = { rate: 0.08, volume: 0.2 };
    expect(variedTone({ volume: 1, rate: 1 }, spread, 0.5, 0)).toEqual({ volume: 1, rate: 1 });
    expect(variedTone({ volume: 1, rate: 1 }, spread, 0, 1)).toEqual({ volume: 0.8, rate: 0.92 });
    expect(variedTone({ volume: 0.5, rate: 1 }, spread, 1, 0.5).rate).toBeCloseTo(1.08);
  });

  it('cada unidad tiene sus sonidos, y solo dispara la que ataca', () => {
    const units = defaultContent().units.list;
    expect(new Set(UNIT_SOUND_TYPES)).toEqual(new Set(units.map((unit) => unit.id)));
    for (const unit of units) expect(unitSounds(unit.id, unit.motion).shot === null, unit.id).toBe(unit.attack === null);
  });

  it('cada arma suena a lo suyo: el bazuca no es un fusil ni el helicoptero un avion', () => {
    expect(unitSounds('BSoldier', 'march').shot).not.toBe(unitSounds('Soldier', 'march').shot);
    expect(unitSounds('THelicopter', 'fly').step).not.toBe(unitSounds('Fighter', 'fly').step);
    expect(unitSounds('Unknown', 'drive')).toEqual(unitSounds('Unknown', 'drive'));
  });

  it('el jeep y los camiones suenan a lo suyo, arrancan y, al elegirlos, tocan la bocina en vez de hablar', () => {
    const jeep = unitSounds('Car', 'drive');
    const truck = unitSounds('Transport', 'drive');
    expect(jeep.step).not.toBe(truck.step);
    expect(jeep.start).not.toBe(truck.start);
    expect(unitSounds('Tank', 'drive').start).toBeUndefined();
    expect(selectSound('Car', 'drive')).toBe('horn_jeep');
    expect(selectSound('Supplier', 'drive')).toBe('horn_truck');
    expect(selectSound('Tank', 'drive')).toBe('voice_ack_driver');
    expect(selectSound('Soldier', 'march')).toBe('voice_ack_infantry');
  });

  it('a pie, el paso de cada suelo; con ruedas, el motor y lo que añada el suelo', () => {
    const soldier = unitSounds('Soldier', 'march');
    const tank = unitSounds('Tank', 'drive');
    expect(stepSounds(soldier, 'march', 'sand')).toEqual(['step_sand']);
    expect(stepSounds(soldier, 'march', 'shallow')).toEqual(['step_wade']);
    expect(stepSounds(tank, 'drive', 'grass')).toEqual(['step_tracks']);
    expect(stepSounds(tank, 'drive', 'mud')).toEqual(['step_tracks', 'step_mud']);
    expect(stepSounds(unitSounds('Fighter', 'fly'), 'fly', 'water')).toEqual(['step_jet']);
  });

  it('el suelo: el de su terreno, pavimento en los edificios y barro con lluvia', () => {
    const s = blankState();
    s.map[4]![4] = 'Woods';
    s.buildings.push({ type: 'City', x: 6, y: 6, owner: null } as (typeof s.buildings)[number]);
    expect(surfaceOf(s, { x: 4, y: 4 })).toBe('leaves');
    expect(surfaceOf(s, { x: 6, y: 6 })).toBe('concrete');
    s.weather = { ...s.weather!, kind: 'Rain' } as NonNullable<typeof s.weather>;
    expect(surfaceOf(s, { x: 4, y: 4 })).toBe('mud');
  });

  it('el golpe segun a quien le da, y el que no hace nada falla', () => {
    expect(new Set([hitSound('march', 10), hitSound('drive', 10), hitSound('fly', 10)]).size).toBe(3);
    expect(hitSound('drive', 0)).toBe('shot_miss');
  });

  it('la captura acabada, la victoria y los menus suenan distinto de lo demas', () => {
    expect(captureSound(true)).not.toBe(captureSound(false));
    expect(endSound(true)).not.toBe(endSound(false));
    expect(menuSound({ kind: 'move', dx: 1, dy: 0 })).toBe('ui_move');
    expect(menuSound({ kind: 'back' })).toBe('ui_back');
    expect(menuSound({ kind: 'help' })).toBeUndefined();
  });
});
