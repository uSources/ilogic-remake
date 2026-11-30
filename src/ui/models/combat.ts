import type { GameImages } from '../../atlas';
import { combatForecast, criticalOf, engagement, flankBonusFor, killReward } from '../../core/rules';
import type { CriticalKind, GameState, Pos, TeamId, Unit } from '../../core/model';
import { t } from '../../settings';
import type { Anchor, ForecastVM } from '../../hud/store';
import { AS_ACTIVE, unitKey } from '../sprites';

/** Combate: prevision antes de atacar. */

/** «¡Crítico! en pinza», «¡Crítico! desde lo alto». */
export const criticalText = (kind: CriticalKind): string => `${t('critical')} ${t(`critical_${kind}`)}`;

/** Prevision de combate de `attacker` (colocado en `from`) contra `target`, para el equipo que mira. */
export function forecastVM(
  textures: GameImages,
  s: GameState,
  viewer: TeamId,
  attacker: Unit,
  from: Pos,
  target: Unit,
  anchor: Anchor,
  attackerAnchor: Anchor,
): ForecastVM {
  const fight = engagement(attacker, target, { from });
  const forecast = combatForecast(s, fight);
  const critical = criticalOf(s, fight);
  return {
    // El atacante, en color aunque ya se haya movido: es el que va a disparar.
    attackerIcon: unitKey(textures, s, attacker, viewer, AS_ACTIVE),
    defenderIcon: unitKey(textures, s, target, viewer),
    low: forecast.low,
    high: forecast.high,
    expected: forecast.expected,
    lifeBefore: target.life,
    lifeAfter: forecast.lifeAfter,
    killChance: forecast.killChance,
    anchor,
    attackerAnchor,
    flank: flankBonusFor(s, target),
    critical: critical && criticalText(critical),
    bounty: killReward(s, target),
    counter: forecast.counter
      ? {
          low: forecast.counter.low,
          high: forecast.counter.high,
          lifeBefore: attacker.life,
          lifeAfter: forecast.counter.lifeAfter,
          killChance: forecast.counter.killChance,
        }
      : null,
  };
}
