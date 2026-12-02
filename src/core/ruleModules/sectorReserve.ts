/**
 * [CAMBIO] La reserva de los sectores (la escaramuza de frente, docs/PLAN-FRENTE.md): al acabar la
 * ronda, cada sector da a quien tiene su corazon lo que diga su complejo (complexes.json, "gives").
 * Lo lleva el modo `front` (`GameMode.ruleModules`), no el juego: en el frente no se cobra por
 * edificios, la reserva sale de aqui.
 */
import { entryOf, type ComplexEffectDef, type ComplexType } from '../content';
import type { GameState, TeamId } from '../model';
import { sectorOwner } from '../rules/queries';
import type { IncomePart, RuleModule } from './hooks';

declare module './hooks' {
  interface RuleModuleIds {
    sectorReserve: true;
  }
}

declare module '../model/events' {
  interface IncomeSources {
    sectorReserve: true;
  }
}

type EffectOf<K extends ComplexEffectDef['kind']> = Extract<ComplexEffectDef, { kind: K }>;

/**
 * Lo que da al dia cada clase de efecto de un complejo (content/complexes.ts, `COMPLEX_EFFECTS`).
 * Una clase nueva tiene que decirlo aqui (el compilador obliga), aunque sea 0.
 */
export const EFFECT_RESERVE: { readonly [K in ComplexEffectDef['kind']]: (effect: EffectOf<K>) => number } = {
  reserve: (effect) => effect.amount,
};

/** Lo que da al dia un sector de ese complejo: lo de todos sus efectos. */
export const sectorReserve = (type: ComplexType): number =>
  type.gives.reduce((total, effect) => total + EFFECT_RESERVE[effect.kind](effect), 0);

/** Lo que da cada sector del equipo. */
function sectorParts(s: GameState, team: TeamId): IncomePart[] {
  return (s.complexes ?? [])
    .filter((complex) => sectorOwner(s, complex) === team)
    .map((complex) => {
      const type = entryOf(s.content.complexes, complex.type, 'complejo');
      return { from: type, amount: sectorReserve(type), at: complex.heart };
    });
}

export const SECTOR_RESERVE: RuleModule = {
  id: 'sectorReserve',
  isOn: () => true,
  hooks: { incomes: [{ source: 'sectorReserve', parts: sectorParts }] },
};
