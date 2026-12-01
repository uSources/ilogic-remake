/**
 * Lo que se ve de cada disparo de la escena de combate (puro, sin three.js): en la boca al salir y
 * donde acaba al llegar, segun su arma (weapons.ts) y como acaba (battleFire.ts): chispas, una
 * explosion o bocanadas de humo, y de que tamaño. El motor solo los pone donde toca
 * (engine/battle/shotPlayer.ts: una entrada por clase de efecto).
 */
import type { PuffKind } from '../../ports/stage';
import type { Impact } from './battleFire';
import type { Arrival, ShotLook, Weapon } from './weapons';

/** Lo que lleva cada clase de efecto: las chispas, su fuerza; la explosion, su tamaño (1: la de un vehiculo que cae); el humo, de que y cuantas bocanadas. */
interface EffectParts {
  sparks: { readonly power: number };
  blast: { readonly size: number };
  puffs: { readonly puff: PuffKind; readonly count: number };
}

export type ShotEffectKind = keyof EffectParts;

/** Un efecto de un disparo (de la clase `K`; sin decirla, de cualquiera), en la boca o donde llega. */
export type ShotEffect<K extends ShotEffectKind = ShotEffectKind> = { [P in K]: { readonly kind: P } & EffectParts[P] }[K];

/** Lo que se ve de una andanada: en la boca (igual en cada disparo) y al llegar, segun como acabe cada uno. */
export interface VolleyEffects {
  readonly muzzle: readonly ShotEffect[];
  readonly landing: Readonly<Record<Impact, readonly ShotEffect[]>>;
}

/** El fogonazo de la boca: la fuerza de sus chispas. */
const FLASH_SPARKS = 0.45;
/** Al llegar, lo fuertes que son las chispas y lo grande de la explosion (por la de su arma), segun como acabe. */
const IMPACT_SPARKS: Readonly<Record<Impact, number>> = { miss: 0.4, hit: 0.8, critical: 1.3 };
const IMPACT_BLAST: Readonly<Record<Impact, number>> = { miss: 0.8, hit: 1, critical: 1.4 };
/** El estallido del antiaereo: sus bocanadas negras y sus chispas. */
const FLAK_BURST = { puffs: 6, sparks: 0.5 };
/** El polvo que levanta lo que falla y da en el suelo (bocanadas). */
const MISS_DUST = 4;

const sparks = (power: number): ShotEffect => ({ kind: 'sparks', power });
const puffs = (puff: PuffKind, count: number): ShotEffect => ({ kind: 'puffs', puff, count });

/** Lo que se ve en la boca al disparar: el fogonazo y, si echa, su humo. */
export function muzzleEffects(look: ShotLook): ShotEffect[] {
  const smoke = look.muzzleSmoke > 0 ? [puffs('gunSmoke', look.muzzleSmoke)] : [];
  return [sparks(FLASH_SPARKS), ...smoke];
}

/** Lo que se ve donde acaba, segun como acaba su arma y como acaba el disparo; si falla en el suelo (no a uno que vuela), ademas, polvo. */
export function landingEffects(arrival: Arrival, impact: Impact, inAir: boolean): ShotEffect[] {
  const dust = impact === 'miss' && !inAir ? [puffs('dust', MISS_DUST)] : [];
  return [...dust, ...arrivalEffects(arrival, impact)];
}

function arrivalEffects(arrival: Arrival, impact: Impact): ShotEffect[] {
  switch (arrival.kind) {
    case 'sparks':
      return [sparks(IMPACT_SPARKS[impact])];
    case 'blast':
      return [{ kind: 'blast', size: arrival.size * IMPACT_BLAST[impact] }];
    case 'flak':
      return [puffs('flak', FLAK_BURST.puffs), sparks(FLAK_BURST.sparks)];
    default:
      return arrival satisfies never;
  }
}

/** Lo que se ve de una andanada de ese arma contra una escuadra que vuela (`inAir`) o no. */
export function volleyEffects(weapon: Weapon, inAir: boolean): VolleyEffects {
  const landing = (impact: Impact) => landingEffects(weapon.arrival, impact, inAir);
  return { muzzle: muzzleEffects(weapon.look), landing: { miss: landing('miss'), hit: landing('hit'), critical: landing('critical') } };
}
