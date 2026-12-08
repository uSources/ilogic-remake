/**
 * [EXPERIMENTO] La partida por pulsos en la pantalla de la partida (`?pulsos`, docs/PLAN-PULSOS.md):
 * junta el pulso (systems/pulse) con el turno y la pastilla de arriba. El turno lo recibe como
 * `PulseTurns`; lo demas de la pantalla (la tecla de pausa, la escena de combate) mira `runner`.
 */
import type { GameState, TeamId } from '../../core/model';
import type { TurnClockVM } from '../../hud/store';
import { PulseRunner } from '../systems/pulse/pulseRunner';
import type { PulseTurns } from '../systems/pulse/pulseTurns';
import { Travellers } from '../systems/pulse/travellers';

/** Lo que el pulso pide del turno (TurnControls). */
export interface PulseTurnPort {
  readonly isMyTurn: boolean;
  arriveTravellers(): Promise<void>;
  endTurn(): void;
}

export interface MatchPulsesHost {
  readonly s: GameState;
  readonly viewer: TeamId;
  /** El turno (aun no existe al montar esto: el turno recibe `turns`). */
  turn(): PulseTurnPort;
  /** No hay nada abierto encima del tablero que tenga que parar el pulso. */
  isBoardFree(): boolean;
  /** La pastilla de arriba. */
  show(clock: TurnClockVM | null): void;
}

export interface MatchPulses {
  readonly runner: PulseRunner;
  /** Para el turno. */
  readonly turns: PulseTurns;
}

export function matchPulses(host: MatchPulsesHost): MatchPulses {
  const travellers = new Travellers();
  const runner = new PulseRunner({
    s: host.s,
    get viewer() {
      return host.viewer;
    },
    now: () => performance.now(),
    isMyTurn: () => host.turn().isMyTurn,
    isBoardFree: () => host.isBoardFree(),
    show: (clock) => host.show(clock),
    // Antes de pasar el turno, el ultimo trozo de las que ya llegan a donde iban.
    endPulse: async () => {
      await host.turn().arriveTravellers();
      host.turn().endTurn();
    },
  });
  const turns: PulseTurns = {
    get isRunning() {
      return runner.isRunning;
    },
    travellers,
  };
  return { runner, turns };
}
