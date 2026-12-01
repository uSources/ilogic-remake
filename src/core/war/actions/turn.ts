/**
 * El turno de guerra (idea 35 de docs/IDEAS.md): cada bando da sus ordenes y dice que ha terminado
 * (`endOrders`); cuando han terminado todos, todo se mueve a la vez. Donde coinciden equipos de dueños
 * distintos hay batalla; donde un bando entra solo en territorio ajeno, lo toma. Cuando no quedan
 * batallas, cada bando cobra lo suyo menos el mantenimiento y empieza el turno siguiente (o se acaba
 * la guerra, si un bando ha perdido su capital).
 */
import type { WarEvent, WarState, WarTeam } from '../model';
import { battlesIn } from '../rules/battle';
import { movesThisTurn } from '../rules/encounters';
import type { MoveStep } from '../rules/movement';
import { incomeOf, upkeepOf } from '../rules/money';
import { warWinner } from '../rules/victory';
import { ownerOf } from '../rules/world';
import { earn, setOwner } from '../steps';
import type { WarActionDefinition } from './definition';

export const endOrders: WarActionDefinition<'endOrders'> = {
  phase: 'orders',
  validate: () => null,
  apply(war, faction) {
    const ready = war.factions.find((candidate) => candidate.id === faction);
    if (ready) ready.ready = true;
    const events: WarEvent[] = [{ kind: 'ready', faction }];
    const everyoneReady = war.factions.every((candidate) => candidate.ready);
    return everyoneReady ? [...events, ...resolveMoves(war)] : events;
  },
};

/** Todos se mueven a la vez (war/rules/encounters.ts). Quien no se mueve no viene de ningun sitio. */
function moveEveryone(war: WarState): WarEvent[] {
  const moves = movesThisTurn(war);
  return war.teams.flatMap((team) => moveTeam(team, moves.get(team.id) ?? []));
}

function moveTeam(team: WarTeam, steps: readonly MoveStep[]): WarEvent[] {
  const last = steps.at(-1);
  if (!last) {
    team.cameFrom = null;
    return [];
  }
  const events = steps.map((step, i): WarEvent => ({
    kind: 'moved',
    team: team.id,
    from: steps[i - 1]?.to ?? team.at,
    to: step.to,
    byTrain: step.byTrain,
  }));
  team.cameFrom = steps.at(-2)?.to ?? team.at;
  team.at = last.to;
  if (team.order === team.at) team.order = null;
  return events;
}

/** Donde un bando ha entrado solo en territorio ajeno sin nadie que lo defienda, se lo queda. */
function takeUndefended(war: WarState): WarEvent[] {
  const contested = new Set(war.battles.map((battle) => battle.territory));
  const entered = war.teams.filter((team) => team.faction !== null && !contested.has(team.at) && ownerOf(war, team.at) !== team.faction);
  return entered.flatMap((team) => setOwner(war, team.at, team.faction));
}

function resolveMoves(war: WarState): WarEvent[] {
  const events = moveEveryone(war);
  war.battles = battlesIn(war);
  events.push(...takeUndefended(war));
  events.push(...war.battles.map((battle): WarEvent => ({ kind: 'battleStarted', territory: battle.territory, teams: battle.teams })));
  if (war.battles.length > 0) {
    war.phase = 'battles';
    return events;
  }
  return [...events, ...finishTurn(war)];
}

/** Sin batallas pendientes: se cobra, se mira si alguien ha ganado y empieza el turno siguiente. */
export function finishTurn(war: WarState): WarEvent[] {
  const events = war.factions.map((faction): WarEvent => {
    const income = incomeOf(war, faction.id);
    const upkeep = upkeepOf(war, faction.id);
    earn(war, faction.id, income - upkeep);
    return { kind: 'paid', faction: faction.id, income, upkeep };
  });
  const winner = warWinner(war);
  if (winner !== null) {
    war.winner = winner;
    war.phase = 'over';
    return [...events, { kind: 'warWon', faction: winner }];
  }
  war.turn += 1;
  war.phase = 'orders';
  for (const faction of war.factions) faction.ready = false;
  return [...events, { kind: 'turnStarted', turn: war.turn }];
}
