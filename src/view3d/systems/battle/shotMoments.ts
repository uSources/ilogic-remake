/**
 * Lo que pasa en cada momento de una bala de la escena de combate (puro, sin three.js): al salir de la
 * boca, al cruzar a la otra mitad y al llegar (segun como acabe su disparo), lo que se ve alli
 * (shotEffects.ts) y lo que suena, y que balas se oyen. La andanada lo trae hecho
 * (battleTimeline.ts) y el motor solo lo cumple, en un unico sitio (engine/battle/shotPlayer.ts):
 * un momento o un sonido nuevo es una entrada aqui, no un `if` alli.
 */
import type { SoundName } from '../../../audio/sounds';
import type { Impact, Shot } from './battleFire';
import { landingEffects, muzzleEffects, type ShotEffect } from './shotEffects';
import type { Weapon } from './weapons';

/** Que balas de un disparo que se oye (`Shot.isHeard`) suenan en un momento: todas o solo la primera. */
export type Hearing = 'everyBullet' | 'firstBullet';

/** Lo que suena en un momento y que balas lo hacen sonar. */
export interface MomentSound {
  readonly name: SoundName;
  readonly hearing: Hearing;
}

/** Un momento de una bala: lo que se ve donde esta y lo que suena (null, nada). */
export interface ShotMoment {
  readonly effects: readonly ShotEffect[];
  readonly sound: MomentSound | null;
}

/**
 * Los momentos de las balas de una andanada: al salir de la boca (igual en cada disparo), al cruzar a
 * la otra mitad (donde reaparece) y al llegar, segun como acabe cada disparo.
 */
export interface VolleyMoments {
  readonly muzzle: ShotMoment;
  readonly crossing: ShotMoment;
  readonly landing: Readonly<Record<Impact, ShotMoment>>;
}

export type BulletMoment = keyof VolleyMoments;

/**
 * Que balas se oyen en cada momento. Al salir, todas las del disparo que se oye: es su arma, y asi se
 * oye la rafaga (ra-ta-ta) y los dos cañones (pa-pam). Al cruzar y al llegar, solo la primera: las
 * balas de un disparo vuelan y llegan juntas, y cada bala sonando el silbido o el golpe era un
 * redoble encima de otro (con una ametralladora de dos bocas, seis golpes en un tercio de segundo);
 * asi el golpe suena una vez por disparo que se oye, como el disparo (la primera figura de cada ronda).
 */
export const HEARING: Readonly<Record<BulletMoment, Hearing>> = {
  muzzle: 'everyBullet',
  crossing: 'firstBullet',
  landing: 'firstBullet',
};

/** Lo que suena de una andanada: el disparo de quien dispara y lo que suena al llegar (el guion ya dice si es un golpe o un fallo). */
export interface VolleySounds {
  readonly shot: SoundName;
  readonly landing: SoundName;
}

const soundAt = (moment: BulletMoment, name: SoundName | null): MomentSound | null =>
  name === null ? null : { name, hearing: HEARING[moment] };

/** Los momentos de una andanada de ese arma contra una escuadra que vuela (`inAir`) o no, con esos sonidos; al cruzar, lo que se le oye llegar a su arma (el silbido). */
export function volleyMoments(weapon: Weapon, inAir: boolean, sounds: VolleySounds): VolleyMoments {
  const landing = (impact: Impact): ShotMoment => ({
    effects: landingEffects(weapon.arrival, impact, inAir),
    sound: soundAt('landing', sounds.landing),
  });
  return {
    muzzle: { effects: muzzleEffects(weapon.look), sound: soundAt('muzzle', sounds.shot) },
    crossing: { effects: [], sound: soundAt('crossing', weapon.incoming) },
    landing: { miss: landing('miss'), hit: landing('hit'), critical: landing('critical') },
  };
}

/** Lo que suena en ese momento con la bala `bullet` (su indice en `shot.bullets`: la 0, la que sale antes) de ese disparo; null, nada. */
export function soundOf(moment: ShotMoment, shot: Shot, bullet: number): SoundName | null {
  if (!moment.sound || !shot.isHeard) return null;
  const isHeard = moment.sound.hearing === 'everyBullet' || bullet === 0;
  return isHeard ? moment.sound.name : null;
}
