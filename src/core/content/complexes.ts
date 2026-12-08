/**
 * Complejos (complexes.json): grupos de edificios que el generador pone juntos con la regla
 * `buildingLayout` = 'complexes', cada uno un sector de la escaramuza de frente (docs/PLAN-FRENTE.md).
 *
 * Un complejo nuevo es solo una entrada en complexes.json. Lo que puede llevar crece como datos, una
 * entrada por clase en estas listas:
 * - su forma (`shape`): como van los edificios alrededor del corazon. La validacion de cada forma va
 *   en `COMPLEX_SHAPES`; donde van, en `SHAPE_SPOTS` (mapgen/complexes.ts).
 * - donde se pone (`placement`): `COMPLEX_PLACEMENTS` (mapgen/complexes.ts).
 * - lo que da su sector (`gives`): la validacion de cada efecto en `COMPLEX_EFFECTS`; lo que hace en
 *   la partida, los modulos del modo frente (reserva, `sectorReserve`; unidades, `sectorReinforcements`).
 * Una clase nueva es su forma en el tipo de aqui y su entrada en esas listas (el compilador obliga).
 */
import type { Checker, Scope } from './check';
import type { BuildingDef, ContentContext, Texts } from './types';

/**
 * Como van los demas edificios alrededor del corazon:
 * - around: cada uno en una casilla libre al azar a `radius` casillas o menos (rombo).
 * - fixed: cada uno en su sitio respecto al corazon, `offsets[i]` = [dx, dy] del edificio i.
 */
export type ComplexShapeDef = { kind: 'around'; radius: number } | { kind: 'fixed'; offsets: [number, number][] };

/**
 * Lo que da el sector de un complejo a quien lo tiene (si esta conectado):
 * - reserve: `amount` de reserva cada dia.
 * - unit: una unidad de tipo `unit` (units.json), gratis, en cuanto lo toma y luego cada `every` dias,
 *   mientras no siga viva la anterior (ruleModules/sectorReinforcements.ts).
 */
export type ComplexEffectDef = { kind: 'reserve'; amount: number } | { kind: 'unit'; unit: string; every: number };

/** Donde se pone un complejo neutral: fair = una copia por equipo, a lo mismo de cada Base; middle = uno solo, a igual distancia de todas. */
export type ComplexPlacement = 'fair' | 'middle';

export interface ComplexDef {
  /** Nombre interno (en ingles, sin espacios); lo guardan las partidas. */
  id: string;
  name: Texts;
  /** El de salida de cada equipo (exactamente uno): va en la zona de salida y su corazon es la Base. */
  home?: boolean;
  /** El edificio que decide de quien es el sector (buildings.json). */
  heart: string;
  /** Los demas edificios del complejo (buildings.json). */
  buildings: string[];
  /** Como van alrededor del corazon (si no esta, `around` a 2 casillas). El de salida no la usa: va en su zona. */
  shape?: ComplexShapeDef;
  /** Donde se pone (si no esta, fair). */
  placement?: ComplexPlacement;
  /** Cuanto sale respecto a los demas (si no esta, 1). */
  weight?: number;
  /** Veces que puede salir como mucho en un mapa (una tanda justa cuenta como una). */
  limit?: number;
  /** Los temas de mapa en los que sale (themes.json); si no esta, en todos. */
  themes?: string[];
  /** Lo que da su sector. */
  gives: ComplexEffectDef[];
  comment?: string;
}

/** La forma de un complejo cuando no la dice: los edificios al azar a 2 casillas o menos. */
export const DEFAULT_SHAPE: ComplexShapeDef = { kind: 'around', radius: 2 };
/** Lo mas lejos del corazon que puede ir un edificio de su complejo. */
const MAX_REACH = 4;

/** Una clase de algo del JSON (forma, efecto) tal como viene. */
type OfKind<Union extends { kind: string }, K extends Union['kind']> = Extract<Union, { kind: K }>;
/** Comprueba los numeros de una forma o un efecto de esa clase (`field` es donde esta, para los errores). */
type KindCheck<Union extends { kind: string }, K extends Union['kind']> = (
  scope: Scope,
  field: string,
  value: OfKind<Union, K>,
  complex: ComplexDef,
  context: ContentContext,
) => void;

const isOffset = (value: unknown): value is [number, number] =>
  Array.isArray(value) && value.length === 2 && value.every((delta) => Number.isInteger(delta));

/** La validacion de cada forma. */
export const COMPLEX_SHAPES: { readonly [K in ComplexShapeDef['kind']]: KindCheck<ComplexShapeDef, K> } = {
  around: (scope, field, shape) => {
    scope.num(`${field}.radius`, shape.radius, { min: 1, max: MAX_REACH, int: true });
  },
  fixed: (scope, field, shape, complex) => {
    const offsets = shape.offsets;
    if (!scope.expect(Array.isArray(offsets) && offsets.every(isOffset), `${field}.offsets tiene que ser una lista de [dx, dy]`)) return;
    scope.expect(offsets.length === complex.buildings?.length, `${field}.offsets tiene que tener un sitio por edificio de buildings`);
    const reach = (offset: [number, number]) => Math.abs(offset[0]) + Math.abs(offset[1]);
    scope.expect(
      offsets.every((offset) => reach(offset) >= 1 && reach(offset) <= MAX_REACH),
      `${field}.offsets: cada sitio a entre 1 y ${MAX_REACH} casillas del corazon`,
    );
    scope.expect(new Set(offsets.map(String)).size === offsets.length, `${field}.offsets no puede repetir sitio`);
  },
};

/** La validacion de cada efecto. */
export const COMPLEX_EFFECTS: { readonly [K in ComplexEffectDef['kind']]: KindCheck<ComplexEffectDef, K> } = {
  reserve: (scope, field, effect) => {
    scope.num(`${field}.amount`, effect.amount, { min: 0, int: true });
  },
  unit: (scope, field, effect, _complex, context) => {
    scope.known(`${field}.unit`, effect.unit, context.unitIds, 'la unidad ');
    scope.num(`${field}.every`, effect.every, { min: 1, int: true });
  },
};

/** Donde se puede poner un complejo (las de COMPLEX_PLACEMENTS, mapgen/complexes.ts). */
const PLACEMENTS: readonly ComplexPlacement[] = ['fair', 'middle'];

/** Comprueba algo de una clase (forma, efecto) con la validacion de su clase, si la clase existe. */
function checkKind<Union extends { kind: string }>(
  checks: { readonly [K in Union['kind']]: KindCheck<Union, K> },
  scope: Scope,
  field: string,
  value: Union | undefined,
  complex: ComplexDef,
  context: ContentContext,
): void {
  const kinds = Object.keys(checks);
  if (!value || !kinds.includes(value.kind)) {
    scope.fail(`${field}.kind tiene que ser ${kinds.join(', ')}`);
    return;
  }
  // TypeScript no sabe que la entrada de cada clase recibe un valor de esa misma clase.
  const checkOfKind = checks[value.kind as Union['kind']] as unknown as (
    scope: Scope,
    field: string,
    value: Union,
    complex: ComplexDef,
    context: ContentContext,
  ) => void;
  checkOfKind(scope, field, value, complex, context);
}

export function validateComplexes(
  list: readonly ComplexDef[],
  buildings: readonly BuildingDef[],
  context: ContentContext,
  check: Checker,
): void {
  const top = check.scope('complexes.json');
  if (!top.expect(Array.isArray(list) && list.length > 0, 'tiene que tener una lista "complexes"')) return;
  const ids = new Set<string>();
  list.forEach((complex, index) => {
    const scope = check.scope(`complejo ${typeof complex?.id === 'string' ? complex.id : `#${index}`}`);
    scope.id(complex?.id);
    scope.expect(!ids.has(complex?.id), 'id repetido');
    ids.add(complex?.id);
    validateOneComplex(complex, context, scope);
  });
  const homes = list.filter((complex) => complex?.home);
  const hq = buildings.find((building) => building?.hq)?.id;
  if (top.expect(homes.length === 1, 'tiene que haber exactamente un complejo con "home": true (el de salida)'))
    top.expect(homes[0]!.heart === hq, `el corazon del complejo de salida tiene que ser el cuartel general (${hq})`);
  top.expect(
    list.some((complex) => !complex?.home),
    'tiene que haber algun complejo que no sea el de salida',
  );
}

function validateOneComplex(complex: ComplexDef, context: ContentContext, scope: Scope): void {
  scope.texts('name', complex?.name);
  if (complex?.home !== undefined) scope.bool('home', complex.home);
  scope.known('heart', complex?.heart, context.buildingIds, 'el edificio ');
  scope.refs('buildings', complex?.buildings, context.buildingIds);
  if (complex?.shape !== undefined) checkKind(COMPLEX_SHAPES, scope, 'shape', complex.shape, complex, context);
  if (complex?.placement !== undefined)
    scope.expect(PLACEMENTS.includes(complex.placement), `placement tiene que ser ${PLACEMENTS.join(' o ')}`);
  if (complex?.weight !== undefined) scope.num('weight', complex.weight, { min: Number.MIN_VALUE });
  if (complex?.limit !== undefined) scope.num('limit', complex.limit, { min: 1, int: true });
  if (complex?.themes !== undefined) scope.refs('themes', complex.themes, context.themeIds);
  if (!scope.expect(Array.isArray(complex?.gives), 'gives tiene que ser una lista (vacia si no da nada)')) return;
  complex.gives.forEach((effect, index) => checkKind(COMPLEX_EFFECTS, scope, `gives[${index}]`, effect, complex, context));
}

/** Un complejo, resuelto al cargar el contenido (complexes.json), con lo que no dice ya puesto. */
export interface ComplexType {
  readonly id: string;
  readonly name: Texts;
  readonly isHome: boolean;
  readonly heart: string;
  readonly buildings: readonly string[];
  readonly shape: Readonly<ComplexShapeDef>;
  readonly placement: ComplexPlacement;
  readonly weight: number;
  /** Veces que puede salir como mucho en un mapa (Infinity = sin limite). */
  readonly limit: number;
  /** Los temas en los que sale (null = en todos). */
  readonly themes: readonly string[] | null;
  readonly gives: readonly Readonly<ComplexEffectDef>[];
}

export function buildComplexTypes(list: readonly ComplexDef[]): ComplexType[] {
  return list.map((definition) => ({
    id: definition.id,
    name: definition.name,
    isHome: !!definition.home,
    heart: definition.heart,
    buildings: [...definition.buildings],
    shape: definition.shape ?? DEFAULT_SHAPE,
    placement: definition.placement ?? 'fair',
    weight: definition.weight ?? 1,
    limit: definition.limit ?? Infinity,
    themes: definition.themes ?? null,
    gives: definition.gives.map((effect) => ({ ...effect })),
  }));
}
