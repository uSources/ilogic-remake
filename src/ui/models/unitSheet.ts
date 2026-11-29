/**
 * La ficha de cada unidad en Aprender, «Unidades»: quien es (su apodo y su historia), sus datos, como
 * ataca y se mueve, lo que sabe hacer y contra quien es fuerte y debil, ya en frases. Con las reglas
 * que cuenta la ayuda (HelpRules): lo que depende de un modulo (mando, coste del terreno, habilidades)
 * solo sale si va. Puro (se prueba sin navegador).
 */
import type { BuildingType, MoveType, TerrainType, UnitAttack, UnitType } from '../../core/content';
import { defaultContent } from '../../core/content/default';
import { canMoveOn, terrainMoveCost } from '../../core/rules';
import type { UnitRefVM, UnitSheetVM, UnitSkillVM } from '../../hud/store';
import type { HelpRules } from '../../i18n/help';
import { fmtList, nameOf, t } from '../../settings';
import { unitIconKey } from '../sprites';
import { strongAgainst, weakAgainst } from './matchups';
import { abilityVM } from './tile';
import { unitCatalogEntry } from './unitCatalog';

const fill = (text: string, values: Readonly<Record<string, string | number>>): string =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{${key}}`, String(value)), text);

/** El nombre de un tipo de movimiento: «Infantería», «Vehículos», «Aviones»... */
const movementName = (movement: MoveType): string => {
  const type = defaultContent().movements.byId[movement];
  return type ? nameOf(type) : movement;
};

/** Los nombres sin repetir (dos terrenos pueden llamarse igual). */
const uniqueNames = (names: readonly string[]): string[] => [...new Set(names)];

const unitRef = (unitType: UnitType): UnitRefVM => ({ id: unitType.id, icon: unitIconKey(unitType, true), name: nameOf(unitType) });

/** Hasta donde dispara: a la casilla de al lado o de tanto a tanto. */
const rangeLine = ({ minRange, maxRange }: UnitAttack): string =>
  maxRange === 1 ? t('sheetNextTo') : fill(t('sheetRange'), { a: minRange, b: maxRange });

/** Los tipos de movimiento de las unidades a las que puede acertar («Infantería y Vehículos»). */
function targetKinds(units: readonly UnitType[], attack: UnitAttack): string {
  const kinds = new Set(units.filter((target) => (attack.hitChance[target.id] ?? 0) > 0).map((target) => target.movement));
  return fmtList([...kinds].map(movementName));
}

/** Como ataca: hasta donde, si puede moverse y disparar, y a que tipos de unidad (o que no ataca). */
function attackLines(rules: HelpRules, unitType: UnitType): string[] {
  const { attack } = unitType;
  if (!attack) return [t('noAttack')];
  const afterMove = attack.firesAfterMove ? t('sheetFiresAfterMove') : t('sheetNoFireAfterMove');
  return [rangeLine(attack), afterMove, fill(t('sheetTargets'), { list: targetKinds(rules.units, attack) })];
}

/** Los terrenos por los que no pasa y, con la regla del coste del terreno, los que le cuestan mas («Bosque (2)»). */
function terrainLines(rules: HelpRules, movement: MoveType): string[] {
  const blocked = uniqueNames(rules.terrain.filter((terrain) => !canMoveOn(movement, terrain)).map(nameOf));
  const slow = rules.modules.includes('terrainCost') ? slowTerrain(rules.terrain, movement) : [];
  return [
    ...(blocked.length ? [fill(t('sheetBlocked'), { list: fmtList(blocked) })] : []),
    ...(slow.length ? [fill(t('sheetSlow'), { list: fmtList(slow) })] : []),
  ];
}

const slowTerrain = (terrain: readonly TerrainType[], movement: MoveType): string[] =>
  uniqueNames(
    terrain
      .filter((entry) => canMoveOn(movement, entry) && terrainMoveCost(movement, entry) > 1)
      .map((entry) => `${nameOf(entry)} (${terrainMoveCost(movement, entry)})`),
  );

/** Como se mueve: cuanto mueve y ve, lo que ocupa en el ejercito (con puntos de mando) y por donde va. */
function moveLines(rules: HelpRules, unitType: UnitType): string[] {
  const command = rules.modules.includes('commandPoints') ? [fill(t('sheetCommand'), { n: unitType.command })] : [];
  return [
    fill(t('sheetMove'), { n: unitType.move }),
    fill(t('sheetVision'), { n: unitType.vision }),
    ...command,
    ...terrainLines(rules, unitType.movement),
  ];
}

const buildingNames = (buildings: readonly BuildingType[], ids: readonly string[]): string =>
  fmtList(buildings.filter((building) => ids.includes(building.id)).map(nameOf));

const unitNames = (units: readonly UnitType[], ids: readonly string[]): string =>
  fmtList(units.filter((unitType) => ids.includes(unitType.id)).map(nameOf));

/** Lo que sabe hacer: capturar, llevar a otras, reparar, sus habilidades (si van) y donde se compra y se cura. */
function skills(rules: HelpRules, unitType: UnitType): UnitSkillVM[] {
  const { units, buildings } = rules;
  const abilities = rules.modules.includes('abilities') ? unitType.abilities.map(abilityVM) : [];
  return [
    ...(unitType.canCapture ? [{ name: t('capturesBuildings'), desc: null }] : []),
    ...(unitType.cargoSlots
      ? [{ name: fill(t('sheetCarries'), { n: unitType.cargoSlots }), desc: unitNames(units, unitType.carries) }]
      : []),
    ...(Object.keys(unitType.heals).length ? [{ name: t('sheetRepairs'), desc: unitNames(units, Object.keys(unitType.heals)) }] : []),
    ...abilities,
    ...(unitType.builtAt.length ? [{ name: t('sheetBuiltAt'), desc: buildingNames(buildings, unitType.builtAt) }] : []),
    ...(unitType.repairedAt.length ? [{ name: t('sheetHealedAt'), desc: buildingNames(buildings, unitType.repairedAt) }] : []),
  ];
}

/** La ficha entera de una unidad. */
export function unitSheet(rules: HelpRules, unitType: UnitType): UnitSheetVM {
  return {
    ...unitCatalogEntry(unitType),
    kind: movementName(unitType.movement),
    canAttack: !!unitType.attack,
    attack: attackLines(rules, unitType),
    moves: moveLines(rules, unitType),
    skills: skills(rules, unitType),
    strong: strongAgainst(rules.units, unitType).map(unitRef),
    weak: weakAgainst(rules.units, unitType).map(unitRef),
  };
}
