/**
 * Inteligencia (decidido, idea 35 de docs/IDEAS.md): lo que un bando sabe de los equipos de los
 * demas. Ve lo que hay en sus territorios y donde estan sus equipos; un equipo que patrulla
 * (Reconocimiento) ve gratis, a grandes rasgos, los territorios de al lado; lo demas se paga:
 * reconocer (todas sus unidades) o espiar (ademas, su veteranía y adonde van). Lo pagado se apunta con
 * su turno y se queda viejo. La IA sabe lo mismo de ti: solo lo que haya visto.
 */
import type { FactionId, Intel, IntelLevel, SeenTeam, TerritoryId, WarState, WarTeam } from '../model';
import { neighboursOf, ownerOf, teamKindOf, teamsAt, teamsOf } from './world';

/** De menos a mas: lo que se sabe con cada nivel incluye lo del anterior. */
const LEVELS: readonly IntelLevel[] = ['patrol', 'scouted', 'spied'];

export const levelRank = (level: IntelLevel): number => LEVELS.indexOf(level);

/** Un equipo tal como lo ve quien tiene ese nivel. */
export function seenTeam(team: WarTeam, level: IntelLevel): SeenTeam {
  const seesUnits = levelRank(level) >= levelRank('scouted');
  const isSpied = level === 'spied';
  return {
    faction: team.faction,
    kind: team.kind,
    size: team.units.length,
    units: seesUnits ? team.units.map((unit) => ({ ...unit })) : null,
    wins: isSpied ? team.wins : null,
    order: isSpied ? team.order : null,
  };
}

/** Lo que se ve ahora de un territorio con ese nivel: los equipos que no son de quien mira. */
export function snapshotOf(war: WarState, viewer: FactionId, territory: TerritoryId, level: IntelLevel): Intel {
  const others = teamsAt(war, territory).filter((team) => team.faction !== viewer);
  return { turn: war.turn, level, teams: others.map((team) => seenTeam(team, level)) };
}

const patrols = (war: WarState, team: WarTeam): boolean => team.kind !== null && teamKindOf(war, team.kind).patrols === true;

/** Lo que un bando ve este turno sin pagar: lo suyo y donde estan sus equipos (reconocido) y lo que patrullan. */
export function liveSight(war: WarState, viewer: FactionId): Map<TerritoryId, IntelLevel> {
  const sight = new Map<TerritoryId, IntelLevel>();
  const own = teamsOf(war, viewer);
  for (const team of own.filter((candidate) => patrols(war, candidate))) {
    for (const neighbour of neighboursOf(war, team.at)) sight.set(neighbour, 'patrol');
  }
  const held = Object.keys(war.owners).filter((territory) => ownerOf(war, territory) === viewer);
  for (const territory of [...held, ...own.map((team) => team.at)]) sight.set(territory, 'scouted');
  return sight;
}

/** Lo que un bando sabe de cada territorio: lo que ve ahora o, si sabe mas de antes, lo que pago. */
export function knownTerritories(war: WarState, viewer: FactionId): Record<TerritoryId, Intel> {
  const known: Record<TerritoryId, Intel> = { ...(war.intel[viewer] ?? {}) };
  for (const [territory, level] of liveSight(war, viewer)) {
    const remembered = known[territory];
    const knowsMore = remembered && remembered.turn === war.turn && levelRank(remembered.level) > levelRank(level);
    if (!knowsMore) known[territory] = snapshotOf(war, viewer, territory, level);
  }
  return known;
}
