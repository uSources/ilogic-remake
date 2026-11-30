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

/** Una unidad en Aprender: su retrato, nombre, precio, datos y lore. */
export const unitCatalogEntry = (unitType: UnitType): UnitCardVM => ({
  id: unitType.id,
  icon: unitIconKey(unitType, true),
  name: nameOf(unitType),
  cost: fmtNum(unitType.cost),
  stats: unitStatChips(unitType),
  lore: loreOf(unitType),
});

/** Las unidades que se pueden comprar, en el orden del contenido. */
export const purchasableUnits = (units: readonly UnitType[]): UnitType[] => units.filter((unitType) => unitType.builtAt.length > 0);

/** Aprender: las unidades que se pueden comprar, en el orden del contenido, con su retrato, precio, datos y lore. */
export const unitCatalog = (units: readonly UnitType[]): UnitCardVM[] => purchasableUnits(units).map(unitCatalogEntry);
