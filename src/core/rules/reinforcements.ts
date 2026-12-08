/**
 * [CAMBIO] Cuando da su unidad un sector (el modo frente; quien la saca es el modulo
 * ruleModules/sectorReinforcements.ts): la unidad que da su complejo (complexes.json, "gives" de clase
 * "unit") y el dia desde el que le toca otra a quien lo tiene. Aqui para que lo pregunten igual el
 * modulo y quien lo enseña (la vista dice que da cada sector y cuando).
 */
import { entryOf, type ComplexEffectDef } from '../content';
import type { GameState, MapComplex, TeamId } from '../model';
import { unitById } from './queries';

/** Lo que da un sector: una unidad de tipo `unit` cada `every` dias. */
export type SectorUnit = Extract<ComplexEffectDef, { kind: 'unit' }>;

/** La unidad que da el sector de ese complejo (null si no da ninguna). */
export function sectorUnitOf(s: GameState, complex: MapComplex): Readonly<SectorUnit> | null {
  const type = entryOf(s.content.complexes, complex.type, 'complejo');
  return type.gives.find((effect): effect is SectorUnit => effect.kind === 'unit') ?? null;
}

/**
 * El dia desde el que le toca a `team` otra unidad del sector: 0 si la ultima fue para otro (lo acaba
 * de tomar: en cuanto es suyo), null mientras siga viva la que le dio (asi no llena el mapa), y si no,
 * `every` dias despues de la anterior.
 */
export function reinforcementDay(s: GameState, complex: MapComplex, team: TeamId, every: number): number | null {
  const last = complex.reinforcement;
  if (!last || last.team !== team) return 0;
  if (unitById(s, last.uid)?.team === team) return null;
  return last.day + every;
}
