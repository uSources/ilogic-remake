import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { createMatch } from '@core/defaultGames';
import { manhattan } from '@core/geom';
import { skirmishConfig } from '@core/match';
import type { Building, GameState } from '@core/model';
import { distanceMap } from '@core/rules/distance';
import { duel } from '@core/teams';

/** [CAMBIO] Con `buildingLayout` = 'complexes', los edificios neutrales salen en complejos justos (mapgen.json, "complexes"). */

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const SIZES = [20, 32];
const COMPLEXES = defaultContent().mapgen.complexes;
const HEART = COMPLEXES.templates[0]!.buildings[0]!;

const matchOf = (seed: number, size: number): GameState =>
  createMatch(skirmishConfig({ seed, size, teams: duel('ai', 'ai'), settingChanges: { buildingLayout: 'complexes' } }));

const neutrals = (s: GameState): Building[] => s.buildings.filter((building) => building.owner === null);
const heartsOf = (s: GameState): Building[] => neutrals(s).filter((building) => building.type === HEART);
const homesOf = (s: GameState): Building[] => s.teams.map(({ id }) => s.buildings.find((building) => building.owner === id)!);

function eachMap(check: (s: GameState) => void): void {
  for (const size of SIZES) for (const seed of SEEDS) check(matchOf(seed, size));
}

describe('complejos: los edificios neutrales en grupos', () => {
  it('todas las plantillas empiezan por el mismo corazon', () => {
    for (const template of COMPLEXES.templates) expect(template.buildings[0]).toBe(HEART);
  });

  it('cada edificio neutral esta junto al corazon de su complejo', () => {
    eachMap((s) => {
      const hearts = heartsOf(s);
      expect(hearts.length).toBeGreaterThan(0);
      for (const building of neutrals(s)) expect(hearts.some((heart) => manhattan(heart, building) <= COMPLEXES.radius)).toBe(true);
    });
  });

  it('los corazones estan separados entre si', () => {
    eachMap((s) => {
      const hearts = heartsOf(s);
      for (const heart of hearts) for (const other of hearts) if (heart !== other) expect(manhattan(heart, other)).toBeGreaterThan(1);
    });
  });

  it('ningun bando tiene los complejos mas cerca: los pasos desde cada Base suman casi lo mismo', () => {
    eachMap((s) => {
      const [first, second] = homesOf(s).map((home) => distanceMap(s, home, s.content.mapgen.landMovement));
      const hearts = heartsOf(s);
      const difference = hearts.reduce((total, heart) => total + first!.at(heart) - second!.at(heart), 0);
      expect(Math.abs(difference)).toBeLessThanOrEqual(hearts.length * COMPLEXES.fairness);
    });
  });

  it('sin el ajuste, los edificios salen sueltos como siempre', () => {
    expect(createMatch(skirmishConfig({ seed: 1, teams: duel('ai', 'ai') })).settings.buildingLayout).toBe('scattered');
  });
});
