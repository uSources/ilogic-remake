/**
 * [CAMBIO] Derrota sin ejercito (ajuste `routDefeat`): cae quien se queda sin unidades y no puede sacar
 * ninguna. Antes solo caia quien perdia la Base o se quedaba tambien sin edificios, y un bando ya
 * vencido aguantaba dias sin ejercito, con la Base rodeada, hasta que llegaba alguien que capturase.
 */
import type { Building, GameState, TeamId } from '../model';
import { buyOptions, canBuyAt, productionBlock, projectedIncome } from '../rules/economy';
import { buildingsOf, teamUnits } from '../rules/queries';
import { teamState } from '../teams';
import type { RuleModule } from './hooks';

/**
 * El dinero con el que podra comprar en su proximo turno: el de ahora y lo que cobra al acabar el
 * dia. Sin ese ingreso, perder la ultima unidad con la caja vacia (la IA gasta todo) seria caer aunque
 * al dia siguiente pudiera reponer.
 */
const fundsForNextTurn = (s: GameState, team: TeamId): number => teamState(s, team).funds + Math.max(0, projectedIncome(s, team));

/** En ese edificio podra sacar alguna unidad: esta libre, nada se lo impide (`productionBlock`) y hay alguna que le llega con `funds`. */
const canRebuildAt = (s: GameState, building: Building, funds: number): boolean =>
  canBuyAt(s, building) && productionBlock(s, building) === null && buyOptions(s, building).some((option) => option.cost <= funds);

/** Sin unidades y sin edificio donde sacar alguna con lo que tendra. */
function isRouted(s: GameState, team: TeamId): boolean {
  if (teamUnits(s, team).length > 0) return false;
  const funds = fundsForNextTurn(s, team);
  return !buildingsOf(s, team).some((building) => canRebuildAt(s, building, funds));
}

export const ROUT: RuleModule = {
  id: 'rout',
  isOn: (settings) => settings.routDefeat,
  hooks: { defeatRules: [{ reason: 'routed', falls: isRouted }] },
};
