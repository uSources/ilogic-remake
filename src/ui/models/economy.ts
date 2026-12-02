import { unitTypeOf } from '../../core/gameContent';
import {
  allianceScore,
  commandUsed,
  commandPointsCap,
  hooksOf,
  incomeOf,
  isRuleOn,
  rivalScore,
  teamUnits,
  upkeepOf,
  type BuyOption,
  type IncomePart,
  buildingsOf,
} from '../../core/rules';
import { teamState } from '../../core/teams';
import type { Texts, UnitType } from '../../core/content';
import type { GameState, TeamId } from '../../core/model';
import type { BreakdownLineVM, DayInfoVM, EconomyVM } from '../../hud/store';
import { fillIn, nameOf, t } from '../../settings';

/** Dinero y dias: por que no se puede comprar, desglose del dinero y del dia (barra de arriba). */

/**
 * Por que no se puede comprar una unidad (menu de compra y aviso). Los topes del ejercito se pueden
 * ampliar (`ArmyLimits`: un modo con el suyo), asi que uno sin texto propio dice que no cabe.
 */
export function buyBlockedText(s: GameState, team: TeamId, blocked: NonNullable<BuyOption['blocked']>): string {
  switch (blocked) {
    case 'funds':
      return t('cantAfford');
    case 'units':
      return t('unitLimit').replace('{n}', String(s.settings.maxUnits));
    case 'command':
      return t('commandLimit').replace('{n}', String(commandPointsCap(s, team) ?? 0));
    case 'cutOff':
      return t('cutOff');
    default:
      return t('armyFull');
  }
}
/** Un tipo del contenido (unidad o edificio): se cuenta por el y se enseña su nombre. */
type Named = { readonly name: Texts };

/** Junta lo que da cada cosa por lo que es: filas "3 × Ciudad" con lo que suman. Orden: de mas a menos cantidad. */
function tallyLines(parts: readonly Pick<IncomePart, 'from' | 'amount'>[]): BreakdownLineVM[] {
  const lines = new Map<Named, { count: number; amount: number }>();
  for (const { from, amount } of parts) {
    const line = lines.get(from) ?? { count: 0, amount: 0 };
    lines.set(from, { count: line.count + 1, amount: line.amount + amount });
  }
  return [...lines]
    .map(([from, line]) => ({ label: nameOf(from), ...line }))
    .sort((first, second) => second.amount - first.amount || first.label.localeCompare(second.label));
}

/** Cuenta por tipo y multiplica: filas "3 × Ciudad". */
const tally = <T extends Named>(types: readonly T[], each: (type: T) => number): BreakdownLineVM[] =>
  tallyLines(types.map((type) => ({ from: type, amount: each(type) })));

/**
 * Desglose del dinero de un equipo: ingresos por lo que los da (tipo de edificio, complejo), mantenimiento por tipo de unidad,
 * lo que queda por dia, con cuanto se empieza el proximo turno y los puntos de mando por tipo. Mismas
 * cuentas que endRound (las cifras de cada fila de mantenimiento son su parte sin redondear; el total
 * es el que se cobra, redondeado a 100).
 */
export function economyVM(s: GameState, team: TeamId): EconomyVM {
  const parts = hooksOf(s, 'incomes').flatMap((rule) => rule.parts(s, team));
  const units = teamUnits(s, team).map((unit) => unitTypeOf(s, unit));
  const income = incomeOf(s, team);
  const upkeep = upkeepOf(s, team);
  // endRound cobra primero y despues paga lo que pueda del mantenimiento.
  const afterIncome = teamState(s, team).funds + income;
  const paid = Math.min(upkeep, afterIncome);
  return {
    income: {
      lines: tallyLines(parts),
      total: income,
      scale: isRuleOn(s, 'buildingIncome') ? s.settings.incomeScale : 1,
    },
    upkeep: isRuleOn(s, 'upkeep')
      ? {
          lines: tally(units, (unitType) => Math.round(unitType.cost * s.settings.upkeep)),
          total: upkeep,
          rate: s.settings.upkeep,
        }
      : null,
    net: income - upkeep,
    next: Math.min(afterIncome - paid, s.content.maxFunds),
    shortfall: paid < upkeep ? paid : null,
    commandPoints: commandPointsOf(s, team, units),
  };
}

/** Los puntos de mando del equipo, o null si la partida no los lleva (el modulo commandPoints). */
function commandPointsOf(s: GameState, team: TeamId, units: readonly UnitType[]): EconomyVM['commandPoints'] {
  const max = commandPointsCap(s, team);
  if (max === null) return null;
  return { lines: tally(units, (unitType) => unitType.command), used: commandUsed(s, team), max, capNote: commandCapNote(s, team) };
}

/** De donde sale el tope de mando: la base y lo de cada edificio (null si los edificios no suman). */
function commandCapNote(s: GameState, team: TeamId): string | null {
  const { commandPoints: base, commandPerBuilding: perBuilding } = s.settings;
  if (base === null || perBuilding === 0) return null;
  return fillIn(t('ecoCommandCap'), { base, per: perBuilding, n: buildingsOf(s, team).length });
}

/**
 * Desglose del dia para el equipo que mira: limite, dias que quedan y puntos si se acabase ahora (los
 * de su alianza y los de la mejor alianza enemiga).
 */
export function dayInfoVM(s: GameState, viewer: TeamId): DayInfoVM {
  const limit = s.settings.dayLimit;
  return {
    day: s.day,
    limit,
    left: limit === null ? null : Math.max(0, limit - s.day + 1),
    score: limit === null ? null : [allianceScore(s, viewer), rivalScore(s, viewer)],
  };
}
