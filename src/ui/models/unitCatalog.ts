import type { UnitType } from '../../core/content';
import type { UnitCardVM } from '../../hud/store';
import { fmtNum, inLang, nameOf } from '../../settings';
import { unitIconKey } from '../sprites';
import { unitStatChips } from './tile';

/** El apodo y el texto de una unidad, en el idioma del juego. */
function loreOf(unitType: UnitType): UnitCardVM['lore'] {
  const { lore } = unitType;
  return lore && { nickname: inLang(lore.nickname), text: inLang(lore.text) };
}

/** Aprender: las unidades que se pueden comprar, en el orden del contenido, con su retrato, precio, datos y lore. */
export function unitCatalog(units: readonly UnitType[]): UnitCardVM[] {
  return units
    .filter((unitType) => unitType.builtAt.length > 0)
    .map((unitType) => ({
      id: unitType.id,
      icon: unitIconKey(unitType, true),
      name: nameOf(unitType),
      cost: fmtNum(unitType.cost),
      stats: unitStatChips(unitType),
      lore: loreOf(unitType),
    }));
}
