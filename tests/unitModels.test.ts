import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { MODELS, muzzleNodeName } from '../tools/art/ashfox/models/units.mjs';

/** Lo que se mira de un nodo de un GLB. */
interface GltfNode {
  name?: string;
  mesh?: number;
  children?: number[];
}

/** El JSON de un GLB (su primer trozo, despues de la cabecera). */
function gltfOf(file: string): { nodes: GltfNode[] } {
  const glb = readFileSync(`public/assets/models/units/${file}.glb`);
  const jsonLength = glb.readUInt32LE(12);
  return JSON.parse(glb.subarray(20, 20 + jsonLength).toString()) as { nodes: GltfNode[] };
}

/** Los ficheros de los modelos de las unidades que atacan, de cada lado (`tank_blue`, `tank_red`...). */
const ARMED_FILES = defaultContent()
  .units.list.filter((unitType) => unitType.attack)
  .flatMap((unitType) => ['blue', 'red'].map((side) => `${unitType.id.toLowerCase()}_${side}`));

/** Los nodos de las bocas del arma que pide para ese modelo su descripcion (tools/art/ashfox/models/units.mjs), en orden. */
const muzzleNodesWanted = (file: string): string[] => (MODELS[file]?.muzzles ?? []).map((_, index) => muzzleNodeName(index));

/** Si ese GLB tiene ese nodo vacio (sin malla) colgado de un hueso con nombre. */
function hangsFromBone(file: string, name: string): boolean {
  const { nodes } = gltfOf(file);
  const node = nodes.findIndex((candidate) => candidate.name === name);
  const bone = nodes.find((candidate) => candidate.children?.includes(node));
  return node >= 0 && nodes[node]?.mesh === undefined && !!bone?.name;
}

describe('modelos de las unidades (GLB)', () => {
  it('toda unidad que ataca dice de donde salen sus balas: al menos una boca del arma', () => {
    expect(ARMED_FILES.filter((file) => muzzleNodesWanted(file).length === 0)).toEqual([]);
  });

  it('cada boca del arma que pide su descripcion es un nodo vacio (`muzzle`, `muzzle_2`...) colgado de un hueso', () => {
    const missing = ARMED_FILES.flatMap((file) =>
      muzzleNodesWanted(file)
        .filter((node) => !hangsFromBone(file, node))
        .map((node) => `${file}/${node}`),
    );
    expect(missing).toEqual([]);
  });
});
