/**
 * Todos se mueven a la vez, paso a paso (decidido para la fase 0; ver docs/PLAN-CONQUISTA.md): en
 * cada paso cada equipo avanza un territorio de lo que le toca este turno. Dos equipos enemigos que
 * se cruzan por la misma frontera se encuentran: el mas fuerte empuja al otro y pelean en el
 * territorio del que salia el mas debil (a igualdad, empuja el mas antiguo). Y un equipo que entra
 * donde ya hay alguien de otro dueño se para alli (ademas de pararse al entrar en territorio ajeno).
 */
import type { TerritoryId, WarState, WarTeam, WarTeamId } from '../model';
import { compareKeys } from '../../util/pick';
import { stepsThisTurn, type MoveStep } from './movement';
import { strengthOfUnits } from './world';

/** Un equipo mientras se resuelve el movimiento: donde va y lo que le queda por andar. */
interface Marcher {
  team: WarTeam;
  at: TerritoryId;
  planned: readonly MoveStep[];
  taken: MoveStep[];
  stopped: boolean;
}

const nextStepOf = (marcher: Marcher): MoveStep | undefined => (marcher.stopped ? undefined : marcher.planned[marcher.taken.length]);

/** Quien empuja en un cruce: el mas fuerte; a igualdad, el mas antiguo (id menor). */
const pushes = (war: WarState, a: WarTeam, b: WarTeam): boolean =>
  compareKeys([strengthOfUnits(war, a.units), -a.id], [strengthOfUnits(war, b.units), -b.id]) > 0;

/** El que cruza en sentido contrario a `marcher` por la misma frontera, si es de otro dueño. */
function crossingOf(marchers: readonly Marcher[], marcher: Marcher): Marcher | undefined {
  const step = nextStepOf(marcher);
  return marchers.find(
    (other) => other.team.faction !== marcher.team.faction && other.at === step?.to && nextStepOf(other)?.to === marcher.at,
  );
}

/** Un paso de todos a la vez. En un cruce, el que pierde no da el paso; los dos se paran. */
function stepAll(war: WarState, marchers: readonly Marcher[]): void {
  const moves = marchers.map((marcher) => ({ marcher, step: nextStepOf(marcher), crossing: crossingOf(marchers, marcher) }));
  for (const { marcher, step, crossing } of moves) {
    if (!step) continue;
    const blocked = crossing !== undefined && !pushes(war, marcher.team, crossing.team);
    if (!blocked) {
      marcher.at = step.to;
      marcher.taken.push(step);
    }
    marcher.stopped ||= crossing !== undefined || marcher.taken.length === marcher.planned.length;
  }
}

/** Se para quien ha entrado donde hay alguien de otro dueño. */
function stopOnContact(marchers: readonly Marcher[]): void {
  for (const marcher of marchers) {
    const meets = marchers.some((other) => other.at === marcher.at && other.team.faction !== marcher.team.faction);
    if (meets && marcher.taken.length > 0) marcher.stopped = true;
  }
}

/** Los pasos que da de verdad cada equipo este turno, con todos moviendose a la vez. */
export function movesThisTurn(war: WarState): Map<WarTeamId, MoveStep[]> {
  const marchers: Marcher[] = war.teams.map((team) => {
    const planned = stepsThisTurn(war, team);
    return { team, at: team.at, planned, taken: [], stopped: planned.length === 0 };
  });
  while (marchers.some((marcher) => !marcher.stopped)) {
    stepAll(war, marchers);
    stopOnContact(marchers);
  }
  return new Map(marchers.map((marcher) => [marcher.team.id, marcher.taken]));
}
