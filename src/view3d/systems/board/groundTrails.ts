/**
 * Lo que deja cada clase de unidad en el suelo al moverse, segun su modelo: las orugas y los coches,
 * dos rodadas; la moto, una; el aerodeslizador, ninguna (solo polvo); la infanteria, un pie y otro; los
 * aviones, nada. Y el polvo que levanta detras. Solo decide (datos, sin three.js); lo pinta
 * engine/pieces/groundMarks.ts.
 */
import type { MovementMotion } from '../../../core/content';

/** Las marcas de una vez: donde va cada una a lo ancho (casillas desde el centro de la unidad). */
export type TrailPrint = readonly number[];

/** Lo que deja una clase de unidad cada vez que deja huella (dos veces por casilla). */
export interface GroundTrail {
  /** Las marcas de cada vez, por turnos: las rodadas salen todas a la vez; las pisadas, una cada vez. */
  readonly prints: readonly TrailPrint[];
  /** Lo que mide cada marca (casillas): a lo ancho y a lo largo. */
  readonly width: number;
  readonly length: number;
  /** Las bocanadas de polvo que levanta detras cada vez (0: ninguna). */
  readonly dust: number;
}

/** Las rodadas miden medio paso: como se deja una cada medio paso, salen seguidas. */
const RUT_LENGTH = 0.52;
const VEHICLE_DUST = 3;

/** Dos rodadas, una por cada lado (orugas, coches y camiones). */
const TWO_RUTS: GroundTrail = { prints: [[-0.25, 0.25]], width: 0.14, length: RUT_LENGTH, dust: VEHICLE_DUST };
/** Una rodada por el centro, estrecha (las dos ruedas de la moto van en fila). */
const ONE_RUT: GroundTrail = { prints: [[0]], width: 0.07, length: RUT_LENGTH, dust: VEHICLE_DUST };
/** Sin rodadas: va sobre su colchon de aire, que solo levanta polvo (el anfibio). */
const AIR_CUSHION: GroundTrail = { prints: [], width: 0, length: 0, dust: VEHICLE_DUST };
/** Un pie y otro, sin polvo. */
const FOOTPRINTS: GroundTrail = { prints: [[-0.1], [0.1]], width: 0.09, length: 0.13, dust: 0 };
const NO_TRAIL: GroundTrail = { prints: [], width: 0, length: 0, dust: 0 };

/** Las clases de unidad (id de units.json) que no dejan lo de su forma de moverse, por su modelo. */
const UNIT_TRAILS: Readonly<Record<string, GroundTrail>> = {
  FSoldier: ONE_RUT,
  WTank: AIR_CUSHION,
};

/** Lo que deja una clase de unidad que no esta en `UNIT_TRAILS`: lo de su forma de moverse (movements.json, "motion"). */
const MOTION_TRAILS: Readonly<Record<MovementMotion, GroundTrail>> = {
  march: FOOTPRINTS,
  drive: TWO_RUTS,
  fly: NO_TRAIL,
};

export const UNIT_TRAIL_TYPES = Object.keys(UNIT_TRAILS);

export const groundTrailOf = (unitType: string, motion: MovementMotion): GroundTrail => UNIT_TRAILS[unitType] ?? MOTION_TRAILS[motion];

/** Las marcas de la vez numero `count` que deja huella (van por turnos); ninguna si no deja. */
export const printOf = (trail: GroundTrail, count: number): TrailPrint => trail.prints[count % trail.prints.length] ?? [];
