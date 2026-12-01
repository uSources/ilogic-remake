/**
 * Quien juega la guerra por los bandos de la IA y, mientras no hay batallas de verdad (fase 1 de
 * docs/PLAN-CONQUISTA.md), las resuelve sin jugarlas con los dados de la guerra. Todo lo manda con
 * `dispatchWar`, como haria una persona. `advanceWar` hace lo que toca hasta que le toca a una
 * persona (o se acaba). Una guerra entera de la IA (tests, herramientas) es una con todos sus bandos
 * de la IA (`newWar` con `controllers`) y `advanceWar` hasta un turno.
 */
import { dispatchWar } from './actions/dispatch';
import { nextWarAction } from './ai/plan';
import type { FactionId, WarAction, WarBattle, WarEvent, WarResult, WarState } from './model';
import { provisionalOutcome } from './rules/battle';
import { rollWarDice } from './steps';
import { warView } from './view';

/** Mas ordenes que estas en un turno es que la IA se ha liado: termina el turno. */
const MAX_ORDERS_PER_TURN = 60;

const eventsOf = (result: WarResult): WarEvent[] => (result.ok ? result.events : []);

/** Las ordenes de un bando de la IA en este turno, hasta que dice que ha terminado. */
function playAiOrders(war: WarState, faction: FactionId): WarEvent[] {
  const events: WarEvent[] = [];
  for (let count = 0; count < MAX_ORDERS_PER_TURN; count++) {
    const action = nextWarAction(warView(war, faction));
    if (action.kind === 'endOrders') break;
    const result = dispatchWar(war, faction, action);
    if (!result.ok) break;
    events.push(...result.events);
  }
  return [...events, ...eventsOf(dispatchWar(war, faction, { kind: 'endOrders' }))];
}

/** Los bandos de la IA que aun no han dado sus ordenes, uno tras otro. */
function playAiFactions(war: WarState): WarEvent[] {
  const pending = war.factions.filter((faction) => faction.controller === 'ai' && !faction.ready);
  return pending.flatMap((faction) => (war.phase === 'orders' ? playAiOrders(war, faction.id) : []));
}

/** [PROVISIONAL, fase 0] Una batalla resuelta sin jugarla: la cierra uno de sus bandos con un resultado a los dados. */
function settleProvisionally(war: WarState, battle: WarBattle): WarEvent[] {
  const settler = battle.holder ?? war.teams.find((team) => battle.teams.includes(team.id) && team.faction !== null)?.faction;
  if (!settler) return [];
  const outcome = provisionalOutcome(war, battle, () => rollWarDice(war));
  const action: WarAction = { kind: 'settleBattle', territory: battle.territory, outcome };
  return eventsOf(dispatchWar(war, settler, action));
}

function settleAllBattles(war: WarState): WarEvent[] {
  const events: WarEvent[] = [];
  for (const battle of [...war.battles]) events.push(...settleProvisionally(war, battle));
  return events;
}

/** Hace lo que toca (las ordenes de la IA, las batallas) hasta que le toca a una persona o se acaba. */
export function advanceWar(war: WarState, lastTurn = Number.POSITIVE_INFINITY): WarEvent[] {
  const events: WarEvent[] = [];
  while (war.phase !== 'over' && war.turn <= lastTurn) {
    const progress = war.phase === 'battles' ? settleAllBattles(war) : playAiFactions(war);
    if (progress.length === 0) return events;
    events.push(...progress);
  }
  return events;
}
