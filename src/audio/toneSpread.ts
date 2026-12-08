/**
 * Que un efecto no suene siempre igual: cada vez, su tono (la velocidad) y su volumen cambian un poco,
 * dentro de un margen. Puro: el azar entra por parametro (de 0 a 1), para probarlo sin navegador. Lo
 * usan sfx.ts (los efectos de su tabla `TONE_SPREADS`) y los animales (view3d/systems/sound/animalCalls.ts).
 */
import type { SoundTone } from './sounds';

/** Cuanto puede cambiar un efecto cada vez que suena: su velocidad (y con ella el tono) y su volumen, en tanto por uno. */
export interface ToneSpread {
  readonly rate: number;
  readonly volume: number;
}

/** La velocidad `rate` movida al azar, de `1 - margin` a `1 + margin` veces (`roll` de 0 a 1; 0,5: tal cual). */
export const variedRate = (rate: number, margin: number, roll: number): number => rate * (1 + (roll * 2 - 1) * margin);

/**
 * `tone` un poco distinto esta vez: la velocidad, de `1 - spread.rate` a `1 + spread.rate` veces
 * (`rateRoll`), y el volumen, de `1 - spread.volume` a 1 vez (`volumeRoll`): solo baja, para no pasar
 * nunca de lo que se pidio.
 */
export const variedTone = (tone: SoundTone, spread: ToneSpread, rateRoll: number, volumeRoll: number): SoundTone => ({
  volume: tone.volume * (1 - volumeRoll * spread.volume),
  rate: variedRate(tone.rate, spread.rate, rateRoll),
});
