import { describe, expect, it } from 'vitest';
import { loadContent, readContentFiles, validateContent, type ComplexDef, type Content, type GameContent } from '@core/content';
import { defaultContent } from '@core/content/default';
import { createMatch } from '@core/defaultGames';
import { manhattan, samePos } from '@core/geom';
import { generateGame } from '@core/mapgen';
import { skirmishConfig } from '@core/match';
import { settingsWith } from '@core/matchSettings';
import type { GameState, MapComplex } from '@core/model';
import { distanceMap } from '@core/rules/distance';
import { deserialize, serialize } from '@core/save';
import { duel } from '@core/teams';
import { seededRng } from '@core/util/random';

/** [CAMBIO] Con `buildingLayout` = 'complexes', los edificios salen en los complejos de complexes.json. */

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const SIZES = [20, 32];
const NUMBERS = defaultContent().mapgen.complexes;
/** Lo mas lejos del corazon que puede ir un edificio de su complejo (content/complexes.ts). */
const MAX_REACH = 4;

const matchOf = (seed: number, size: number): GameState =>
  createMatch(skirmishConfig({ seed, size, teams: duel('ai', 'ai'), settingChanges: { buildingLayout: 'complexes' } }));

/** Un mapa con complejos y otro contenido. */
const generatedWith = (content: GameContent, seed = 1): GameState =>
  generateGame(seededRng(seed), {
    size: 32,
    settings: settingsWith(content, { buildingLayout: 'complexes' }),
    content,
    teams: duel('ai', 'ai'),
  });

const complexType = (s: GameState, complex: MapComplex) => s.content.complexes.byId[complex.type]!;
const neutralComplexes = (s: GameState) => (s.complexes ?? []).filter((complex) => !complexType(s, complex).isHome);
const sizeOf = (s: GameState, complex: MapComplex) => complexType(s, complex).buildings.length + 1;

function eachMap(check: (s: GameState) => void): void {
  for (const size of SIZES) for (const seed of SEEDS) check(matchOf(seed, size));
}

/** El contenido del juego con estos complejos en vez de los suyos (el de salida se queda). */
function withComplexes(...extra: ComplexDef[]): Content {
  const files = readContentFiles();
  return { ...files, complexes: [...files.complexes.filter((complex) => complex.home), ...extra] };
}

describe('complejos: los edificios en grupos de complexes.json', () => {
  it('cada edificio es de un complejo apuntado, con su corazon en su casilla', () => {
    eachMap((s) => {
      const complexes = s.complexes ?? [];
      expect(complexes.reduce((total, complex) => total + sizeOf(s, complex), 0)).toBe(s.buildings.length);
      for (const complex of complexes)
        expect(s.buildings.find((building) => samePos(building, complex.heart))?.type).toBe(complexType(s, complex).heart);
      for (const building of s.buildings) expect(complexes.some(({ heart }) => manhattan(heart, building) <= MAX_REACH)).toBe(true);
    });
  });

  it('cada equipo tiene su complejo de salida, con su Base de corazon', () => {
    eachMap((s) => {
      const homes = (s.complexes ?? []).filter((complex) => complexType(s, complex).isHome);
      expect(homes.map(({ heart }) => s.buildings.find((building) => samePos(building, heart))?.owner)).toEqual([0, 1]);
    });
  });

  it('ningun bando tiene los complejos mas cerca: los pasos desde cada Base suman casi lo mismo', () => {
    eachMap((s) => {
      const [first, second] = s.teams.map(({ id }) => {
        const base = s.buildings.find((building) => building.owner === id && building.type === s.content.hq.id)!;
        return distanceMap(s, base, s.content.mapgen.landMovement);
      });
      const neutrals = neutralComplexes(s);
      expect(neutrals.length).toBeGreaterThan(0);
      const difference = neutrals.reduce((total, { heart }) => total + first!.at(heart) - second!.at(heart), 0);
      expect(Math.abs(difference)).toBeLessThanOrEqual(neutrals.length * NUMBERS.fairness);
    });
  });

  it('cada complejo de complexes.json cabe en un mapa', () => {
    for (const complex of readContentFiles().complexes.filter((entry) => !entry.home)) {
      const s = generatedWith(loadContent(withComplexes(complex)));
      expect(neutralComplexes(s).length, complex.id).toBeGreaterThan(0);
    }
  });

  it('un complejo nuevo solo con el JSON sale en el mapa, con su forma fija', () => {
    const fort: ComplexDef = {
      id: 'Fort',
      name: { es: 'Fuerte', en: 'Fort' },
      heart: 'Stronghold',
      buildings: ['Factory', 'Airport'],
      shape: {
        kind: 'fixed',
        offsets: [
          [1, 0],
          [-1, 0],
        ],
      },
      gives: [{ kind: 'reserve', amount: 300 }],
    };
    const s = generatedWith(loadContent(withComplexes(fort)));
    const forts = neutralComplexes(s);
    expect(forts.length).toBeGreaterThan(0);
    for (const { heart } of forts) {
      expect(s.buildings.find((building) => building.x === heart.x + 1 && building.y === heart.y)?.type).toBe('Factory');
      expect(s.buildings.find((building) => building.x === heart.x - 1 && building.y === heart.y)?.type).toBe('Airport');
    }
  });

  it('un complejo solo de un tema no sale en los demas', () => {
    const snowy: ComplexDef = { id: 'Snowy', name: { es: 'N', en: 'N' }, heart: 'Stronghold', buildings: [], themes: ['Snowy'], gives: [] };
    const plain: ComplexDef = { id: 'Plain', name: { es: 'L', en: 'L' }, heart: 'Stronghold', buildings: ['City'], gives: [] };
    for (const seed of SEEDS) {
      const s = generatedWith(loadContent(withComplexes(snowy, plain)), seed);
      if (s.theme !== 'Snowy') expect(neutralComplexes(s).every((complex) => complex.type === 'Plain')).toBe(true);
    }
  });

  it('explica lo que esta mal en complexes.json', () => {
    const files = withComplexes({
      id: 'Broken',
      name: { es: 'Roto', en: 'Broken' },
      heart: 'Castle',
      buildings: ['City'],
      shape: { kind: 'fixed', offsets: [] },
      gives: [
        { kind: 'gold' as 'reserve', amount: 1 },
        { kind: 'unit', unit: 'Dragon', every: 0 },
      ],
    });
    const errors = validateContent(files);
    expect(errors).toContain('complejo Broken: heart nombra el edificio "Castle", que no existe');
    expect(errors).toContain('complejo Broken: shape.offsets tiene que tener un sitio por edificio de buildings');
    expect(errors).toContain('complejo Broken: gives[0].kind tiene que ser reserve, unit');
    expect(errors.some((error) => error.startsWith('complejo Broken: gives[1].unit'))).toBe(true);
    expect(errors.some((error) => error.startsWith('complejo Broken: gives[1].every'))).toBe(true);
  });

  it('los complejos se guardan con la partida', () => {
    const s = matchOf(1, 20);
    expect(deserialize(serialize(s), s.content)?.complexes).toEqual(s.complexes);
  });

  it('sin la regla, los edificios salen sueltos como siempre y no hay complejos', () => {
    const s = createMatch(skirmishConfig({ seed: 1, teams: duel('ai', 'ai') }));
    expect(s.settings.buildingLayout).toBe('scattered');
    expect(s.complexes).toBeUndefined();
  });
});
