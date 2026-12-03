/**
 * [CAMBIO] Los complejos (regla `buildingLayout` = 'complexes'): en vez de edificios neutrales sueltos,
 * los grupos de complexes.json, cada uno un sector de la escaramuza de frente (docs/PLAN-FRENTE.md).
 * El generador apunta cada uno en la partida (`s.complexes`) con la casilla de su corazon.
 *
 * Lo que dice cada complejo se cumple con una entrada por clase: su forma, en `SHAPE_SPOTS`; donde va,
 * en `COMPLEX_PLACEMENTS`. Los justos (`fair`) van por tandas: el mismo complejo una vez para cada
 * equipo, a los mismos pasos a pie de su Base y con la misma ventaja sobre las demas. Asi ningun bando
 * tiene mas complejos ni mas cerca que otro.
 */
import { terrainAt } from '../gameContent';
import { entryOf, type ComplexPlacement, type ComplexShapeDef, type ComplexType } from '../content';
import { diamond, manhattan, posOf } from '../geom';
import { mapGrid } from '../mapGrid';
import { distanceMap } from '../rules/distance';
import { buildingAt } from '../rules/queries';
import { minBy } from '../util/pick';
import { randomInt, shuffleInPlace, weightedPick } from '../util/random';
import type { GameState, MapComplex, Pos, Rng, TeamId } from '../model';
import { areaScale, landMovementOf, ORIGINAL_MAP_SIDE, settingsOf } from './common';

/** Una casilla donde podria ir un corazon y los pasos a pie desde la Base de cada equipo (en su orden). */
interface Site {
  pos: Pos;
  steps: number[];
}

/** Lo que se va llenando al poner los complejos de un mapa. */
interface Layout {
  s: GameState;
  rng: Rng;
  /** Las casillas posibles, en un orden al azar (asi un empate se decide al azar). */
  sites: Site[];
  /** Los complejos ya puestos (los de la partida). */
  placed: MapComplex[];
  /** Distancia minima entre corazones, y de un corazon a una Base, ya escalada al mapa. */
  spacing: number;
}

/** Casillas de primera copia que se prueban en una tanda antes de dejarla (para no recorrer el mapa entero). */
const MAX_ROUND_TRIES = 40;
/** Complejos que se sortean sin que salga ninguno antes de dar el mapa por lleno. */
const MAX_FAILED_PICKS = 20;

const numbersOf = (s: GameState) => settingsOf(s).complexes;

/** Una medida de mapgen.json (pensada para un mapa de 32) escalada con el lado del mapa. */
const scaledToSide = (s: GameState, length: number) => Math.max(1, Math.round((length * mapGrid(s).width) / ORIGINAL_MAP_SIDE));

/** Cuantos complejos de cada numero de mapgen.json caben en este mapa (se escala con la superficie). */
const scaledCount = (s: GameState, count: number) => Math.round(count * areaScale(mapGrid(s)));

const isFreeToBuild = (s: GameState, pos: Pos) => terrainAt(s, pos).buildable && !buildingAt(s, pos);

/** Donde puede ir cada edificio de un complejo con esa forma: las casillas candidatas y si se eligen al azar. */
interface ShapeSpots<Shape> {
  /** Las casillas libres para los demas edificios (en orden de edificio si no se eligen al azar), o null si no caben. */
  spots(s: GameState, heart: Pos, shape: Shape, count: number): Pos[] | null;
  shuffled: boolean;
}

/** Donde van los edificios de cada forma (complexes.json, "shape"). */
const SHAPE_SPOTS: { readonly [K in ComplexShapeDef['kind']]: ShapeSpots<Extract<ComplexShapeDef, { kind: K }>> } = {
  around: {
    spots: (s, heart, shape, count) => {
      const free = [...diamond(mapGrid(s), heart, 1, shape.radius)].filter((pos) => isFreeToBuild(s, pos));
      return free.length >= count ? free : null;
    },
    shuffled: true,
  },
  fixed: {
    spots: (s, heart, shape) => {
      const spots = shape.offsets.map(([dx, dy]) => ({ x: heart.x + dx, y: heart.y + dy }));
      return spots.every((pos) => mapGrid(s).contains(pos) && isFreeToBuild(s, pos)) ? spots : null;
    },
    shuffled: false,
  },
};

/** Las casillas para los demas edificios de `complex` con el corazon en `heart`, o null si no caben. */
function spotsFor(s: GameState, heart: Pos, complex: ComplexType): Pos[] | null {
  // TypeScript no sabe que la entrada de cada forma recibe una forma de esa misma clase.
  const shape = SHAPE_SPOTS[complex.shape.kind] as ShapeSpots<ComplexShapeDef>;
  return shape.spots(s, heart, complex.shape, complex.buildings.length);
}

/** Las casillas donde podria ir un corazon: libres, a las que se llega a pie desde todas las Bases y lejos de ellas. */
function sitesOf(s: GameState, homes: readonly Pos[], spacing: number): Site[] {
  const walking = homes.map((home) => distanceMap(s, home, landMovementOf(s)));
  const sites: Site[] = [];
  for (const { pos } of mapGrid(s).cells()) {
    const steps = walking.map((distances) => distances.at(pos));
    const isReachable = steps.every(Number.isFinite);
    const isFarFromHomes = homes.every((home) => manhattan(pos, home) >= spacing);
    if (isReachable && isFarFromHomes && isFreeToBuild(s, pos)) sites.push({ pos, steps });
  }
  return sites;
}

/** La Base mas cercana a pie (su puesto en la lista). */
function nearestHome(site: Site): number {
  return site.steps.indexOf(Math.min(...site.steps));
}

/** Los pasos de ventaja de la Base `home` sobre la siguiente mas cercana. */
function leadOf(site: Site, home: number): number {
  const others = site.steps.filter((_, index) => index !== home);
  return Math.min(...others) - (site.steps[home] ?? 0);
}

/** El complejo cabe con el corazon en `site`: la casilla sigue libre, esta lejos de los demas y su forma cabe. */
function fits(layout: Layout, site: Site, complex: ComplexType): boolean {
  const { s, placed, spacing } = layout;
  if (!isFreeToBuild(s, site.pos) || placed.some(({ heart }) => manhattan(heart, site.pos) < spacing)) return false;
  return spotsFor(s, site.pos, complex) !== null;
}

/** Pone los edificios de un complejo (de `owner`) y lo apunta en la partida. Ya se ha comprobado que cabe. */
function build(s: GameState, rng: Rng, heart: Pos, complex: ComplexType, owner: TeamId | null): void {
  const spots = spotsFor(s, heart, complex) ?? [];
  if (SHAPE_SPOTS[complex.shape.kind].shuffled) shuffleInPlace(spots, rng);
  const placing = [{ id: complex.heart, spot: heart }, ...complex.buildings.map((id, index) => ({ id, spot: spots[index]! }))];
  for (const { id, spot } of placing)
    s.buildings.push({ type: entryOf(s.content.buildings, id, 'edificio').id, owner, x: spot.x, y: spot.y });
  (s.complexes ??= []).push({ type: complex.id, heart: posOf(heart) });
}

/** Lo que se le pide a cada copia de una tanda: los pasos desde su Base y la ventaja sobre las demas. */
interface RoundTarget {
  steps: number;
  lead: number;
}

/** Lo que se aparta `site` de la tanda, visto desde la Base `home`. */
const mismatch = (site: Site, home: number, target: RoundTarget) =>
  Math.abs((site.steps[home] ?? 0) - target.steps) + Math.abs(leadOf(site, home) - target.lead);

/** Deja el mapa como estaba antes de una tanda que no ha salido. */
function undoRound(layout: Layout, built: number, placed: number): void {
  layout.s.buildings.length = built;
  layout.placed.length = placed;
}

/**
 * Una tanda con la primera copia en `first`: las demas, cada una en la casilla cerca de su Base que mas
 * se parece. Si alguna no cabe o se aparta mas de lo que admite mapgen.json ("fairness"), se deshace
 * la tanda entera (si no, un bando tendria mas o mas cerca).
 */
function tryRound(layout: Layout, first: Site, complex: ComplexType): boolean {
  const { s, sites, rng } = layout;
  const before = { built: s.buildings.length, placed: layout.placed.length };
  const target: RoundTarget = { steps: first.steps[0] ?? 0, lead: leadOf(first, 0) };
  build(s, rng, first.pos, complex, null);
  for (let home = 1; home < first.steps.length; home++) {
    const candidates = sites.filter((site) => nearestHome(site) === home && fits(layout, site, complex));
    const mirror = minBy(candidates, (site) => mismatch(site, home, target));
    if (!mirror || mismatch(mirror, home, target) > numbersOf(s).fairness) {
      undoRound(layout, before.built, before.placed);
      return false;
    }
    build(s, rng, mirror.pos, complex, null);
  }
  return true;
}

/** Lo que se aparta `site` del medio: la diferencia entre la Base mas cercana y la mas lejana. */
const spreadOf = (site: Site) => Math.max(...site.steps) - Math.min(...site.steps);

/** Como se pone un complejo neutral: cuantas copias salen de una vez y donde. */
interface Placement {
  copies(teams: number): number;
  place(layout: Layout, complex: ComplexType): boolean;
}

/** Donde va cada complejo (complexes.json, "placement"). */
const COMPLEX_PLACEMENTS: Readonly<Record<ComplexPlacement, Placement>> = {
  /** Una tanda: se prueba la primera copia en casillas al azar de las mas cercanas a la primera Base. */
  fair: {
    copies: (teams) => teams,
    place: (layout, complex) => {
      const firsts = layout.sites.filter((site) => nearestHome(site) === 0 && fits(layout, site, complex));
      return firsts.slice(0, MAX_ROUND_TRIES).some((first) => tryRound(layout, first, complex));
    },
  },
  /** Uno en el medio: donde los pasos desde todas las Bases se parecen mas, si se parecen bastante. */
  middle: {
    copies: () => 1,
    place: (layout, complex) => {
      const middle = minBy(
        layout.sites.filter((site) => fits(layout, site, complex)),
        spreadOf,
      );
      if (!middle || spreadOf(middle) > numbersOf(layout.s).fairness) return false;
      build(layout.s, layout.rng, middle.pos, complex, null);
      return true;
    },
  },
};

/** Como se pone `complex` con `left` complejos por poner: si ya no cabe una tanda entera, uno en el medio. */
function placementFor(complex: ComplexType, left: number, teams: number): Placement {
  const placement = COMPLEX_PLACEMENTS[complex.placement];
  return placement.copies(teams) <= left ? placement : COMPLEX_PLACEMENTS.middle;
}

/** Un complejo neutral al azar de los que pueden salir: de este tema y sin pasar de su limite. */
function pickComplex(s: GameState, rng: Rng, chosen: ReadonlyMap<string, number>): ComplexType | null {
  const allowed = s.content.complexes.list.filter(
    (complex) => !complex.isHome && (complex.themes?.includes(s.theme) ?? true) && (chosen.get(complex.id) ?? 0) < complex.limit,
  );
  return weightedPick(allowed, (complex) => complex.weight, rng, null);
}

/** La Base de cada equipo, en su orden: el corazon de su complejo de salida (ya puesto). */
function homesOf(s: GameState): Pos[] {
  const heart = s.content.homeComplex.heart;
  return s.teams.map(({ id }) => {
    const home = s.buildings.find((building) => building.owner === id && building.type === heart);
    if (!home) throw new Error('Paso de mapa fuera de orden: el equipo aun no tiene su complejo de salida');
    return posOf(home);
  });
}

/** Apunta el complejo de salida de `team`, ya puesto en su zona (`placeStartingBuildings`). */
export function recordHomeComplex(s: GameState, team: TeamId): void {
  const home = s.content.homeComplex;
  const heart = s.buildings.find((building) => building.owner === team && building.type === home.heart);
  if (!heart) throw new Error(`El equipo ${team} no tiene el corazon de su complejo de salida`);
  (s.complexes ??= []).push({ type: home.id, heart: posOf(heart) });
}

/** Los edificios del complejo de salida, el corazon primero (lo que pone cada equipo en su zona). */
export const homeBuildings = (s: GameState): string[] => [s.content.homeComplex.heart, ...s.content.homeComplex.buildings];

/** Como acabo el reparto: se pusieron todos, no quedaban complejos que pudieran salir o no habia sitio. */
type FillEnd = 'done' | 'exhausted' | 'noRoom';

/** Pone complejos al azar hasta llegar a `wanted` (contando cada copia de una tanda). */
function fill(layout: Layout, wanted: number, teams: number): FillEnd {
  const chosen = new Map<string, number>();
  let left = wanted;
  for (let failures = 0; failures < MAX_FAILED_PICKS;) {
    if (left <= 0) return 'done';
    const complex = pickComplex(layout.s, layout.rng, chosen);
    if (!complex) return 'exhausted';
    const placement = placementFor(complex, left, teams);
    if (!placement.place(layout, complex)) {
      failures++;
      continue;
    }
    chosen.set(complex.id, (chosen.get(complex.id) ?? 0) + 1);
    left -= placement.copies(teams);
  }
  return 'noRoom';
}

/**
 * Pone los complejos neutrales entre las Bases (ya puestas). Devuelve false si no hay sitio para los
 * que pide mapgen.json como minimo: entonces se genera otro mapa. Si es que complexes.json no da para
 * mas (por sus limites o sus temas), el mapa vale con los que haya.
 */
export function placeComplexes(s: GameState, rng: Rng): boolean {
  const homes = homesOf(s);
  const [minCount, maxCount] = numbersOf(s).count;
  const spacing = scaledToSide(s, numbersOf(s).spacing);
  const wanted = randomInt(rng, scaledCount(s, minCount), scaledCount(s, maxCount));
  const sites = sitesOf(s, homes, spacing);
  shuffleInPlace(sites, rng);
  const layout: Layout = { s, rng, sites, placed: (s.complexes ??= []), spacing };
  const before = layout.placed.length;
  const end = fill(layout, wanted, homes.length);
  return end !== 'noRoom' || layout.placed.length - before >= scaledCount(s, minCount);
}
