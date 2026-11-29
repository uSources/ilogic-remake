/**
 * La pieza que queda de la interfaz "caja de juguete": la calavera de pixel. Lo demas va en fichas
 * oscuras de texto (styles/base/panel.css).
 */

/** Una calavera de pixel (8 x 8), del color del texto: «puede caer». */
const SKULL_PIXELS = ['.######.', '########', '##..#..#', '##..#..#', '########', '.##.##.#', '..#####.', '..#.#.#.'];

export function PixelSkull({ size = 16 }: { size?: number }) {
  const cells = SKULL_PIXELS.flatMap((row, y) => [...row].flatMap((cell, x) => (cell === '#' ? [{ x, y }] : [])));
  return (
    <svg class="px-skull" width={size} height={size} viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">
      {cells.map(({ x, y }) => (
        <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
      ))}
    </svg>
  );
}
