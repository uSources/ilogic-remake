/**
 * Generador de mapas al azar (mapgen.json): unidades y edificios de cada salida y cuantos edificios
 * neutrales hay. Son los numeros del original (RandomMap de 2013), medidos en un mapa de 32x32: el
 * generador los escala con la superficie. El terreno de cada tema esta en themes.json.
 */
import type { DeepReadonly } from '../util/freeze';
import { type Checker } from './check';
import type { ContentContext } from './types';

/** Un rango [minimo, maximo]. */
type Range = [min: number, max: number];

/** mapgen.json. */
export interface MapgenDef {
  /** Unidades con las que empieza cada equipo, en orden (por id). */
  startingUnits: string[];
  /** Edificios de cada salida, en orden (por id); el primero suele ser la Base. */
  startingBuildings: string[];
  /**
   * Edificios neutrales de cada tipo (por id): [minimo, maximo]. Los tipos que no estan, ninguno.
   * Se sortean en el orden de buildings.json (todos, tambien los que no estan): asi la misma semilla
   * da el mismo mapa.
   */
  neutralBuildings: Record<string, Range>;
  /** Total de edificios neutrales admitido [minimo, maximo]: si no, se sortean otra vez. */
  neutralTotal: Range;
  /** Radio (rombo) de la zona de cada salida. */
  spawnRadius: number;
  /** Casillas a pie y casillas para edificios que tiene que tener la zona de una salida. */
  minSpawnWalkable: number;
  minSpawnBuildable: number;
  /** Casillas a pie que tiene que tener el mapa (si no, se intenta otro). */
  minLandTiles: number;
  /** El tipo de movimiento con el que se mide lo que se pisa a pie (las salidas, la tierra): id de movements.json. */
  landMovement: string;
  /** [CAMBIO] El tipo de movimiento que tiene que poder cruzar entre sierras: donde una cordillera corta su camino, se abre un paso. */
  passMovement: string;
  /** Distancia minima entre dos salidas en un mapa de 32 (se escala con el lado). */
  minSpawnDistance: number;
  /** Los complejos del ajuste `buildingLayout` = 'complexes' (en vez de edificios neutrales sueltos). */
  complexes: ComplexesDef;
}

/** Los complejos neutrales: grupos de edificios, cada uno un sector (docs/PLAN-FRENTE.md). */
export interface ComplexesDef {
  /** Cuantos en un mapa de 32x32, sin contar los de salida (se escala con la superficie). */
  count: Range;
  /** Radio (rombo) alrededor del corazon en el que van los demas edificios. */
  radius: number;
  /** Distancia minima entre dos corazones, y de un corazon a una salida, en un mapa de 32 (se escala con el lado). */
  spacing: number;
  /** Pasos de diferencia que se admiten entre las copias de una tanda (lo cerca que quedan de cada casa y la ventaja sobre las demas). */
  fairness: number;
  templates: ComplexTemplate[];
}

/** Una plantilla de complejo. */
export interface ComplexTemplate {
  /** Nombre (para depurar). */
  id: string;
  /** Sus edificios (por id); el primero es el corazon, que decide de quien es el sector. */
  buildings: string[];
  /** Cuanto sale respecto a las demas. */
  weight: number;
}

const isRange = (value: unknown): value is Range =>
  Array.isArray(value) && value.length === 2 && value.every((bound) => Number.isInteger(bound) && bound >= 0) && value[0] <= value[1];

/** Los numeros del generador de una partida (mapgen.json), de solo lectura. */
export type MapgenSettings = DeepReadonly<MapgenDef>;

export function validateMapgen(settings: MapgenDef, context: ContentContext, check: Checker): void {
  const scope = check.scope('mapgen.json');
  scope.refs('startingUnits', settings?.startingUnits, context.unitIds);
  scope.refs('startingBuildings', settings?.startingBuildings, context.buildingIds);
  for (const [building, range] of Object.entries(settings?.neutralBuildings ?? {})) {
    scope.known('neutralBuildings', building, context.buildingIds, 'el edificio ');
    scope.expect(isRange(range), `neutralBuildings.${building} tiene que ser [minimo, maximo]`);
  }
  scope.expect(isRange(settings?.neutralTotal), 'neutralTotal tiene que ser [minimo, maximo]');
  scope.num('spawnRadius', settings?.spawnRadius, { min: 1, max: 6, int: true });
  for (const field of ['minSpawnWalkable', 'minSpawnBuildable', 'minLandTiles'] as const)
    scope.num(field, settings?.[field], { min: 0, int: true });
  scope.known('landMovement', settings?.landMovement, context.movementIds, 'el movimiento ');
  scope.known('passMovement', settings?.passMovement, context.movementIds, 'el movimiento ');
  scope.num('minSpawnDistance', settings?.minSpawnDistance, { min: 1, int: true });
  validateComplexes(settings?.complexes, context, check);
}

function validateComplexes(complexes: ComplexesDef | undefined, context: ContentContext, check: Checker): void {
  const scope = check.scope('mapgen.json, complexes');
  scope.expect(isRange(complexes?.count), 'count tiene que ser [minimo, maximo]');
  scope.num('radius', complexes?.radius, { min: 1, max: 4, int: true });
  scope.num('spacing', complexes?.spacing, { min: 1, int: true });
  scope.num('fairness', complexes?.fairness, { min: 0, int: true });
  scope.expect(!!complexes?.templates?.length, 'templates tiene que tener alguna plantilla');
  for (const template of complexes?.templates ?? []) {
    const templateScope = check.scope(`mapgen.json, complejo ${template.id}`);
    templateScope.expect(!!template.buildings?.length, 'buildings no puede estar vacio');
    templateScope.refs('buildings', template.buildings, context.buildingIds);
    templateScope.num('weight', template.weight, { min: Number.MIN_VALUE });
  }
}
