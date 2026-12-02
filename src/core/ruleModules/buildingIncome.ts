/**
 * Ingresos de los edificios: al acabar la ronda, cada edificio con dueño le paga lo suyo (su
 * `earning` por el ajuste `incomeScale`; la cuenta en rules/economy.ts, `buildingIncome`). Es un
 * modulo, como el mantenimiento: una partida que no cobra por edificios (`incomeScale` a 0, que un
 * modo puede fijar con `fixedSettings`) no lo lleva. Lo cobra la partida con las demas fuentes
 * (`incomes`, rules/round.ts). La cura sobre edificios propios no es de aqui: la hacen todas las
 * partidas (rules/round.ts).
 */
import { buildingTypeOf } from '../gameContent';
import { posOf } from '../geom';
import type { GameState, TeamId } from '../model';
import { buildingIncome } from '../rules/economy';
import { buildingsOf } from '../rules/queries';
import type { IncomePart, RuleModule } from './hooks';

/** Lo que paga cada edificio del equipo. */
function buildingParts(s: GameState, team: TeamId): IncomePart[] {
  return buildingsOf(s, team).map((building) => {
    const type = buildingTypeOf(s, building);
    return { from: type, amount: buildingIncome(s, type), at: posOf(building) };
  });
}

export const BUILDING_INCOME: RuleModule = {
  id: 'buildingIncome',
  isOn: (settings) => settings.incomeScale > 0,
  hooks: { incomes: [{ source: 'buildings', parts: buildingParts }] },
};
