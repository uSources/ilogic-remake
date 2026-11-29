import { describe, expect, it } from 'vitest';
import { newUnit } from '@core/measure';
import { steadyWithLuck } from '@core/damage';
import { combatForecast, criticalOf, engagement, hitChance, tileProtection } from '@core/rules';
import type { GameEvent } from '@core/model';
import { act, blankState, terrainNamed, unitTypeNamed } from './helpers';

const TANK = unitTypeNamed('Tank');
const SOLDIER = unitTypeNamed('Soldier');

describe('el daño firme (damageModel steady)', () => {
  const model = steadyWithLuck(0.09);

  it('es el esperado, redondeado, y de 0 a 9 de suerte a favor con 100 de vida (5 con 50: 4,5 redondeado)', () => {
    expect(model.roll(100, 0.5, { roll: () => 0 })).toBe(50);
    expect(model.roll(100, 0.5, { roll: () => 0.999 })).toBe(59);
    expect(model.roll(50, 0.5, { roll: () => 0.999 })).toBe(30);
    expect(model.mean(100, 0.5)).toBe(54.5);
  });

  it('el reparto suma 1 y solo da de lo esperado a lo esperado mas la suerte', () => {
    const distribution = model.distribution(100, 0.5);
    expect(distribution.reduce((sum, probability) => sum + probability, 0)).toBeCloseTo(1);
    expect(distribution.findIndex((probability) => probability > 0)).toBe(50);
    expect(distribution.length - 1).toBe(59);
  });

  it('la proteccion cuenta segun la vida del defensor: entera, toda; a la mitad, la mitad; sin vida, nada', () => {
    expect(model.cover(0.6, 100)).toBeCloseTo(0.6);
    expect(model.cover(0.6, 50)).toBeCloseTo(0.8);
    expect(model.cover(0.6, 0)).toBeCloseTo(1);
  });

  it('es el de serie: en el bosque protege menos a un tanque tocado que a uno entero', () => {
    const s = blankState({ criticalBonus: 0 });
    s.map[6]![5] = terrainNamed('Woods').id as never;
    const attacker = newUnit(s, TANK, 0, { x: 5, y: 5 });
    const defender = newUnit(s, TANK, 1, { x: 6, y: 5 });
    expect(s.settings.damageModel).toBe('steady');
    expect(tileProtection(s, defender)).toBeLessThan(1);
    const whole = hitChance(s, engagement(attacker, defender));
    defender.life = 30;
    expect(hitChance(s, engagement(attacker, defender))).toBeGreaterThan(whole);
  });

  it('la prevision lo dice casi exacto: del esperado al esperado mas la suerte', () => {
    const s = blankState({ criticalBonus: 0, counterattack: false });
    const attacker = newUnit(s, TANK, 0, { x: 5, y: 5 });
    const defender = newUnit(s, SOLDIER, 1, { x: 6, y: 5 });
    defender.life = 100;
    const forecast = combatForecast(s, engagement(attacker, defender));
    expect(forecast.high - forecast.low).toBeLessThanOrEqual(9);
  });
});

describe('los criticos (criticalBonus)', () => {
  /** Un tanque azul al lado de uno rojo; `partner`, si se dice, al otro lado del rojo. */
  function pincer(partnerTeam: 0 | 1 | null, settings = {}) {
    const s = blankState(settings);
    const attacker = newUnit(s, TANK, 0, { x: 5, y: 5 });
    const defender = newUnit(s, TANK, 1, { x: 6, y: 5 });
    if (partnerTeam !== null) newUnit(s, SOLDIER, partnerTeam, { x: 7, y: 5 });
    return { s, fight: engagement(attacker, defender), attacker, defender };
  }

  it('en pinza: con una unidad propia justo al otro lado del enemigo, el ataque es critico y pega un 50 % mas', () => {
    const { s, fight } = pincer(0);
    expect(criticalOf(s, fight)).toBe('pincer');
    const plain = pincer(null);
    expect(hitChance(s, fight)).toBeCloseTo(hitChance(plain.s, plain.fight) * (1 + s.settings.criticalBonus));
  });

  it('no es pinza si al otro lado hay un enemigo, si no hay nadie o si no esta al lado', () => {
    expect(criticalOf(pincer(1).s, pincer(1).fight)).toBeNull();
    expect(criticalOf(pincer(null).s, pincer(null).fight)).toBeNull();
    const { s, attacker, defender } = pincer(0);
    expect(criticalOf(s, engagement(attacker, defender, { from: { x: 4, y: 5 } }))).toBeNull();
  });

  it('el atacante que iba a moverse no cuenta como su propia pareja', () => {
    const s = blankState();
    const attacker = newUnit(s, TANK, 0, { x: 7, y: 5 });
    const defender = newUnit(s, TANK, 1, { x: 6, y: 5 });
    expect(criticalOf(s, engagement(attacker, defender, { from: { x: 5, y: 5 } }))).toBeNull();
  });

  it('sin la regla (criticalBonus 0) no hay criticos', () => {
    const { s, fight } = pincer(0, { criticalBonus: 0 });
    expect(criticalOf(s, fight)).toBeNull();
  });

  it('el suceso del ataque dice que fue critico, para enseñarlo', () => {
    const { s, attacker, defender } = pincer(0);
    const events = act(s, 0, { kind: 'attack', uid: attacker.uid, target: defender.uid });
    const attack = events.find((event): event is Extract<GameEvent, { kind: 'attack' }> => event.kind === 'attack');
    expect(attack?.combat.critical).toBe('pincer');
  });
});
