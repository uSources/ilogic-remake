/**
 * La forma de una accion de la guerra en el registro (`WAR_ACTIONS`): en que momento del turno vale,
 * cuando vale (`validate`, lo calcula todo desde la guerra) y que hace (`apply`, con los pasos de
 * war/steps.ts; devuelve los sucesos).
 */
import type { FactionId, WarActionKind, WarActionOf, WarEvent, WarRejection, WarState } from '../model';

export interface WarActionDefinition<K extends WarActionKind> {
  /** Dando ordenes (y sin haber dicho aun que ha terminado) o con las batallas del turno. */
  phase: 'orders' | 'battles';
  validate(war: WarState, faction: FactionId, action: WarActionOf<K>): WarRejection | null;
  apply(war: WarState, faction: FactionId, action: WarActionOf<K>): WarEvent[];
}

export type WarActionRegistry = { [K in WarActionKind]: WarActionDefinition<K> };
