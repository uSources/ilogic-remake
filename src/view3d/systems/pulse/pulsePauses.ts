/**
 * [EXPERIMENTO] La pausa inteligente de la partida por pulsos (docs/PLAN-PULSOS.md): por que pararse al
 * volver a tocarle a quien mira. Se compara como estaba lo suyo al acabar su pulso (`pulseSnapshot`)
 * con como esta ahora. Para cuando atacan a una unidad que no estaba ya peleando (las de una pelea que
 * sigue no paran en cada golpe: si no, una batalla pararia todos los turnos; una unidad nueva a la que
 * atacan, si), cuando pierde un edificio y cuando una unidad cumple su orden (y se queda esperando
 * otra). Puro: lo usa pulseRunner.ts.
 */
import type { GameState, TeamId } from '../../../core/model';
import { isOnMap } from '../../../core/rules';
import { effectiveStandingOrder } from '../../../core/squads';

/** Lo de quien mira que importa para pausar: la vida de cada unidad, sus edificios y quien lleva orden. */
export interface PulseSnapshot {
  readonly life: ReadonlyMap<number, number>;
  readonly buildings: ReadonlySet<string>;
  readonly withOrder: ReadonlySet<number>;
}

/** Por que se para la partida, en el orden en que se dice. */
export type PulsePause = 'combat' | 'buildingLost' | 'orderDone';

/** Lo que ha pasado en un pulso: por que parar y a quien han dado (para el siguiente). */
export interface PulseCheck {
  readonly pauses: PulsePause[];
  /** Las unidades a las que han dado (o perdido) en este pulso. */
  readonly fighting: ReadonlySet<number>;
}

/** Nadie peleaba: lo de antes del primer pulso. */
export const NOBODY_FIGHTING: ReadonlySet<number> = new Set();

const buildingKey = (building: { x: number; y: number }): string => `${building.x},${building.y}`;

export function pulseSnapshot(s: GameState, viewer: TeamId): PulseSnapshot {
  const own = s.units.filter((unit) => unit.team === viewer && isOnMap(unit));
  return {
    life: new Map(own.map((unit) => [unit.uid, unit.life])),
    buildings: new Set(s.buildings.filter((building) => building.owner === viewer).map(buildingKey)),
    withOrder: new Set(own.filter((unit) => effectiveStandingOrder(s, unit)).map((unit) => unit.uid)),
  };
}

const some = <T>(items: Iterable<T>, test: (item: T) => boolean): boolean => [...items].some(test);

/** Las unidades a las que han dado o que se han perdido entre `before` y `now`. */
function hitUnits(before: PulseSnapshot, now: PulseSnapshot): ReadonlySet<number> {
  const hit = [...before.life].filter(([uid, life]) => (now.life.get(uid) ?? 0) < life);
  return new Set(hit.map(([uid]) => uid));
}

/**
 * Lo que ha pasado entre `before` y `now` que pide decidir algo. `wasFighting`: a quien dieron en el
 * pulso anterior (que le sigan dando no para; que den a otra, si).
 */
export function pulsePauses(before: PulseSnapshot, now: PulseSnapshot, wasFighting: ReadonlySet<number>): PulseCheck {
  const fighting = hitUnits(before, now);
  const newlyAttacked = some(fighting, (uid) => !wasFighting.has(uid));
  const buildingLost = some(before.buildings, (key) => !now.buildings.has(key));
  const orderDone = some(before.withOrder, (uid) => now.life.has(uid) && !now.withOrder.has(uid));
  const pauses: [PulsePause, boolean][] = [
    ['combat', newlyAttacked],
    ['buildingLost', buildingLost],
    ['orderDone', orderDone],
  ];
  return { pauses: pauses.filter(([, happened]) => happened).map(([pause]) => pause), fighting };
}
