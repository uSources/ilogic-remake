/** Recorrer un grafo pequeño (los sectores de la escaramuza de frente, por ejemplo) sin escribir el bucle cada vez. */

/** Todo a lo que se llega desde `starts` siguiendo `next` (los de salida incluidos), cada uno una vez. */
export function reachableFrom<T>(starts: Iterable<T>, next: (node: T) => Iterable<T>): Set<T> {
  const reached = new Set(starts);
  const pending = [...reached];
  for (let node = pending.pop(); node !== undefined; node = pending.pop())
    for (const neighbor of next(node)) {
      if (reached.has(neighbor)) continue;
      reached.add(neighbor);
      pending.push(neighbor);
    }
  return reached;
}
