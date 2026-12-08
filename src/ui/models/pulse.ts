/**
 * [EXPERIMENTO] La pastilla de la partida por pulsos (docs/PLAN-PULSOS.md): la misma ficha que el reloj
 * de la red, bajo el dia, diciendo si la partida va en marcha o en pausa, y por que se ha parado. La
 * lleva view3d/systems/pulse/pulseRunner.ts.
 */
import type { Side, TurnClockVM } from '../../hud/store';
import { t, type TextKey } from '../../settings';

/** Por que esta en pausa: la ha parado quien juega, o algo de la pausa inteligente (pulsePauses.ts). */
export type PulseStop = 'player' | 'noOrders' | 'combat' | 'buildingLost' | 'orderDone';

const STOP_TEXTS: Readonly<Record<PulseStop, TextKey>> = {
  player: 'pulsePaused',
  noOrders: 'pulseNoOrders',
  combat: 'pulseCombat',
  buildingLost: 'pulseBuildingLost',
  orderDone: 'pulseOrderDone',
};

/** La ficha: en marcha (azul) o en pausa (oscura) con el porque. `stop` null: en marcha. */
export function pulseVM(stop: PulseStop | null, side: Side): TurnClockVM {
  if (!stop) return { time: '▶', left: 1, mood: 'calm', caption: t('pulseRunning'), side };
  return { time: '❚❚', left: 1, mood: 'waiting', caption: `${t(STOP_TEXTS[stop])} · ${t('pulseResume')}`, side };
}
