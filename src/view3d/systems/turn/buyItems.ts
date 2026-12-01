/**
 * La compra en una fabrica propia: lo que dice la lista de cada
 * unidad que fabrica. Su retrato, su nombre y su precio; si no te llega, apagada y con lo que falta; y,
 * la señalada, de que va y con cuanto dinero te quedas.
 */
import { usesCommandPoints, type BuyOption } from '../../../core/rules';
import type { UnitType } from '../../../core/content';
import type { GameState, TeamId } from '../../../core/model';
import type { BuyFactsVM, MenuItemVM } from '../../../hud/store';
import { fillIn, fmtList, fmtNum, nameOf, t } from '../../../settings';
import { abilitiesVM, buyBlockedText, strongAgainst, unitStatsText, weakAgainst } from '../../../ui/hudModels';
import { unitIconKey } from '../../../ui/sprites';

/** «Fuerte contra Soldado, Jeep y Bazuca» (o nada, si no hay ninguna). */
function matchupLine(key: 'buyStrong' | 'buyWeak', units: readonly UnitType[]): string[] {
  return units.length ? [fillIn(t(key), { list: fmtList(units.map(nameOf)) })] : [];
}

/** De que va, una linea por cosa: mueve, alcance y vision (y mando y habilidades); contra que es fuerte; contra que es debil. */
export function aboutUnit(s: GameState, unitType: UnitType): string[] {
  const command = usesCommandPoints(s) ? [`${t('commandShort')} ${unitType.command}`] : [];
  const abilities = abilitiesVM(s, unitType).map((ability) => ability.name);
  const stats = [unitStatsText(unitType), `${t('vision')} ${unitType.vision}`, ...command, ...abilities].join(' · ');
  const units = s.content.units.list;
  return [stats, ...matchupLine('buyStrong', strongAgainst(units, unitType)), ...matchupLine('buyWeak', weakAgainst(units, unitType))];
}

/**
 * Lo que se dice de ella con el dinero `funds`: debajo de su nombre, lo que falta, por que no cabe en el
 * ejercito o que te deja a 0; y, señalada, con cuanto te quedas (o lo que falta, o por que no).
 */
function buyFacts(s: GameState, team: TeamId, option: BuyOption, funds: number): BuyFactsVM {
  const left = funds - option.cost;
  const about = aboutUnit(s, option.unitType);
  if (option.blocked === 'funds') {
    const missing = fmtNum(-left);
    return { note: fillIn(t('buyMissing'), { n: missing }), about, balance: fillIn(t('buyShort'), { n: missing }) };
  }
  if (option.blocked) {
    const why = buyBlockedText(s, team, option.blocked);
    return { note: why, about, balance: why };
  }
  return { note: left === 0 ? t('buyEmpties') : null, about, balance: fillIn(t('buyLeft'), { n: fmtNum(left) }) };
}

/** Una unidad de la lista: su retrato (gris si no se puede), su nombre, su precio y lo que se dice de ella. `team` compra y `funds` es su dinero. */
export function buyItem(s: GameState, team: TeamId, option: BuyOption, funds: number): MenuItemVM {
  const { unitType } = option;
  return {
    id: `buy${unitType.id}`,
    label: nameOf(unitType),
    hint: fmtNum(option.cost),
    icon: unitIconKey(unitType, option.affordable),
    disabled: !option.affordable,
    buy: buyFacts(s, team, option, funds),
  };
}
