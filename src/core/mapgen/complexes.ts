/**
 * [CAMBIO] Los complejos (ajuste `buildingLayout` = 'complexes'): en vez de edificios neutrales
 * sueltos, grupos hechos con las plantillas de mapgen.json ("complexes"), cada uno un sector de la
 * escaramuza de frente (docs/PLAN-FRENTE.md). El primer edificio de la plantilla es el corazon y los
 * demas van alrededor.
 *
 * Se ponen por tandas justas: la misma plantilla una vez para cada equipo, a los mismos pasos a pie de
 * su casa (la Base) y con la misma ventaja sobre las demas casas. Lo que no llega a una tanda va al medio, a
 * igual distancia de todas. Asi ningun bando tiene mas complejos ni mas cerca que otro.
 */
import { terrainAt } from '../gameContent';
import { entryOf, type MapgenSettings } from '../content';
import { diamond, manhattan, posOf } from '../geom';
import { mapGrid } from '../mapGrid';
import { distanceMap } from '../rules/distance';
import { buildingAt } from '../rules/queries';
import { minBy } from '../util/pick';
import { randomInt, shuffleInPlace, weightedPick } from '../util/random';
import type { GameState, Pos, Rng } from '../model';
import { areaScale, landMovementOf, ORIGINAL_MAP_SIDE, settingsOf } from './common';

/** Una plantilla de complejo (mapgen.json, "complexes.templates"). */
type ComplexTemplate = MapgenSettings['complexes']['templates'][number];

/** Una casilla donde podria ir un corazon y los pasos a pie desde la casa de cada equipo (en su orden). */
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
  /** Los corazones ya puestos. */
  hearts: Pos[];
  /** Distancia minima entre corazones, y de un corazon a una casa, ya escalada al mapa. */
  spacing: number;
}

/** Casillas de primera copia que se prueban en una tanda antes de dejarla (para no recorrer el mapa entero). */
const MAX_ROUND_TRIES = 40;

const complexesOf = (s: GameState) => settingsOf(s).complexes;

/** La casa de cada equipo, en su orden: su primer edificio de salida (mapgen.json, "startingBuildings"; la Base). */
function homesOf(s: GameState): Pos[] {
  return s.teams.map(({ id }) => {
    const home = s.buildings.find((building) => building.owner === id);
    if (!home) throw new Error('Paso de mapa fuera de orden: el equipo aun no tiene edificios');
    return posOf(home);
  });
}

/** Una medida de mapgen.json (pensada para un mapa de 32) escalada con el lado del mapa. */
const scaledToSide = (s: GameState, length: number) => Math.max(1, Math.round((length * mapGrid(s).width) / ORIGINAL_MAP_SIDE));

/** Cuantos complejos de cada numero de mapgen.json caben en este mapa (se escala con la superficie). */
const scaledCount = (s: GameState, count: number) => Math.round(count * areaScale(mapGrid(s)));

const isFreeToBuild = (s: GameState, pos: Pos) => terrainAt(s, pos).buildable && !buildingAt(s, pos);

/** Las casillas donde podria ir un corazon: libres, a las que se llega a pie desde todas las casas y lejos de ellas. */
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

/** La casa mas cercana a pie (su puesto en la lista de casas). */
function nearestHome(site: Site): number {
  return site.steps.indexOf(Math.min(...site.steps));
}

/** Los pasos de ventaja de la casa `home` sobre la siguiente mas cercana. */
function leadOf(site: Site, home: number): number {
  const others = site.steps.filter((_, index) => index !== home);
  return Math.min(...others) - (site.steps[home] ?? 0);
}

/** Las casillas libres alrededor de un corazon para el resto del complejo. */
function surroundings(s: GameState, heart: Pos): Pos[] {
  return [...diamond(mapGrid(s), heart, 1, complexesOf(s).radius)].filter((pos) => isFreeToBuild(s, pos));
}

/** El complejo cabe con el corazon en `site`: la casilla sigue libre, hay sitio alrededor y esta lejos de los demas. */
function fits(layout: Layout, site: Site, template: ComplexTemplate): boolean {
  const { s, hearts, spacing } = layout;
  if (!isFreeToBuild(s, site.pos) || hearts.some((heart) => manhattan(heart, site.pos) < spacing)) return false;
  return surroundings(s, site.pos).length >= template.buildings.length - 1;
}

/** Pone el complejo: el corazon en `heart` y los demas edificios alrededor, al azar. */
function build(layout: Layout, heart: Pos, template: ComplexTemplate): void {
  const { s, rng } = layout;
  const around = surroundings(s, heart);
  shuffleInPlace(around, rng);
  const spots = [heart, ...around];
  template.buildings.forEach((id, index) => {
    const spot = spots[index]!;
    const type = entryOf(s.content.buildings, id, 'edificio').id;
    s.buildings.push({ type, owner: null, x: spot.x, y: spot.y });
  });
  layout.hearts.push(heart);
}

/** Lo que se le pide a cada copia de una tanda: los pasos desde su casa y la ventaja sobre las demas. */
interface RoundTarget {
  steps: number;
  lead: number;
}

/** Lo que se aparta `site` de la tanda, visto desde la casa `home`. */
const mismatch = (site: Site, home: number, target: RoundTarget) =>
  Math.abs((site.steps[home] ?? 0) - target.steps) + Math.abs(leadOf(site, home) - target.lead);

/** Deja el mapa como estaba antes de una tanda que no ha salido. */
function undoRound(layout: Layout, built: number, hearts: number): void {
  layout.s.buildings.length = built;
  layout.hearts.length = hearts;
}

/**
 * Una tanda con la primera copia en `first`: las demas, cada una en la casilla cerca de su casa que mas
 * se parece. Si alguna no cabe o se aparta mas de lo que admite mapgen.json ("fairness"), se deshace
 * la tanda entera (si no, un bando tendria mas o mas cerca).
 */
function tryRound(layout: Layout, first: Site, template: ComplexTemplate): boolean {
  const { s, sites } = layout;
  const before = { built: s.buildings.length, hearts: layout.hearts.length };
  const target: RoundTarget = { steps: first.steps[0] ?? 0, lead: leadOf(first, 0) };
  build(layout, first.pos, template);
  for (let home = 1; home < first.steps.length; home++) {
    const candidates = sites.filter((site) => nearestHome(site) === home && fits(layout, site, template));
    const mirror = minBy(candidates, (site) => mismatch(site, home, target));
    if (!mirror || mismatch(mirror, home, target) > complexesOf(s).fairness) {
      undoRound(layout, before.built, before.hearts);
      return false;
    }
    build(layout, mirror.pos, template);
  }
  return true;
}

/**
 * Una tanda: la plantilla una vez por equipo. Se prueba la primera copia en casillas al azar de las
 * mas cercanas a la primera casa, hasta que las demas encuentran sitio parecido.
 */
function placeFairRound(layout: Layout, template: ComplexTemplate): boolean {
  const firsts = layout.sites.filter((site) => nearestHome(site) === 0 && fits(layout, site, template));
  return firsts.slice(0, MAX_ROUND_TRIES).some((first) => tryRound(layout, first, template));
}

/** Lo que se aparta `site` del medio: la diferencia entre la casa mas cercana y la mas lejana. */
const spreadOf = (site: Site) => Math.max(...site.steps) - Math.min(...site.steps);

/** Un complejo en el medio: donde los pasos desde todas las casas se parecen mas, si se parecen bastante. */
function placeMiddle(layout: Layout, template: ComplexTemplate): boolean {
  const middle = minBy(
    layout.sites.filter((site) => fits(layout, site, template)),
    spreadOf,
  );
  if (!middle || spreadOf(middle) > complexesOf(layout.s).fairness) return false;
  build(layout, middle.pos, template);
  return true;
}

function pickTemplate(s: GameState, rng: Rng): ComplexTemplate {
  const template = weightedPick(complexesOf(s).templates, (candidate) => candidate.weight, rng, null);
  if (!template) throw new Error('mapgen.json no tiene plantillas de complejo');
  return template;
}

/**
 * Pone los complejos neutrales entre las casas de los equipos (ya puestas). Devuelve false si no caben
 * los que pide mapgen.json como minimo: entonces se genera otro mapa.
 */
export function placeComplexes(s: GameState, rng: Rng): boolean {
  const homes = homesOf(s);
  const [minCount, maxCount] = complexesOf(s).count;
  const wanted = randomInt(rng, scaledCount(s, minCount), scaledCount(s, maxCount));
  const spacing = scaledToSide(s, complexesOf(s).spacing);
  const sites = sitesOf(s, homes, spacing);
  shuffleInPlace(sites, rng);
  const layout: Layout = { s, rng, sites, hearts: [], spacing };
  const rounds = Math.floor(wanted / homes.length);
  for (let round = 0; round < rounds; round++) placeFairRound(layout, pickTemplate(s, rng));
  for (let left = wanted % homes.length; left > 0; left--) placeMiddle(layout, pickTemplate(s, rng));
  return layout.hearts.length >= scaledCount(s, minCount);
}
