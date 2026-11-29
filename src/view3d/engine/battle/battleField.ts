/**
 * La forma del trozo de terreno de cada mitad de la escena de combate (battleView.ts): las casillas
 * que lo forman (las de atras y los lados llevan decorado) y donde se pone cada figura. Datos, sin
 * three.js.
 */

/** Una casilla del trozo de terreno, relativa a su centro, y si lleva decorado. */
export interface FieldTile {
  readonly x: number;
  readonly y: number;
  readonly decorated: boolean;
}

/**
 * El trozo de terreno: de -6 a 6 de ancho y de -5 a 6 de fondo (la camara mira desde delante, +y), de
 * borde a borde del cuadro: no se le ve el corte.
 */
export const FIELD_TILES = { minX: -6, maxX: 6, minY: -5, maxY: 6 } as const;

/** Lleva decorado: las casillas de atras y las de los lados (en medio, las figuras). */
const isDecorated = (x: number, y: number): boolean => y <= -2 || Math.abs(x) >= 4;

export function battleField(): FieldTile[] {
  const tiles: FieldTile[] = [];
  for (let x = FIELD_TILES.minX; x <= FIELD_TILES.maxX; x++) {
    for (let y = FIELD_TILES.minY; y <= FIELD_TILES.maxY; y++) tiles.push({ x, y, decorated: isDecorated(x, y) });
  }
  return tiles;
}

/** Las figuras, en dos filas de cinco (la de delante primero), la de atras algo corrida. */
const COLUMNS = 5;
const SPACING_X = 0.8;
const ROW_DEPTH = 1.05;
const BACK_ROW_SHIFT = 0.45;

/** Donde va cada una de las `count` figuras (x de lado a lado, y de delante a atras). */
export function figureSlots(count: number): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / COLUMNS);
    const column = index % COLUMNS;
    return { x: (column - (COLUMNS - 1) / 2) * SPACING_X + row * BACK_ROW_SHIFT, y: 0.55 - row * ROW_DEPTH };
  });
}
