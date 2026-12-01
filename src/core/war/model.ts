/**
 * Los tipos de la guerra de la Conquista: el estado (`WarState`), lo que se puede mandar
 * (`WarAction`, datos que se pueden guardar o repetir) y lo que pasa (`WarEvent`). Sin logica.
 * La guerra solo cambia con acciones (`dispatchWar`, war/actions/dispatch.ts), como la partida.
 */
import type { ControllerKind } from '../model';
import type { WarContent } from '../content';

/** Un bando de la guerra (su id de wars.json, como 'azul'). Ninguno es especial. */
export type FactionId = string;
/** Un territorio del mundo (su id de wars.json). */
export type TerritoryId = string;
/** Un equipo de la guerra (los da un contador que solo sube, desde 1). */
export type WarTeamId = number;
/** De quien es un territorio o un equipo: un bando, o nadie (los neutrales). */
export type Owner = FactionId | null;

/** Una unidad de un equipo: su tipo (units.json) y su vida (de 1 a MAX_LIFE). */
export interface WarUnit {
  type: string;
  life: number;
}

/**
 * Un equipo: los de un bando tienen tipo (Infantería, Blindados...), nombre y veterania; las
 * guarniciones de los territorios neutrales son de nadie y no tienen tipo ni se mueven.
 */
export interface WarTeam {
  id: WarTeamId;
  faction: Owner;
  /** Id de un tipo de equipo, o null en una guarnicion neutral. */
  kind: string | null;
  at: TerritoryId;
  units: WarUnit[];
  /** Batallas ganadas (las estrellas salen de aqui y de `rules.starsAt`). */
  wins: number;
  /** Adonde va (moverse o atacar), o null si se queda. */
  order: TerritoryId | null;
  /** De donde vino en el ultimo movimiento: adonde vuelve si pierde la batalla al llegar. */
  cameFrom: TerritoryId | null;
}

export interface WarFaction {
  id: FactionId;
  controller: ControllerKind;
  budget: number;
  /** Ya ha dado sus ordenes este turno. */
  ready: boolean;
}

/**
 * En que va el turno de guerra: dando ordenes (cada bando, hasta que dice que ha terminado),
 * jugando las batallas que han salido, o acabada.
 */
export type WarPhase = 'orders' | 'battles' | 'over';

/** Una batalla pendiente: en un territorio, entre los equipos que han coincidido alli. */
export interface WarBattle {
  territory: TerritoryId;
  /** El bando que tenia el territorio (o nadie) al empezar. */
  holder: Owner;
  teams: WarTeamId[];
}

/** Como acaba una batalla: quien se queda el territorio y lo que queda de cada equipo. */
export interface BattleOutcome {
  winner: Owner;
  /** Lo que queda de cada equipo de la batalla; uno que no esta, no queda nada de el. */
  survivors: Record<WarTeamId, WarUnit[]>;
}

/** Cuanto se sabe de un territorio: lo que ve una patrulla, reconocerlo (pagado) o espiarlo (pagado). */
export type IntelLevel = 'patrol' | 'scouted' | 'spied';

/** Un equipo visto: cuanto se sabe de el depende del nivel. */
export interface SeenTeam {
  faction: Owner;
  kind: string | null;
  /** Cuantas unidades lleva (patrulla: no mas). */
  size: number;
  /** Sus unidades (reconocido o espiado). */
  units: WarUnit[] | null;
  /** Sus victorias y adonde va (espiado). */
  wins: number | null;
  order: TerritoryId | null;
}

/** Lo que un bando sabe de un territorio y de que turno es (puede haberse quedado viejo). */
export interface Intel {
  turn: number;
  level: IntelLevel;
  teams: SeenTeam[];
}

/**
 * Una guerra en curso. El contenido (`content`) va con ella, resuelto, pero no se guarda: lo da quien
 * la crea o la lee, como el de la partida.
 */
export interface WarState {
  version: number;
  world: string;
  /** El turno de guerra, desde 1. */
  turn: number;
  phase: WarPhase;
  factions: WarFaction[];
  /** De quien es cada territorio. */
  owners: Record<TerritoryId, Owner>;
  teams: WarTeam[];
  nextTeamId: WarTeamId;
  battles: WarBattle[];
  /** Lo que cada bando ha reconocido o espiado, por territorio. */
  intel: Record<FactionId, Record<TerritoryId, Intel>>;
  /** El estado de los dados de la guerra (mulberry32), para lo que se resuelve al azar. */
  dice: number;
  winner: FactionId | null;
  content: WarContent;
}

/** Lo que manda un bando. */
export type WarAction =
  | { kind: 'recruit'; teamKind: string }
  | { kind: 'resupply'; team: WarTeamId }
  | { kind: 'order'; team: WarTeamId; to: TerritoryId }
  | { kind: 'cancelOrder'; team: WarTeamId }
  | { kind: 'scout'; territory: TerritoryId }
  | { kind: 'spy'; territory: TerritoryId }
  | { kind: 'endOrders' }
  | { kind: 'settleBattle'; territory: TerritoryId; outcome: BattleOutcome };

export type WarActionKind = WarAction['kind'];
export type WarActionOf<K extends WarActionKind> = Extract<WarAction, { kind: K }>;

/** Lo que pasa en la guerra (para contarlo en la pantalla o por texto). */
export type WarEvent =
  | { kind: 'recruited'; faction: FactionId; team: WarTeamId; teamKind: string; at: TerritoryId; price: number }
  | { kind: 'resupplied'; faction: FactionId; team: WarTeamId; price: number }
  | { kind: 'ordered'; faction: FactionId; team: WarTeamId; to: TerritoryId }
  | { kind: 'orderCancelled'; faction: FactionId; team: WarTeamId }
  | { kind: 'scouted'; faction: FactionId; territory: TerritoryId; level: IntelLevel; price: number }
  | { kind: 'ready'; faction: FactionId }
  | { kind: 'moved'; team: WarTeamId; from: TerritoryId; to: TerritoryId; byTrain: boolean }
  | { kind: 'battleStarted'; territory: TerritoryId; teams: WarTeamId[] }
  | { kind: 'battleSettled'; territory: TerritoryId; winner: Owner }
  | { kind: 'teamLost'; team: WarTeamId }
  | { kind: 'retreated'; team: WarTeamId; from: TerritoryId; to: TerritoryId }
  | { kind: 'territoryTaken'; territory: TerritoryId; from: Owner; to: Owner }
  | { kind: 'paid'; faction: FactionId; income: number; upkeep: number }
  | { kind: 'turnStarted'; turn: number }
  | { kind: 'warWon'; faction: FactionId };

/** Por que no vale una accion. */
export type WarRejection =
  | 'badAction'
  | 'notAFaction'
  | 'warOver'
  | 'notOrdersPhase'
  | 'alreadyReady'
  | 'notBattlesPhase'
  | 'unknownTeamKind'
  | 'unknownTeam'
  | 'notYourTeam'
  | 'unknownTerritory'
  | 'noMoney'
  | 'capitalLost'
  | 'notSupplied'
  | 'fullStrength'
  | 'unreachable'
  | 'alreadyThere'
  | 'noOrder'
  | 'yourTerritory'
  | 'noBattle'
  | 'notInBattle'
  | 'badOutcome';

export type WarResult = { ok: true; events: WarEvent[] } | { ok: false; reason: WarRejection };
