/**
 * Distancia por tierra (mar o aire, segun el tipo de movimiento) sin limite de pasos: cuantos pasos
 * hay desde una casilla a cada una (Auxiliar.getGroundRange). Lo que corta el paso al medir es una
 * estrategia (`Blockers`): nada, cualquier unidad, o lo que digan las reglas de paso (passBlockers, passage.ts).
 */
import type { MoveType } from '../content';
import { terrainAt } from '../gameContent';
import { neighbors4 } from '../geom';
import { createLayer } from '../mapGrid';
import type { GameState, Pos, Unit } from '../model';
import type { Grid } from '../util/grid';
import { compareKeys, minBy, type SortKey } from '../util/pick';
import { terrainAccess } from './movementProfile';
import { canWalk, occupancy, terrainMoveCost } from './queries';

/** Pasos desde el origen hasta cada casilla: 0 en el propio origen, Infinity donde no se llega. */
export type DistanceMap = Grid<number>;

/** Que casillas cortan el paso al medir distancias. */
export type Blockers = (pos: Pos) => boolean;

/** Nada corta el paso: como si no hubiera unidades (lo que falta hasta un sitio cuando se aparten). */
export const noBlockers: Blockers = () => false;

/** Cualquier unidad en el mapa corta el paso, menos `except` (la que mide desde su sitio). */
export function unitsBlock(s: GameState, except?: Unit): Blockers {
  const occupied = occupancy(s);
  if (except) occupied.set(except, false);
  return (pos) => occupied.at(pos);
}

/**
 * Pasos desde `from` a cada casilla para un tipo de movimiento, sin limite, sin entrar donde corta el
 * paso `blockers` (por defecto nada). El origen no tiene que ser transitable.
 */
export function distanceMap(s: GameState, from: Pos, movement: MoveType, blockers: Blockers = noBlockers): DistanceMap {
  const access = terrainAccess(s, movement);
  const distance = createLayer(s, Infinity);
  distance.set(from, 0);
  // Busqueda en anchura: cada vuelta avanza un paso desde todo lo alcanzado en la anterior.
  let frontier: Pos[] = [from];
  for (let step = 1; frontier.length; step++) {
    const next: Pos[] = [];
    for (const tile of frontier.flatMap((pos) => neighbors4(distance, pos))) {
      if (distance.at(tile) !== Infinity || !access.canEnter(tile) || blockers(tile)) continue;
      distance.set(tile, step);
      next.push(tile);
    }
    frontier = next;
  }
  return distance;
}

/** Lo que cuesta entrar en una casilla al medir (Infinity = no se entra). */
export type EnterCost = (pos: Pos) => number;

/**
 * Lo que cuesta de por si entrar en cada casilla con un tipo de movimiento (terrain.json, "moveCost"),
 * sin el tiempo ni otras reglas de la partida: para medidas que no deben cambiar de un turno a otro.
 */
export function terrainEnterCost(s: GameState, movement: MoveType): EnterCost {
  return (pos) => (canWalk(s, pos, movement) ? terrainMoveCost(movement, terrainAt(s, pos)) : Infinity);
}

/** El origen mas barato de llegar a cada casilla (su puesto en la lista; null donde no se llega) y lo que cuesta. */
export interface NearestSources {
  readonly source: Grid<number | null>;
  readonly cost: Grid<number>;
}

/**
 * Desde varios origenes a la vez: a que origen se llega mas barato desde cada casilla, entrando con
 * `enterCost`. A igual coste, del primero de la lista. Los origenes no tienen que ser transitables.
 */
export function nearestSources(s: GameState, sources: readonly Pos[], enterCost: EnterCost): NearestSources {
  const found: NearestSources = { source: createLayer<number | null>(s, null), cost: createLayer(s, Infinity) };
  const keyOf = (pos: Pos) => bestAt(found, pos);
  const open: Pos[] = [];
  sources.forEach((pos, index) => reach(found, open, pos, [0, index]));
  // Dijkstra sencillo, con el puesto del origen para desempatar: los mapas son pequeños.
  for (let current = takeFirst(open, keyOf); current; current = takeFirst(open, keyOf)) {
    const [cost, source] = bestAt(found, current);
    for (const next of neighbors4(found.cost, current)) reach(found, open, next, [cost + enterCost(next), source]);
  }
  return found;
}

/** Lo mejor apuntado en `pos`: [coste, puesto del origen] ([Infinity, Infinity] si aun no se llega). */
function bestAt(found: NearestSources, pos: Pos): [number, number] {
  return [found.cost.at(pos), found.source.at(pos) ?? Infinity];
}

/** Apunta que se llega a `pos` desde el origen `source` por `cost`, si es mejor que lo que ya tenia. */
function reach(found: NearestSources, open: Pos[], pos: Pos, [cost, source]: [number, number]): void {
  if (cost === Infinity || compareKeys([cost, source], bestAt(found, pos)) >= 0) return;
  if (found.cost.at(pos) === Infinity) open.push(pos);
  found.cost.set(pos, cost);
  found.source.set(pos, source);
}

/** Saca de `open` la casilla con la clave mas baja y la devuelve. */
function takeFirst(open: Pos[], keyOf: (pos: Pos) => SortKey): Pos | null {
  const best = minBy(open, keyOf);
  if (best) open.splice(open.indexOf(best), 1);
  return best;
}
