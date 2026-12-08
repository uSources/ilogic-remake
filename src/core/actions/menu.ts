/**
 * Los menus salen de las acciones: una opcion se ofrece si alguna de las acciones con las que se
 * cumpliria vale ahora (su `validate`). Asi los menus, los mandos, la IA y dispatch no pueden decir
 * cosas distintas de lo que se puede hacer. Dos listas: UNIT_MENU, el menu de la unidad que se acaba
 * de mover (`availableActions`), y SELECTION_MENU, lo que se puede mandar a unas unidades elegidas
 * (un grupo, o una desde la bandeja: `canDoWithSelection`). Una opcion nueva es una entrada en una
 * de las dos; lo que solo es de la interfaz (si hay un enemigo a la vista en la casilla, que formar
 * escuadra pide dos o mas) lo añaden los mandos.
 */
import { cargoUnits } from '../rules/queries';
import { unloadTiles } from '../rules/transport';
import { posOf } from '../geom';
import { exactSquad } from '../squads/queries';
import { isAlliedOwner } from '../teams';
import { sightOf, visibleFoeAt, visibleFoes } from '../rules/visibility';
import type { GameAction, GameState, Pos, Squad, StandingOrder, TurnEndOrderKind, TeamId, Unit } from '../model';
import { isValidAction } from './dispatch';
import { groupMoveOrder, groupMoveStep } from './groupMove';

/** Lo que se puede elegir en el menu de una unidad, en su orden. */
export type UnitMenuOption =
  'attack' | 'capture' | 'unload' | 'supply' | 'wait' | 'orderToAttack' | 'orderToCapture' | 'orderToDefend' | 'cancelOrder' | 'delete';

interface UnitMenuEntry {
  readonly id: UnitMenuOption;
  /** Las acciones con las que se cumpliria la opcion ahora (se ofrece si alguna vale). */
  candidates(s: GameState, unit: Unit): GameAction[];
}

/**
 * Casillas en las que tendria sentido una orden de ese tipo: un edificio que no sea ya de la alianza,
 * un enemigo a la vista (perseguir) o donde esta.
 */
function orderTargets(s: GameState, team: TeamId, kind: TurnEndOrderKind, unit: Unit): Pos[] {
  if (kind === 'hunt') return visibleFoes(s, team).map((foe) => posOf(foe));
  if (kind !== 'capture') return [posOf(unit)];
  return s.buildings.filter((building) => !isAlliedOwner(s, building.owner, team)).map((building) => posOf(building));
}

/** La orden de ese tipo en `at` (la de perseguir, a quien se ve alli; sin nadie, la deja sin presa y no vale). */
function orderAt(s: GameState, team: TeamId, kind: TurnEndOrderKind, at: Pos): StandingOrder {
  if (kind !== 'hunt') return { kind, at: posOf(at) };
  const prey = visibleFoeAt(s, team, at, sightOf(s, team));
  return prey ? { kind, at: posOf(at), target: prey.uid } : { kind, at: posOf(at) };
}

const uidsOf = (units: readonly Unit[]): number[] => units.map((unit) => unit.uid);

/** Darles una orden de ese tipo en `at`, o (sin casilla, se elige despues) en cualquiera en la que valdria. */
function orderCandidates(s: GameState, team: TeamId, units: readonly Unit[], kind: TurnEndOrderKind, at: Pos | null): GameAction[] {
  const first = units[0];
  if (!first) return [];
  const targets = at ? [at] : orderTargets(s, team, kind, first);
  return targets.map((target) => ({ kind: 'giveStandingOrder', uids: uidsOf(units), order: orderAt(s, team, kind, target) }));
}

/** Cada pasajero a cada casilla de al lado donde se le puede bajar. */
function unloadCandidates(s: GameState, transport: Unit): GameAction[] {
  return cargoUnits(s, transport).flatMap((passenger) =>
    unloadTiles(s, transport, passenger).map((to): GameAction => ({ kind: 'unload', uid: transport.uid, passenger: passenger.uid, to })),
  );
}

/** Lo que se puede mandar a unas unidades elegidas, en una casilla `at` o (null) sin ella. */
export type SelectionOption =
  | 'attack'
  | 'capture'
  | 'move'
  | 'orderToAttack'
  | 'orderToCapture'
  | 'orderToDefend'
  | 'orderToHunt'
  | 'cancelOrder'
  | 'squadForm'
  | 'squadLeave'
  | 'squadRename'
  | 'squadDisband';

/** La opcion de menu de cada orden con destino (la misma en el de una unidad y en el de un grupo). */
export const ORDER_OPTIONS = {
  attack: 'orderToAttack',
  capture: 'orderToCapture',
  defend: 'orderToDefend',
  hunt: 'orderToHunt',
} as const satisfies {
  readonly [Kind in TurnEndOrderKind]: SelectionOption;
};

/** Las acciones con las que se cumpliria la opcion con estas unidades (se puede si alguna vale). */
type SelectionCandidates = (s: GameState, team: TeamId, units: readonly Unit[], at: Pos | null) => GameAction[];

/** Una accion sobre la escuadra que forman justo estas unidades (ninguna si no forman una entera). */
const onExactSquad =
  (action: (squad: Squad) => GameAction): SelectionCandidates =>
  (s, _team, units) => {
    const squad = exactSquad(s, units);
    return squad ? [action(squad)] : [];
  };

const orderOption =
  (kind: TurnEndOrderKind): SelectionCandidates =>
  (s, team, units, at) =>
    orderCandidates(s, team, units, kind, at);

export const SELECTION_MENU: { readonly [Option in SelectionOption]: SelectionCandidates } = {
  // Un grupo ataca o captura recibiendo la orden en esa casilla (y empezandola ya).
  attack: (s, team, units, at) => (at ? orderCandidates(s, team, units, 'attack', at) : []),
  capture: (s, team, units, at) => (at ? orderCandidates(s, team, units, 'capture', at) : []),
  // Cada una va lo mas cerca que pueda (como al mover el grupo): vale si alguna puede dar un paso.
  move: (s, _team, units, at) => (at ? groupMoveOrder(units, at).flatMap((unit) => groupMoveStep(s, unit, at) ?? []) : []),
  [ORDER_OPTIONS.attack]: orderOption('attack'),
  [ORDER_OPTIONS.capture]: orderOption('capture'),
  [ORDER_OPTIONS.defend]: orderOption('defend'),
  [ORDER_OPTIONS.hunt]: orderOption('hunt'),
  cancelOrder: (_s, _team, units) => [{ kind: 'cancelStandingOrder', uids: uidsOf(units) }],
  squadForm: (_s, _team, units) => [{ kind: 'formSquad', uids: uidsOf(units) }],
  squadLeave: (_s, _team, units) => [{ kind: 'leaveSquad', uids: uidsOf(units) }],
  squadRename: onExactSquad((squad) => ({ kind: 'renameSquad', squad: squad.id, name: squad.name })),
  squadDisband: onExactSquad((squad) => ({ kind: 'disbandSquad', squad: squad.id })),
};

/** El equipo `team` puede mandar ahora esa opcion a estas unidades (en `at`, o sin casilla). */
export function canDoWithSelection(s: GameState, team: TeamId, units: readonly Unit[], option: SelectionOption, at: Pos | null): boolean {
  return selectionAction(s, team, units, option, at) !== null;
}

/** La accion con la que se cumple ahora esa opcion con estas unidades (en `at`, o sin casilla); null si no vale ninguna. */
export function selectionAction(
  s: GameState,
  team: TeamId,
  units: readonly Unit[],
  option: SelectionOption,
  at: Pos | null,
): GameAction | null {
  return SELECTION_MENU[option](s, team, units, at).find((action) => isValidAction(s, team, action)) ?? null;
}

/** Una opcion del menu de una unidad que es la misma que con unas elegidas: SELECTION_MENU con ella sola y sin casilla. */
const asSelection = (id: UnitMenuOption & SelectionOption): UnitMenuEntry => ({
  id,
  candidates: (s, unit) => SELECTION_MENU[id](s, unit.team, [unit], null),
});

/** Las opciones del menu de una unidad, en su orden. */
export const UNIT_MENU: readonly UnitMenuEntry[] = [
  { id: 'attack', candidates: (s, unit) => s.units.map((target) => ({ kind: 'attack', uid: unit.uid, target: target.uid })) },
  { id: 'capture', candidates: (_s, unit) => [{ kind: 'capture', uid: unit.uid }] },
  { id: 'unload', candidates: unloadCandidates },
  { id: 'supply', candidates: (_s, unit) => [{ kind: 'supply', uid: unit.uid }] },
  { id: 'wait', candidates: (_s, unit) => [{ kind: 'wait', uid: unit.uid }] },
  // [CAMBIO] Ordenes con destino (se elige la casilla despues) y quitar la que tenga.
  asSelection(ORDER_OPTIONS.attack),
  asSelection(ORDER_OPTIONS.capture),
  asSelection(ORDER_OPTIONS.defend),
  asSelection('cancelOrder'),
  { id: 'delete', candidates: (_s, unit) => [{ kind: 'deleteUnit', uid: unit.uid }] },
];

/** Lo que el equipo `team` puede hacer ahora con la unidad, en el orden del menu. */
export function availableActions(s: GameState, team: TeamId, unit: Unit): UnitMenuOption[] {
  const isAvailable = (entry: UnitMenuEntry) => entry.candidates(s, unit).some((action) => isValidAction(s, team, action));
  return UNIT_MENU.filter(isAvailable).map((entry) => entry.id);
}
