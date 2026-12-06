/**
 * Lo comun a lo que suena desde un sitio del tablero y solo se oye cerca del oyente (lo que dicen los
 * animales, animalCalls.ts; lo que suena con las animaciones, animationCueSounds.ts): lo lejos que esta,
 * por el suelo, y lo cerca que queda dentro de lo que se oye. Puro.
 */
import type { Point3 } from '../../ports/camera';

/** Lo que hay de `a` a `b` por el suelo (casillas): la altura no cuenta. */
export const groundDistance = (a: Readonly<Point3>, b: Readonly<Point3>): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Lo cerca que esta algo a `distance` del oyente si se oye hasta `radius` (0-1): 1 pegado, 0 en el borde y fuera. */
export const closenessOf = (distance: number, radius: number): number => Math.max(0, 1 - distance / radius);
