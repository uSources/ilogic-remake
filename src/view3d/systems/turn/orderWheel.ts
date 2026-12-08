/**
 * [EXPERIMENTO] La rueda de ordenes de la partida por pulsos (docs/PLAN-PULSOS.md): mantener pulsado (o
 * clic derecho) en una casilla con unidades elegidas ofrece lo que se les puede mandar alli: ir, atacar,
 * capturar o defender. Que vale lo dice el nucleo (`canDoWithSelection`, `isValidAction`). Y como llega
 * de verdad una unidad a donde se la mando ir: la orden de ir alli del nucleo acaba al quedar el destino
 * al alcance (el ultimo trozo es de quien juega), asi que en marcha ese trozo lo da la vista
 * (`arrivalMove`). Puro: lo cumple TurnControls.
 */
import { canDoWithSelection, isValidAction, ORDER_OPTIONS } from '../../../core/actions';
import { samePos } from '../../../core/geom';
import type { GameAction, GameState, Pos, TeamId, TurnEndOrderKind, Unit } from '../../../core/model';
import { canReach, moveRange, plannedPath } from '../../../core/rules';
import { travelOrder } from './clickIntent';

/** Lo que sale en la rueda de una casilla, en su orden. */
export type WheelOption = 'goHere' | (typeof ORDER_OPTIONS)[TurnEndOrderKind];

const WHEEL_ORDERS: readonly TurnEndOrderKind[] = ['attack', 'capture', 'defend'];

/** La orden de una opcion de la rueda que no es ir. */
export const orderKindOf = (option: Exclude<WheelOption, 'goHere'>): TurnEndOrderKind =>
  WHEEL_ORDERS.find((kind) => ORDER_OPTIONS[kind] === option) ?? 'defend';

/** El ultimo trozo hasta `goal` si ya llega este turno (null: no llega, ya esta o no puede moverse). */
export function arrivalMove(s: GameState, unit: Unit, goal: Pos): GameAction | null {
  const path = plannedPath(s, unit, goal);
  return path ? { kind: 'move', uid: unit.uid, to: { x: goal.x, y: goal.y }, path } : null;
}

/** La unidad puede ir hasta alli: de un viaje (la orden de ir alli) o ya este turno. */
function canGoTo(s: GameState, viewer: TeamId, unit: Unit, goal: Pos): boolean {
  if (samePos(unit, goal)) return false;
  if (isValidAction(s, viewer, travelOrder(unit, goal))) return true;
  const move = arrivalMove(s, unit, goal);
  return !!move && isValidAction(s, viewer, move);
}

/** La rueda de esas unidades en `at`: ir, si alguna puede, y las ordenes que valen alli. */
export function wheelOptions(s: GameState, viewer: TeamId, units: readonly Unit[], at: Pos): WheelOption[] {
  const goHere: WheelOption[] = units.some((unit) => canGoTo(s, viewer, unit, at)) ? ['goHere'] : [];
  const orders = WHEEL_ORDERS.map((kind) => ORDER_OPTIONS[kind]).filter((option) => canDoWithSelection(s, viewer, units, option, at));
  return [...goHere, ...orders];
}

/** Que hacer ahora con una unidad que va a `goal`: seguir de viaje, llegar ya, o nada mas (olvidarlo). */
export type Arrival = { kind: 'travelling' } | { kind: 'arrive'; move: GameAction } | { kind: 'done' };

/**
 * Su viaje sigue (lleva la orden de ir alli), llega este turno (el trozo que falta), o ya no hay nada
 * que hacer: esta alli, tiene otra orden o lo mas cerca que puede (el destino ocupado) ya esta.
 */
export function arrivalOf(s: GameState, viewer: TeamId, unit: Unit, goal: Pos): Arrival {
  const order = unit.standingOrder;
  if (order?.kind === 'goto') return { kind: 'travelling' };
  if (order || samePos(unit, goal)) return { kind: 'done' };
  const move = arrivalMove(s, unit, goal);
  if (move && isValidAction(s, viewer, move)) return { kind: 'arrive', move };
  // Al alcance pero sin poder entrar (ocupada): mas cerca no va a llegar.
  return canReach(moveRange(s, unit), goal) ? { kind: 'done' } : { kind: 'travelling' };
}
