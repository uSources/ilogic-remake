/**
 * [EXPERIMENTO] La rueda de ordenes de la partida por pulsos (docs/PLAN-PULSOS.md): mantener pulsado (o
 * clic derecho) en una casilla con unidades elegidas ofrece lo que se les puede mandar alli: ir, atacar,
 * capturar o defender. Que vale lo dice el nucleo (`canDoWithSelection`, `isValidAction`). «Ir aqui» es
 * la orden de ir alli (que llega sola hasta el final) o, si ya llega este turno, moverse (`goHereAction`).
 * Puro: lo cumple TurnControls.
 */
import { canDoWithSelection, isValidAction, ORDER_OPTIONS } from '../../../core/actions';
import { samePos } from '../../../core/geom';
import type { GameAction, GameState, Pos, TeamId, TurnEndOrderKind, Unit } from '../../../core/model';
import { plannedPath } from '../../../core/rules';
import { travelOrder } from './clickIntent';

/** Lo que sale en la rueda de una casilla, en su orden. */
export type WheelOption = 'goHere' | (typeof ORDER_OPTIONS)[TurnEndOrderKind];

const WHEEL_ORDERS: readonly TurnEndOrderKind[] = ['attack', 'capture', 'defend'];

/** La orden de una opcion de la rueda que no es ir. */
export const orderKindOf = (option: Exclude<WheelOption, 'goHere'>): TurnEndOrderKind =>
  WHEEL_ORDERS.find((kind) => ORDER_OPTIONS[kind] === option) ?? 'defend';

/**
 * «Ir aqui» para esa unidad: la orden de ir alli si es un viaje, o moverse si ya llega este turno
 * (null: no puede ir, o ya esta).
 */
export function goHereAction(s: GameState, viewer: TeamId, unit: Unit, goal: Pos): GameAction | null {
  if (samePos(unit, goal)) return null;
  const order = travelOrder(unit, goal);
  if (isValidAction(s, viewer, order)) return order;
  const path = plannedPath(s, unit, goal);
  const move: GameAction | null = path && { kind: 'move', uid: unit.uid, to: { x: goal.x, y: goal.y }, path };
  return move && isValidAction(s, viewer, move) ? move : null;
}

/** La rueda de esas unidades en `at`: ir, si alguna puede, y las ordenes que valen alli. */
export function wheelOptions(s: GameState, viewer: TeamId, units: readonly Unit[], at: Pos): WheelOption[] {
  const goHere: WheelOption[] = units.some((unit) => goHereAction(s, viewer, unit, at)) ? ['goHere'] : [];
  const orders = WHEEL_ORDERS.map((kind) => ORDER_OPTIONS[kind]).filter((option) => canDoWithSelection(s, viewer, units, option, at));
  return [...goHere, ...orders];
}
