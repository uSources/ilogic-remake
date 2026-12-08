/**
 * [EXPERIMENTO] Lo que el turno (TurnControls) sabe de la partida por pulsos (docs/PLAN-PULSOS.md). Sin
 * ella (la partida de siempre), el turno no la recibe: ni rueda de ordenes, ni turnos sin cartel.
 */
export interface PulseTurns {
  /** En marcha: los turnos pasan solos, sin su cartel ni su sonido (cortarian el ritmo). */
  readonly isRunning: boolean;
}
