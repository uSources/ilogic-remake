/**
 * Lo que tiene a mano la IA de la guerra al decidir (como `PlayCtx` en la partida): la vista de su
 * bando (nunca la guerra de verdad), sus pesos de wars.json y las preguntas que se hace sobre lo suyo.
 */
import type { WarAiDef } from '../../content';
import type { DeepReadonly } from '../../util/freeze';
import type { FactionId, WarState, WarTeamId } from '../model';
import { budgetOf } from '../rules/money';
import { isMobile, type MobileTeam } from '../rules/movement';
import { capitalOf, teamsOf } from '../rules/world';
import type { WarView } from '../view';

export interface WarAiContext {
  view: WarView;
  /** La guerra tal como la sabe su bando (`view.state`). */
  war: WarState;
  faction: FactionId;
  weights: DeepReadonly<WarAiDef>;
}

export const warAiContextOf = (view: WarView): WarAiContext => ({
  view,
  war: view.state,
  faction: view.faction,
  weights: view.state.content.ai,
});

export const ownTeams = (ai: WarAiContext): MobileTeam[] => teamsOf(ai.war, ai.faction).filter(isMobile);

export const budgetLeft = (ai: WarAiContext): number => budgetOf(ai.war, ai.faction);

/** Lo que puede gastar sin tocar lo que guarda (`reserve`). */
export const spareMoney = (ai: WarAiContext): number => budgetLeft(ai) - ai.weights.reserve;

/** Los que guardan la capital: los mas antiguos de los que estan alli (`capitalGuard`). */
function guardsOf(ai: WarAiContext): Set<WarTeamId> {
  const capital = capitalOf(ai.war, ai.faction);
  const atCapital = ownTeams(ai).filter((team) => team.at === capital);
  return new Set(atCapital.slice(0, ai.weights.capitalGuard).map((team) => team.id));
}

/** Los equipos sin nada que hacer: sin orden y sin guardar la capital. */
export function idleTeams(ai: WarAiContext): MobileTeam[] {
  const guards = guardsOf(ai);
  return ownTeams(ai).filter((team) => team.order === null && !guards.has(team.id));
}
