/**
 * Cuando dan su golpe las maquinas de los edificios: en que punto de la vuelta de su animacion de reposo
 * (tanto por uno), sacado de las llaves de su movimiento en Ashfox. Cada copia empieza su reposo en otro
 * momento y lo lleva a su ritmo (glbModels.ts), asi que el golpe se cuenta al pasar la animacion por ese
 * punto, nunca con un reloj aparte: si no, el sonido y lo que se ve se separan.
 */

/**
 * Cada edificio (id de buildings.json) y sus golpes. El pozo de petroleo
 * (tools/art/ashfox/buildings/oil_<lado>/rig.ashfox, `idle` de 2,4 s): el balancin llega arriba a 0,6 s y
 * abajo a 1,8 s.
 */
const MACHINE_BEATS: Readonly<Record<string, readonly number[]>> = { Oil: [0.25, 0.75] };

export const beatsOf = (buildingType: string): readonly number[] => MACHINE_BEATS[buildingType] ?? [];

/** Si al ir de la fase `from` a la `to` (0-1; al dar la vuelta, `to` es menor) se pasa por `beat`. */
export function passesBeat(from: number, to: number, beat: number): boolean {
  return from <= to ? from < beat && beat <= to : beat > from || beat <= to;
}
