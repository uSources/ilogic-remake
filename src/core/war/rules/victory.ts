/**
 * Como se gana la guerra (decidido, idea 35 de docs/IDEAS.md): conquistando la capital enemiga.
 * Perder la propia es perder la guerra.
 */
import type { FactionId, WarState } from '../model';
import { capitalOf, ownerOf } from './world';

export const holdsCapital = (war: WarState, faction: FactionId): boolean => ownerOf(war, capitalOf(war, faction)) === faction;

/** El bando que ha ganado: el unico que sigue teniendo su capital (null mientras haya mas de uno). */
export function warWinner(war: WarState): FactionId | null {
  const standing = war.factions.filter((faction) => holdsCapital(war, faction.id));
  return standing.length === 1 ? (standing[0]?.id ?? null) : null;
}
