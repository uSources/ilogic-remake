/**
 * [EXPERIMENTO] La partida por pulsos (`?pulsos`, docs/PLAN-PULSOS.md): cada ronda es un pulso. En
 * marcha, el turno propio se acaba solo poco despues de empezar (lo cumplen las ordenes permanentes,
 * como siempre al empezar y acabar el turno) y la partida sigue con el de los demas. E (o P) la pausa: lo que
 * va en curso termina y, al volver a tocarle a quien mira, se queda quieta para dar ordenes. Tambien se
 * para sola cuando pasa algo que pide decidir (pulsePauses.ts). Solo decide: acabar el turno y la
 * pastilla llegan de fuera.
 */
import type { GameState, TeamId } from '../../../core/model';
import type { TurnClockVM } from '../../../hud/store';
import { pulseVM, type PulseStop } from '../../../ui/models/pulse';
import { NOBODY_FIGHTING, pulsePauses, pulseSnapshot, type PulseSnapshot } from './pulsePauses';

/**
 * Lo que se queda quieto el turno propio en marcha antes de pasar (ms). Casi nada: con 700 ms la partida
 * iba a saltos (tu turno quieto, el del enemigo, tu turno quieto...) y se notaba cada turno.
 */
export const PULSE_MS = 50;

/** Lo que el pulso pide de fuera. */
export interface PulseHost {
  readonly s: GameState;
  readonly viewer: TeamId;
  now(): number;
  /** Le toca a quien mira y la partida espera lo que haga (no se anima nada ni juegan otros). */
  isMyTurn(): boolean;
  /** No hay nada abierto encima del tablero (la pausa del menu, las opciones, una rueda, la compra...). */
  isBoardFree(): boolean;
  /** La pastilla de arriba (null: quitarla). */
  show(clock: TurnClockVM | null): void;
  /** Acaba el pulso propio: acabar el turno (desde ya, deja de ser el propio: `isMyTurn` da false). */
  endPulse(): void;
}

export class PulseRunner {
  /** Por que esta en pausa (null: en marcha). Empieza en pausa, diciendo como se dan las ordenes. */
  private stop: PulseStop | null = 'noOrders';
  /** Como estaba lo de quien mira al acabar su pulso (para la pausa inteligente al volver). */
  private before: PulseSnapshot | null = null;
  /** A quien dieron en el pulso anterior: que le sigan dando no vuelve a parar. */
  private wasFighting = NOBODY_FIGHTING;
  /** Desde cuando espera la partida al turno propio (null: no es su turno). */
  private myTurnSince: number | null = null;
  private shown = '';

  constructor(private readonly host: PulseHost) {}

  /** En marcha (los turnos pasan solos: sin carteles de turno que corten). */
  get isRunning(): boolean {
    return this.stop === null;
  }

  /** E o P: pausar o seguir. Pausada en el turno de otro, se queda quieta al volver al propio. */
  togglePause(): void {
    this.stop = this.stop ? null : 'player';
    this.myTurnSince = this.host.isMyTurn() ? this.host.now() : null;
    this.publish();
  }

  /** Cada fotograma: al volver el turno propio mira si pausar; en marcha, lo pasa al cabo de PULSE_MS. */
  tick(): void {
    if (!this.host.isMyTurn()) {
      this.myTurnSince = null;
      return this.publish();
    }
    if (this.myTurnSince === null) this.arrive();
    this.publish();
    if (this.stop || !this.host.isBoardFree()) return;
    if (this.host.now() - (this.myTurnSince ?? 0) >= PULSE_MS) this.endPulse();
  }

  /** Vuelve el turno propio: si ha pasado algo que pide decidir, se para. */
  private arrive(): void {
    this.myTurnSince = this.host.now();
    const before = this.before;
    this.before = null;
    if (!before) return;
    const { pauses, fighting } = pulsePauses(before, pulseSnapshot(this.host.s, this.host.viewer), this.wasFighting);
    this.wasFighting = fighting;
    const [first] = pauses;
    if (first && !this.stop) this.stop = first;
  }

  /** Una unidad sin orden se queda quieta: la partida sigue igual (llega dinero, se acerca el enemigo). */
  private endPulse(): void {
    this.before = pulseSnapshot(this.host.s, this.host.viewer);
    this.myTurnSince = null;
    this.host.endPulse();
  }

  /** La pastilla, solo si ha cambiado. */
  private publish(): void {
    const clock = pulseVM(this.stop, 'own');
    const key = `${clock.time}${clock.caption}`;
    if (key === this.shown) return;
    this.shown = key;
    this.host.show(clock);
  }
}
