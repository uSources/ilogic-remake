/**
 * [CAMBIO] Lo que da cada sector, escrito encima del edificio de su corazon (el modo frente,
 * docs/PLAN-FRENTE.md): que unidad y cuando. En los de quien mira, en cuantos dias llega la siguiente
 * (o que sigue en juego la que dio, o que esta cortado y no da nada); en los demas, solo cual daria
 * (en cuanto se toma): de un sector enemigo no se sabe cuando le toca. Puro: lo pinta el motor.
 */
import { entryOf } from '../../../core/content';
import { posKey } from '../../../core/geom';
import type { GameState, MapComplex, TeamId } from '../../../core/model';
import { reinforcementDay, sectorOwner, sectorUnitOf, type SectorUnit } from '../../../core/rules';
import { fillIn, nameOf, t } from '../../../settings';
import type { SectorView } from './sectorBorders';

/** El texto del sector de quien mira: en cuantos dias (al menos el siguiente), en juego o cortado. */
function ownLabel(s: GameState, complex: MapComplex, team: TeamId, gives: Readonly<SectorUnit>, unit: string, cutOff: boolean): string {
  if (cutOff) return fillIn(t('reinforcementCutOff'), { unit });
  const day = reinforcementDay(s, complex, team, gives.every);
  if (day === null) return fillIn(t('reinforcementInPlay'), { unit });
  return fillIn(t('reinforcementIn'), { unit, n: Math.max(1, day - s.day) });
}

/** El texto de un sector (null si no da unidades). `isMine`: lo tiene quien mira, tal como lo ve. */
function sectorLabel(s: GameState, complex: MapComplex, isMine: boolean, cutOff: boolean): string | null {
  const gives = sectorUnitOf(s, complex);
  if (!gives) return null;
  const unit = nameOf(entryOf(s.content.units, gives.unit, 'unidad'));
  const team = sectorOwner(s, complex);
  return isMine && team !== null ? ownLabel(s, complex, team, gives, unit, cutOff) : unit;
}

/** El texto de cada sector que da unidades (como lo ve quien mira: `sectors`), por la casilla de su corazon (`posKey`). */
export function reinforcementLabels(s: GameState, sectors: SectorView | null): ReadonlyMap<string, string> {
  const labels = new Map<string, string>();
  (s.complexes ?? []).forEach((complex, sector) => {
    const look = sectors?.looks[sector];
    if (!look) return;
    const label = sectorLabel(s, complex, look.owner === 'own', look.cutOff);
    if (label) labels.set(posKey(complex.heart), label);
  });
  return labels;
}
