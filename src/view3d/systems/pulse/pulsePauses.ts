/**
 * [EXPERIMENTO] La pausa inteligente de la partida por pulsos (docs/PLAN-PULSOS.md): por que pararse al
 * volver a tocarle a quien mira. Se compara como estaba lo suyo al acabar su pulso (`pulseSnapshot`)
 * con como esta ahora. Para cuando empieza un combate (no en cada golpe de uno que sigue: si no, una
 * batalla pararia todos los turnos), cuando pierde un edificio y cuando una unidad llega a donde se la
 * mando ir (y espera otra orden). Puro: lo usa pulseRunner.ts.
 */
import type { GameState, TeamId } from '../../../core/model';
import { isOnMap } from '../../../core/rules';

/** Lo de quien mira que importa para pausar: la vida de cada unidad, sus edificios y quien va de viaje. */
export interface PulseSnapshot {
  readonly life: ReadonlyMap<number, number>;
  readonly buildings: ReadonlySet<string>;
  readonly travelling: ReadonlySet<number>;
}

/** Por que se para la partida, en el orden en que se dice. */
export type PulsePause = 'combat' | 'buildingLost' | 'arrived';

/** Lo que ha pasado en un pulso: por que parar y si ha habido pelea (para el siguiente). */
export interface PulseCheck {
  readonly pauses: PulsePause[];
  readonly fighting: boolean;
}

const buildingKey = (building: { x: number; y: number }): string => `${building.x},${building.y}`;

export function pulseSnapshot(s: GameState, viewer: TeamId): PulseSnapshot {
  const own = s.units.filter((unit) => unit.team === viewer && isOnMap(unit));
  return {
    life: new Map(own.map((unit) => [unit.uid, unit.life])),
    buildings: new Set(s.buildings.filter((building) => building.owner === viewer).map(buildingKey)),
    travelling: new Set(own.filter((unit) => unit.standingOrder?.kind === 'goto').map((unit) => unit.uid)),
  };
}

const some = <T>(items: Iterable<T>, test: (item: T) => boolean): boolean => [...items].some(test);

/** Le han dado o ha perdido una unidad entre `before` y `now`. */
function wasHit(before: PulseSnapshot, now: PulseSnapshot): boolean {
  return some(before.life, ([uid, life]) => (now.life.get(uid) ?? 0) < life);
}

/**
 * Lo que ha pasado entre `before` y `now` que pide decidir algo. `wasFighting`: en el pulso anterior ya
 * hubo pelea (entonces seguir peleando no para).
 */
export function pulsePauses(before: PulseSnapshot, now: PulseSnapshot, wasFighting: boolean): PulseCheck {
  const fighting = wasHit(before, now);
  const buildingLost = some(before.buildings, (key) => !now.buildings.has(key));
  const arrived = some(before.travelling, (uid) => now.life.has(uid) && !now.travelling.has(uid));
  const pauses: [PulsePause, boolean][] = [
    ['combat', fighting && !wasFighting],
    ['buildingLost', buildingLost],
    ['arrived', arrived],
  ];
  return { pauses: pauses.filter(([, happened]) => happened).map(([pause]) => pause), fighting };
}
