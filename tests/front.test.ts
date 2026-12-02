import { describe, expect, it } from 'vitest';
import { createMatch } from '@core/defaultGames';
import { rematchOf, skirmishConfig } from '@core/match';
import type { GameState } from '@core/model';
import { incomeOf, isRuleOn, projectedIncome, sectorOwner } from '@core/rules';
import { sectorReserve } from '@core/ruleModules/sectorReserve';
import { endRound } from '@core/rules/round';
import { duel, teamState } from '@core/teams';

/** [CAMBIO] La escaramuza de frente (docs/PLAN-FRENTE.md): sin dinero, con la reserva que dan los sectores. */

const frontMatch = (seed = 1): GameState => createMatch(skirmishConfig({ seed, size: 20, mode: 'front', teams: duel('ai', 'ai') }));

const complexType = (s: GameState, type: string) => s.content.complexes.byId[type]!;
/** Lo que dan al dia los sectores de `team`. */
const sectorsOf = (s: GameState, team: number) =>
  (s.complexes ?? [])
    .filter((complex) => sectorOwner(s, complex) === team)
    .reduce((total, complex) => total + sectorReserve(complexType(s, complex.type)), 0);

describe('escaramuza de frente', () => {
  it('es un modo con sus reglas: complejos, sin cobrar por edificios, sin mantenimiento ni mando', () => {
    const s = frontMatch();
    expect(s.mode).toBe('front');
    expect(s.settings.buildingLayout).toBe('complexes');
    expect(s.complexes?.length).toBeGreaterThan(2);
    expect(isRuleOn(s, 'sectorReserve')).toBe(true);
    for (const module of ['buildingIncome', 'upkeep', 'commandPoints'] as const) expect(isRuleOn(s, module), module).toBe(false);
  });

  it('se empieza con la reserva del modo, aunque se pida otro dinero', () => {
    const s = createMatch(skirmishConfig({ seed: 1, mode: 'front', teams: duel('ai', 'ai'), settingChanges: { initialFunds: 100 } }));
    expect(s.teams.map((team) => team.funds)).toEqual([15000, 15000]);
  });

  it('al acabar la ronda, cada equipo cobra lo de sus sectores (al empezar, el de salida)', () => {
    const s = frontMatch();
    const home = s.content.homeComplex.gives[0]!.amount;
    expect(incomeOf(s, 0)).toBe(home);
    expect(projectedIncome(s, 0)).toBe(home);
    const before = s.teams.map((team) => team.funds);
    endRound(s);
    expect(s.teams.map((team, index) => team.funds - before[index]!)).toEqual([home, home]);
  });

  it('quien se queda el corazon de un sector cobra tambien lo suyo', () => {
    const s = frontMatch();
    const neutral = s.complexes!.find((complex) => sectorOwner(s, complex) === null)!;
    s.buildings.find((building) => building.x === neutral.heart.x && building.y === neutral.heart.y)!.owner = 0;
    expect(incomeOf(s, 0)).toBe(sectorsOf(s, 0));
    expect(incomeOf(s, 0)).toBeGreaterThan(incomeOf(s, 1));
    const before = teamState(s, 0).funds;
    endRound(s);
    expect(teamState(s, 0).funds - before).toBe(sectorsOf(s, 0));
  });

  it('la revancha sigue siendo de frente', () => {
    expect(rematchOf(frontMatch())?.mode).toBe('front');
  });

  it('la escaramuza de siempre no cambia: cobra por edificios y no por sectores', () => {
    const s = createMatch(skirmishConfig({ seed: 1, teams: duel('ai', 'ai') }));
    expect(isRuleOn(s, 'sectorReserve')).toBe(false);
    expect(isRuleOn(s, 'buildingIncome')).toBe(true);
    expect(rematchOf(s)?.mode).toBe('skirmish');
  });
});
