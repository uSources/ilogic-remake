/**
 * La ficha de cada unidad en Aprender, «Unidades»: quien es (su apodo y su historia), sus datos, como
 * ataca y se mueve, lo que sabe hacer y contra quien es fuerte y debil, ya en frases. Con las reglas
 * que cuenta la ayuda (HelpRules): lo que depende de un modulo (mando, coste del terreno, habilidades)
 * solo sale si va. Puro (se prueba sin navegador).
 */
import type { BuildingType, MoveType, TerrainType, UnitAttack, UnitType } from '../../core/content';
import { canMoveOn, terrainMoveCost } from '../../core/rules';
import type { UnitRefVM, UnitSheetVM, UnitSkillVM } from '../../hud/store';
import type { HelpRules } from '../../i18n/help';
import { fillIn, fmtList, nameOf, t } from '../../settings';
import { unitIconKey } from '../sprites';
import { strongAgainst, weakAgainst } from './matchups';
import { abilityVM } from './tile';
import { unitCatalogEntry } from './unitCatalog';

/** El nombre de un tipo de movimiento del contenido: «Infantería», «Vehículos», «Aviones»... */
const movementName = (rules: HelpRules, movement: MoveType): string => {
  const type = rules.movements.find((candidate) => candidate.id === movement);
  return type ? nameOf(type) : movement;
};

/** Los nombres sin repetir (dos terrenos pueden llamarse igual). */
const uniqueNames = (names: readonly string[]): string[] => [...new Set(names)];

const unitRef = (unitType: UnitType): UnitRefVM => ({ id: unitType.id, icon: unitIconKey(unitType, true), name: nameOf(unitType) });

/** Hasta donde dispara: a la casilla de al lado o de tanto a tanto. */
const rangeLine = ({ minRange, maxRange }: UnitAttack): string =>
  maxRange === 1 ? t('sheetNextTo') : fillIn(t('sheetRange'), { a: minRange, b: maxRange });

/** Los tipos de movimiento de las unidades a las que puede acertar («Infantería y Vehículos»). */
function targetKinds(rules: HelpRules, attack: UnitAttack): string {
  const kinds = new Set(rules.units.filter((target) => (attack.hitChance[target.id] ?? 0) > 0).map((target) => target.movement));
  return fmtList([...kinds].map((kind) => movementName(rules, kind)));
}

/** Como ataca: hasta donde, si puede moverse y disparar, y a que tipos de unidad (o que no ataca). */
function attackLines(rules: HelpRules, unitType: UnitType): string[] {
  const { attack } = unitType;
  if (!attack) return [t('noAttack')];
  const afterMove = attack.firesAfterMove ? t('sheetFiresAfterMove') : t('sheetNoFireAfterMove');
  return [rangeLine(attack), afterMove, fillIn(t('sheetTargets'), { list: targetKinds(rules, attack) })];
}

/** Los terrenos por los que no pasa y, con la regla del coste del terreno, los que le cuestan mas («Bosque (2)»). */
function terrainLines(rules: HelpRules, movement: MoveType): string[] {
  const blocked = uniqueNames(rules.terrain.filter((terrain) => !canMoveOn(movement, terrain)).map(nameOf));
  const slow = rules.modules.includes('terrainCost') ? slowTerrain(rules.terrain, movement) : [];
  return [
    ...(blocked.length ? [fillIn(t('sheetBlocked'), { list: fmtList(blocked) })] : []),
    ...(slow.length ? [fillIn(t('sheetSlow'), { list: fmtList(slow) })] : []),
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
  const command = rules.modules.includes('commandPoints') ? [fillIn(t('sheetCommand'), { n: unitType.command })] : [];
  return [
    fillIn(t('sheetMove'), { n: unitType.move }),
    fillIn(t('sheetVision'), { n: unitType.vision }),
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
      ? [{ name: fillIn(t('sheetCarries'), { n: unitType.cargoSlots }), desc: unitNames(units, unitType.carries) }]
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
    kind: movementName(rules, unitType.movement),
    canAttack: !!unitType.attack,
    attack: attackLines(rules, unitType),
    moves: moveLines(rules, unitType),
    skills: skills(rules, unitType),
    strong: strongAgainst(rules.units, unitType).map(unitRef),
    weak: weakAgainst(rules.units, unitType).map(unitRef),
  };
}
