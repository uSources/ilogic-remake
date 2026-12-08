/**
 * [EXPERIMENTO] Lo que el turno (TurnControls) sabe de la partida por pulsos (docs/PLAN-PULSOS.md). Sin
 * ella (la partida de siempre), el turno no lo recibe: ni rueda de ordenes, ni viajes hasta el final.
 */
import type { Travellers } from './travellers';

export interface PulseTurns {
  /** En marcha: los turnos pasan solos, sin su cartel ni su sonido (cortarian el ritmo). */
  readonly isRunning: boolean;
  /** Las mandadas «Ir aqui», hasta que llegan (el ultimo trozo lo da el turno). */
  readonly travellers: Travellers;
}
