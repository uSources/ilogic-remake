/**
 * Lineas de suministro: lo que esta unido a la capital de un bando por territorios suyos. Ahi van
 * sus trenes y ahi se reabastecen sus equipos; lo que queda fuera esta aislado. Cortar el frente
 * enemigo por el medio es una jugada en si (idea 35 de docs/IDEAS.md).
 */
import type { FactionId, TerritoryId, WarState } from '../model';
import { capitalOf, neighboursOf, ownerOf } from './world';

/** Los territorios de un bando unidos a su capital (ninguno si ha perdido la capital). */
export function suppliedTerritories(war: WarState, faction: FactionId): Set<TerritoryId> {
  const capital = capitalOf(war, faction);
  if (ownerOf(war, capital) !== faction) return new Set();
  const supplied = new Set([capital]);
  const queue = [capital];
  for (const current of queue) {
    const joined = neighboursOf(war, current).filter((next) => ownerOf(war, next) === faction && !supplied.has(next));
    for (const next of joined) supplied.add(next);
    queue.push(...joined);
  }
  return supplied;
}

export const isSupplied = (war: WarState, faction: FactionId, territory: TerritoryId): boolean =>
  suppliedTerritories(war, faction).has(territory);
