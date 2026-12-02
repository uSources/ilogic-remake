import type { GameModeId, GameState } from '../../core/model';
import { t, type TextKey } from '../../settings';

/**
 * Como se dice lo que se juega en cada modo, en la pausa y al final (la mision va por su titulo, que
 * no es de aqui). Parcial porque la lista de modos se puede ampliar (los de prueba): uno sin entrada
 * no tiene nombre propio, como el laboratorio.
 */
const MODE_NAMES: Partial<Record<GameModeId, readonly TextKey[]>> = {
  skirmish: ['skirmish'],
  front: ['skirmish', 'presetFront'],
};

/** «Escaramuza», «Escaramuza · Frente» o null si el modo no tiene nombre propio. */
export function modeName(s: GameState): string | null {
  const names = MODE_NAMES[s.mode] ?? [];
  return names.length ? names.map((key) => t(key)).join(' · ') : null;
}
