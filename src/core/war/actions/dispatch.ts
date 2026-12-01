/**
 * La unica via para cambiar una guerra: `dispatchWar(war, faction, action)`, como `dispatch` en la
 * partida. Pasa las comprobaciones comunes (que tenga la forma de una accion, que la mande un bando de
 * la guerra, que no se haya acabado, que sea su momento del turno), las de la accion (`validate`), la
 * hace (`apply`) y deja la guerra en orden (WAR_INVARIANTS). La usan la pantalla, la IA (por quien
 * cumple lo que propone), la guerra por texto y los tests.
 */
import type { FactionId, WarAction, WarActionKind, WarActionOf, WarRejection, WarResult, WarState } from '../model';
import { findFaction } from '../rules/world';
import type { WarActionDefinition } from './definition';
import { restoreWarInvariants } from './invariants';
import { WAR_ACTIONS } from './registry';
import { isWarAction } from './shape';

const definitionOf = <K extends WarActionKind>(kind: K): WarActionDefinition<K> => WAR_ACTIONS[kind];

/** Lo que se mira antes que la propia accion. */
function guardProblem(war: WarState, faction: FactionId, action: WarAction): WarRejection | null {
  if (!isWarAction(action)) return 'badAction';
  const state = findFaction(war, faction);
  if (!state) return 'notAFaction';
  if (war.phase === 'over') return 'warOver';
  const phase = definitionOf(action.kind).phase;
  if (phase === 'battles') return war.phase === 'battles' ? null : 'notBattlesPhase';
  if (war.phase !== 'orders') return 'notOrdersPhase';
  return state.ready ? 'alreadyReady' : null;
}

/** Por que no vale ahora la accion para ese bando (null = vale). No cambia nada. */
export function warActionProblem(war: WarState, faction: FactionId, action: WarAction): WarRejection | null {
  return guardProblem(war, faction, action) ?? validateAction(war, faction, action);
}

const validateAction = <K extends WarActionKind>(war: WarState, faction: FactionId, action: WarActionOf<K>): WarRejection | null =>
  definitionOf<K>(action.kind).validate(war, faction, action);

const applyAction = <K extends WarActionKind>(war: WarState, faction: FactionId, action: WarActionOf<K>) =>
  definitionOf<K>(action.kind).apply(war, faction, action);

export const isValidWarAction = (war: WarState, faction: FactionId, action: WarAction): boolean =>
  warActionProblem(war, faction, action) === null;

export function dispatchWar(war: WarState, faction: FactionId, action: WarAction): WarResult {
  const problem = warActionProblem(war, faction, action);
  if (problem) return { ok: false, reason: problem };
  const events = applyAction(war, faction, action);
  return { ok: true, events: [...events, ...restoreWarInvariants(war)] };
}
