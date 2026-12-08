/**
 * [EXPERIMENTO] Las unidades mandadas «Ir aqui» en la partida por pulsos (docs/PLAN-PULSOS.md), hasta
 * que llegan. La orden de ir alli del nucleo acaba al quedar el destino al alcance (el ultimo trozo es
 * de quien juega); en marcha nadie lo da, asi que lo apunta esto y se lo da a quien juega el turno
 * (`nextArrival`). Pasara al nucleo como regla (fase 1 del plan) y esto se ira. Solo decide: las
 * acciones las hace TurnControls.
 */
import { isValidAction } from '../../../core/actions';
import { posOf, samePos } from '../../../core/geom';
import type { GameAction, GameState, Pos, TeamId, Unit } from '../../../core/model';
import { canReach, moveRange, plannedPath, unitById } from '../../../core/rules';

/** El ultimo trozo hasta `goal` si ya llega este turno (null: no llega, ya esta o no puede moverse). */
export function arrivalMove(s: GameState, unit: Unit, goal: Pos): GameAction | null {
  const path = plannedPath(s, unit, goal);
  return path ? { kind: 'move', uid: unit.uid, to: posOf(goal), path } : null;
}

/** Que hacer ahora con una unidad que va a `goal`: seguir de viaje, llegar ya, o nada mas (olvidarla). */
type Arrival = { kind: 'travelling' } | { kind: 'arrive'; move: GameAction } | { kind: 'done' };

/**
 * Su viaje sigue (lleva la orden de ir alli), llega este turno (el trozo que falta), o ya no hay nada
 * que hacer: no esta, esta alli, tiene otra orden o lo mas cerca que puede (el destino ocupado) ya esta.
 */
function arrivalOf(s: GameState, viewer: TeamId, unit: Unit | undefined, goal: Pos): Arrival {
  if (!unit) return { kind: 'done' };
  const order = unit.standingOrder;
  if (order?.kind === 'goto') return { kind: 'travelling' };
  if (order || samePos(unit, goal)) return { kind: 'done' };
  const move = arrivalMove(s, unit, goal);
  if (move && isValidAction(s, viewer, move)) return { kind: 'arrive', move };
  // Al alcance pero sin poder entrar (ocupada): mas cerca no va a llegar.
  return canReach(moveRange(s, unit), goal) ? { kind: 'done' } : { kind: 'travelling' };
}

export class Travellers {
  /** A donde se mando ir a cada unidad (uid). */
  private readonly goals = new Map<number, Pos>();

  /** Se ha mandado ir a esa unidad hasta `goal`. */
  remember(uid: number, goal: Pos): void {
    this.goals.set(uid, posOf(goal));
  }

  /**
   * El ultimo trozo de la siguiente que ya llega (null: ninguna). Olvida las que llegan y las que ya
   * no van a ninguna parte; se pide una y otra vez, haciendo cada una, hasta que no queda ninguna.
   */
  nextArrival(s: GameState, viewer: TeamId): GameAction | null {
    for (const [uid, goal] of this.goals) {
      const arrival = arrivalOf(s, viewer, unitById(s, uid), goal);
      if (arrival.kind === 'travelling') continue;
      this.goals.delete(uid);
      if (arrival.kind === 'arrive') return arrival.move;
    }
    return null;
  }
}
