/**
 * Si algo que llega de fuera (la pantalla, un fichero, algun dia la red) tiene la forma de una
 * accion de la guerra, campo a campo. Lo que dice cada campo lo comprueba despues su `validate`.
 */
import { MAX_LIFE } from '../../data';
import { isInt, isObject } from '../../util/validation';
import type { WarAction, WarActionKind } from '../model';

type Fields = Record<string, unknown>;

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;
const isTeamId = (value: unknown): boolean => isInt(value, 1, Number.MAX_SAFE_INTEGER);
const isUnit = (value: unknown): boolean => isObject(value) && isText(value.type) && isInt(value.life, 1, MAX_LIFE);
const isUnitList = (value: unknown): boolean => Array.isArray(value) && value.every(isUnit);

function isOutcome(value: unknown): boolean {
  if (!isObject(value) || !isObject(value.survivors)) return false;
  const hasWinner = value.winner === null || isText(value.winner);
  return hasWinner && Object.entries(value.survivors).every(([team, units]) => isTeamId(Number(team)) && isUnitList(units));
}

const WAR_ACTION_SHAPES: Record<WarActionKind, (action: Fields) => boolean> = {
  recruit: (action) => isText(action.teamKind),
  resupply: (action) => isTeamId(action.team),
  order: (action) => isTeamId(action.team) && isText(action.to),
  cancelOrder: (action) => isTeamId(action.team),
  scout: (action) => isText(action.territory),
  spy: (action) => isText(action.territory),
  endOrders: () => true,
  settleBattle: (action) => isText(action.territory) && isOutcome(action.outcome),
};

const isKind = (value: unknown): value is WarActionKind => typeof value === 'string' && Object.hasOwn(WAR_ACTION_SHAPES, value);

export function isWarAction(value: unknown): value is WarAction {
  return isObject(value) && isKind(value.kind) && WAR_ACTION_SHAPES[value.kind](value);
}
