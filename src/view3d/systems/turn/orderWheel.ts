/**
 * [EXPERIMENTO] La rueda de ordenes de la partida por pulsos (docs/PLAN-PULSOS.md): mantener pulsado (o
 * clic derecho) en una casilla con unidades elegidas ofrece lo que se les puede mandar alli: ir, atacar,
 * capturar o defender. Que vale lo dice el nucleo (`canDoWithSelection`, `isValidAction`); «Ir aqui»
 * vale tambien si llega ya este turno (el ultimo trozo, `arrivalMove`: pulse/travellers.ts). Puro: lo
 * cumple TurnControls.
 */
import { canDoWithSelection, isValidAction, ORDER_OPTIONS } from '../../../core/actions';
import { samePos } from '../../../core/geom';
import type { GameState, Pos, TeamId, TurnEndOrderKind, Unit } from '../../../core/model';
import { arrivalMove } from '../pulse/travellers';
import { travelOrder } from './clickIntent';

/** Lo que sale en la rueda de una casilla, en su orden. */
export type WheelOption = 'goHere' | (typeof ORDER_OPTIONS)[TurnEndOrderKind];

const WHEEL_ORDERS: readonly TurnEndOrderKind[] = ['attack', 'capture', 'defend'];

/** La orden de una opcion de la rueda que no es ir. */
export const orderKindOf = (option: Exclude<WheelOption, 'goHere'>): TurnEndOrderKind =>
  WHEEL_ORDERS.find((kind) => ORDER_OPTIONS[kind] === option) ?? 'defend';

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
