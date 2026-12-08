/**
 * Los disparos de la escena de combate en el motor: cumple una andanada (el paso `volley` de
 * systems/battle/battleTimeline.ts) tal como viene. Cada figura, en su momento, dispara y retrocede;
 * cada bala sale de su boca, vuela su tramo (bullets.ts) con su pieza (shotPieces.ts) y su estela,
 * cruza a la otra mitad y llega a su objetivo. Lo que se ve y suena en cada uno de esos momentos, y que
 * balas se oyen, lo trae la andanada (systems/battle/shotMoments.ts); aqui solo se cumple, en `happen`
 * (con una entrada por clase de efecto).
 */
import * as THREE from 'three';
import type { BattleSounds } from '../../ports/battle';
import type { Bullet, Shot } from '../../systems/battle/battleFire';
import type { VolleyStep } from '../../systems/battle/battleTimeline';
import { arrivalHeading, incomingLeg, outgoingLeg, type FlightLeg } from '../../systems/battle/bulletFlight';
import type { ShotEffect, ShotEffectKind } from '../../systems/battle/shotEffects';
import { soundOf, type ShotMoment } from '../../systems/battle/shotMoments';
import type { Trail } from '../../systems/battle/weapons';
import { explosion } from '../fx/explosion';
import { sparks } from '../fx/fx';
import type { GlbLibrary } from '../pieces/glbModels';
import { aliveFigures, fxOf, type Figure, type Side } from './battleSide';
import { flyLeg, hitPoint, missedAt, muzzlePoint } from './bullets';
import { recoil } from './figureMoves';
import type { SceneTime } from './sceneTimer';
import { shotPiece } from './shotPieces';

/** Lo que necesitan los disparos: el tiempo de la escena, el sonido y los modelos de las piezas. */
export interface ShotPlayerHost {
  readonly time: SceneTime;
  readonly sounds: BattleSounds;
  readonly library: GlbLibrary;
}

/** Una andanada en marcha: el paso, quien dispara y quien recibe, con sus figuras vivas al empezar (los indices de los disparos son de estas). */
interface Exchange {
  readonly step: VolleyStep;
  readonly shooter: Side;
  readonly target: Side;
  readonly gunners: readonly Figure[];
  readonly targets: readonly Figure[];
}

/** Un disparo en marcha: el disparo, la figura que lo hace y a la que va. */
interface Aim {
  readonly shot: Shot;
  readonly gunner: Figure;
  readonly aimedAt: Figure;
}

/** Una bala en marcha: su disparo, la bala y cual es de las de su disparo (indice en `shot.bullets`). */
interface Flying {
  readonly aim: Aim;
  readonly bullet: Bullet;
  readonly index: number;
}

/** Quien pone cada clase de efecto, en un punto de una mitad. */
type EffectRunners = { readonly [K in ShotEffectKind]: (effect: ShotEffect<K>, at: THREE.Vector3, side: Side) => void };

export class ShotPlayer {
  private readonly effects: EffectRunners = {
    sparks: (effect, at, side) => this.host.time.loose(sparks(fxOf(this.host.time, side), at, effect.power)),
    blast: (effect, at, side) => this.host.time.loose(explosion(fxOf(this.host.time, side), at, at.clone().setY(side.floor), effect.size)),
    puffs: (effect, at, side) => side.particles.emit(effect.puff, at, effect.count),
  };

  constructor(private readonly host: ShotPlayerHost) {}

  /** Los disparos de un lado: cada figura, en su momento, dispara sus balas, que llegan a la otra mitad. */
  async volley(step: VolleyStep, shooter: Side, target: Side): Promise<void> {
    const exchange = { step, shooter, target, gunners: aliveFigures(shooter), targets: aliveFigures(target) };
    await Promise.all(step.shots.map((shot) => this.fire(shot, exchange)));
  }

  /** Un disparo, en su momento: la figura dispara y retrocede, y sale cada una de sus balas. */
  private async fire(shot: Shot, exchange: Exchange): Promise<void> {
    const gunner = exchange.gunners[shot.shooter];
    const aimedAt = exchange.targets[shot.target];
    if (!gunner || !aimedAt) return;
    await this.host.time.wait(shot.at);
    gunner.model.glb?.play('fire');
    this.host.time.loose(recoil(this.host.time, exchange.shooter, gunner));
    const aim = { shot, gunner, aimedAt };
    await Promise.all(shot.bullets.map((bullet, index) => this.bullet({ aim, bullet, index }, exchange)));
  }

  /** Una bala, en su momento: sale de su boca, cruza a la otra mitad y llega a su objetivo. */
  private async bullet(flying: Flying, exchange: Exchange): Promise<void> {
    await this.host.time.wait(flying.bullet.delay);
    await this.shoot(flying, exchange);
    await this.host.time.wait(exchange.step.weapon.flight.crossing);
    await this.arrive(flying, exchange);
  }

  /** Dispara una boca: su momento alli y su pieza, que sale del cuadro por donde diga su arma. */
  private async shoot(flying: Flying, { step, shooter }: Exchange): Promise<void> {
    const muzzle = muzzlePoint(shooter, flying.aim.gunner, flying.bullet.barrel);
    this.happen(step.moments.muzzle, flying, muzzle, shooter);
    await this.fly(shooter, step, outgoingLeg(step.weapon.flight, muzzle, shooter.facing, step.rise));
  }

  /**
   * Reaparece en la otra mitad (su momento al cruzar, donde empieza el tramo) y llega a donde toca el
   * modelo de su objetivo (si falla, a donde diga el sistema), con su momento segun como acaba.
   */
  private async arrive(flying: Flying, { step, target }: Exchange): Promise<void> {
    const { flight } = step.weapon;
    const { shot, aimedAt } = flying.aim;
    const { aside } = flying.bullet;
    const to =
      shot.impact === 'miss'
        ? missedAt(target, aimedAt, aside, step.missesInAir)
        : hitPoint(target, aimedAt, aside, arrivalHeading(flight, target.facing, step.rise));
    const leg = incomingLeg(flight, to, target.facing, step.rise);
    this.happen(step.moments.crossing, flying, new THREE.Vector3(leg.start.x, leg.start.y, leg.start.z), target);
    await this.fly(target, step, leg);
    this.happen(step.moments.landing[shot.impact], flying, to, target);
  }

  /** Un momento de esa bala, tal como lo trae la andanada: suena, si esa bala se oye en el, y se ve donde esta, en su mitad. */
  private happen(moment: ShotMoment, { aim, index }: Flying, at: THREE.Vector3, side: Side): void {
    const sound = soundOf(moment, aim.shot, index);
    if (sound) this.host.sounds.play(sound);
    moment.effects.forEach((effect) => this.run(effect, at, side));
  }

  /** La pieza de ese arma vuela ese tramo en su mitad, con su estela si la deja. */
  private async fly(side: Side, { weapon }: VolleyStep, leg: FlightLeg): Promise<void> {
    const onMove = weapon.look.trail ? trailOf(side, weapon.look.trail) : () => undefined;
    await flyLeg(fxOf(this.host.time, side), shotPiece(this.host.library, weapon.look), leg, weapon.flight.seconds, onMove);
  }

  private run<K extends ShotEffectKind>(effect: ShotEffect<K>, at: THREE.Vector3, side: Side): void {
    this.effects[effect.kind](effect, at, side);
  }
}

/** La estela de una pieza que vuela: una bocanada al salir y otra cada vez que se aleja `spacing` de la anterior. */
function trailOf(side: Side, { spacing }: Trail): (at: THREE.Vector3) => void {
  const lastPuff = new THREE.Vector3();
  let hasPuffed = false;
  return (at) => {
    if (hasPuffed && lastPuff.distanceTo(at) < spacing) return;
    hasPuffed = true;
    lastPuff.copy(at);
    side.particles.emit('trail', at);
  };
}
