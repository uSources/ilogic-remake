import { describe, expect, it } from 'vitest';
import type { Impact } from '../src/view3d/systems/battle/battleFire';
import { landingEffects, muzzleEffects, type ShotEffect } from '../src/view3d/systems/battle/shotEffects';
import { volleyMoments } from '../src/view3d/systems/battle/shotMoments';
import { WEAPONS } from '../src/view3d/systems/battle/weapons';

const kindsOf = (effects: readonly ShotEffect[]): string[] =>
  effects.map((effect) => (effect.kind === 'puffs' ? effect.puff : effect.kind));
const powerOf = (effects: readonly ShotEffect[]): number =>
  effects.reduce((sum, effect) => sum + (effect.kind === 'sparks' ? effect.power : effect.kind === 'blast' ? effect.size : 0), 0);

describe('lo que se ve de cada disparo', () => {
  it('en la boca, el fogonazo; y su humo, si su arma echa', () => {
    expect(kindsOf(muzzleEffects(WEAPONS.rifle.look))).toEqual(['sparks']);
    expect(kindsOf(muzzleEffects(WEAPONS.cannon.look))).toEqual(['sparks', 'gunSmoke']);
    expect(muzzleEffects(WEAPONS.howitzer.look)).toContainEqual({
      kind: 'puffs',
      puff: 'gunSmoke',
      count: WEAPONS.howitzer.look.muzzleSmoke,
    });
  });

  it('al llegar, como acaba su arma: chispas, una explosion o la nube negra del antiaereo', () => {
    expect(kindsOf(landingEffects(WEAPONS.rifle.arrival, 'hit', false))).toEqual(['sparks']);
    expect(kindsOf(landingEffects(WEAPONS.bomb.arrival, 'hit', false))).toEqual(['blast']);
    expect(kindsOf(landingEffects(WEAPONS.flak.arrival, 'hit', true))).toEqual(['flak', 'sparks']);
  });

  it('lo que falla en el suelo levanta polvo; en el aire, no', () => {
    expect(kindsOf(landingEffects(WEAPONS.cannon.arrival, 'miss', false))).toEqual(['dust', 'blast']);
    expect(kindsOf(landingEffects(WEAPONS.flak.arrival, 'miss', true))).toEqual(['flak', 'sparks']);
  });

  it('un critico se ve mas que un golpe, y un golpe mas que un fallo', () => {
    for (const weapon of [WEAPONS.rifle, WEAPONS.missile]) {
      const power = (impact: Impact) => powerOf(landingEffects(weapon.arrival, impact, true));
      expect(power('miss')).toBeLessThan(power('hit'));
      expect(power('hit')).toBeLessThan(power('critical'));
    }
  });

  it('una andanada trae lo de la boca y lo de cada forma de acabar; al cruzar, nada', () => {
    const moments = volleyMoments(WEAPONS.mortar, false, { shot: 'shot_mortar', landing: 'hit_armor' });
    expect(moments.muzzle.effects).toEqual(muzzleEffects(WEAPONS.mortar.look));
    expect(moments.crossing.effects).toEqual([]);
    expect(moments.landing.critical.effects).toEqual(landingEffects(WEAPONS.mortar.arrival, 'critical', false));
  });
});
