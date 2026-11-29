/**
 * [CAMBIO] Criticos (ajuste `criticalBonus`, 0 = sin criticos): atacar con ventaja tactica hace
 * `criticalBonus` de daño de mas. Sin tirada ni reflejos: sale de como estan las unidades, y la
 * prevision lo dice antes de atacar. Hay dos:
 * - en pinza: el atacante esta al lado del enemigo y una unidad suya (o aliada) justo al otro lado;
 * - desde lo alto (con la regla de la elevacion): el atacante esta dos niveles por encima.
 * Vale tambien en el contraataque (es el mismo combate al reves) y en los combates hipoteticos de la
 * IA, que lo buscan solos porque todo pasa por el acierto.
 */
import { heightDifference } from '../elevation';
import { manhattan } from '../geom';
import type { CriticalKind, Engagement, GameState } from '../model';
import { unitAt } from '../rules/queries';
import { areEnemies, isAlive } from '../util/predicates';
import { isFlying } from './elevation';
import type { RuleModule } from './hooks';
import { isRuleOn } from './ruleset';

/** Los niveles que tiene que estar por encima el atacante para que sea critico desde lo alto. */
export const HIGH_GROUND_LEVELS = 2;

/** Una unidad del lado del atacante (no el mismo) en la casilla de detras del defensor, mirando desde el atacante. */
function isPincer(s: GameState, { attacker, defender }: Engagement): boolean {
  if (manhattan(attacker.at, defender.at) !== 1) return false;
  const behind = { x: 2 * defender.at.x - attacker.at.x, y: 2 * defender.at.y - attacker.at.y };
  const partner = unitAt(s, behind);
  return !!partner && partner.uid !== attacker.unit.uid && isAlive(partner) && !areEnemies(s, partner, attacker.unit);
}

/** El atacante esta HIGH_GROUND_LEVELS o mas por encima (con la elevacion; entre aviones, nunca). */
function isHighGround(s: GameState, { attacker, defender }: Engagement): boolean {
  if (!isRuleOn(s, 'elevation') || isFlying(s, attacker.unit) || isFlying(s, defender.unit)) return false;
  return heightDifference(s, attacker.at, defender.at) >= HIGH_GROUND_LEVELS;
}

/** Si el ataque es critico y por que (null si no). */
function criticalOf(s: GameState, fight: Engagement): CriticalKind | null {
  if (isPincer(s, fight)) return 'pincer';
  return isHighGround(s, fight) ? 'highGround' : null;
}

const criticalFactor = (s: GameState, fight: Engagement): number => (criticalOf(s, fight) ? 1 + s.settings.criticalBonus : 1);

export const CRITICAL: RuleModule = {
  id: 'critical',
  isOn: (settings) => settings.criticalBonus > 0,
  hooks: { hitModifiers: [{ id: 'critical', factor: criticalFactor, critical: criticalOf }] },
};
