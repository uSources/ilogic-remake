import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { MODELS } from '../tools/art/ashfox/models/shots.mjs';
import { OFF_FRAME } from '../src/view3d/systems/battle/battleShots';
import { isWeaponId, SHOT_PIECES, WEAPON_IDS, WEAPONS, weaponOf } from '../src/view3d/systems/battle/weapons';

/** Las armas que llevan las unidades de units.json. */
const UNIT_WEAPONS = defaultContent().units.list.flatMap((unitType) => (unitType.attack ? [unitType.attack.weapon] : []));

/** La lista de armas que admite units.schema.json: el `enum` de la propiedad `weapon`, donde este. */
function weaponEnumOf(node: unknown): unknown {
  if (typeof node !== 'object' || node === null) return undefined;
  if ('weapon' in node && typeof node.weapon === 'object' && node.weapon !== null && 'enum' in node.weapon) return node.weapon.enum;
  return Object.values(node)
    .map(weaponEnumOf)
    .find((found) => found !== undefined);
}

describe('las armas de la escena de combate', () => {
  it('toda unidad que ataca lleva un arma del catalogo', () => {
    expect(UNIT_WEAPONS.filter((weapon) => !isWeaponId(weapon))).toEqual([]);
  });

  it('units.schema.json admite justo las armas del catalogo', () => {
    const schema: unknown = JSON.parse(readFileSync('src/core/content/units.schema.json', 'utf8'));
    const listed = weaponEnumOf(schema);
    expect(Array.isArray(listed) ? [...listed].sort() : listed).toEqual([...WEAPON_IDS].sort());
  });

  it('cada pieza que vuela tiene su modelo de Ashfox y su GLB exportado', () => {
    expect(Object.keys(MODELS).sort()).toEqual([...SHOT_PIECES].sort());
    expect(SHOT_PIECES.filter((piece) => !existsSync(`public/assets/models/shots/${piece}.glb`))).toEqual([]);
  });

  it('un arma que no esta en el catalogo (o ninguna) dispara como un fusil', () => {
    expect(weaponOf('lanzaguisantes')).toBe(WEAPONS.rifle);
    expect(weaponOf(null)).toBe(WEAPONS.rifle);
    expect(weaponOf('bomb')).toBe(WEAPONS.bomb);
  });

  it('cada arma suelta al menos una bala, tarda algo en cada tramo, sale del cuadro y lo que explota, explota algo', () => {
    const odd = WEAPON_IDS.filter((id) => {
      const { burst, flight, arrival } = WEAPONS[id];
      const isBlastless = arrival.kind === 'blast' && arrival.size <= 0;
      return burst < 1 || flight.seconds <= 0 || flight.crossing < 0 || flight.reach < OFF_FRAME || isBlastless;
    });
    expect(odd).toEqual([]);
  });
});
