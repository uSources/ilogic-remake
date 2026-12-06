/**
 * Los disparos de la escena de combate en el motor: cumple una andanada (el paso `volley` de
 * systems/battle/battleTimeline.ts) tal como viene. Cada figura, en su momento, dispara y retrocede;
 * cada bala sale de su boca con lo que se ve alli, vuela su tramo (bullets.ts) con su pieza
 * (shotPieces.ts) y su estela, cruza a la otra mitad y llega a su objetivo con lo que se ve al llegar.
 * Que efecto y de que tamaño, el sistema (shotEffects.ts); aqui, una entrada por clase de efecto.
 */
import * as THREE from 'three';
import type { BattleSounds } from '../../ports/battle';
import type { Bullet, Shot } from '../../systems/battle/battleFire';
import type { VolleyStep } from '../../systems/battle/battleTimeline';
import { arrivalHeading, incomingLeg, outgoingLeg, type FlightLeg } from '../../systems/battle/bulletFlight';
import type { ShotEffect, ShotEffectKind } from '../../systems/battle/shotEffects';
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
    await Promise.all(shot.bullets.map((bullet) => this.bullet({ shot, gunner, aimedAt }, bullet, exchange)));
  }

  /** Una bala, en su momento: sale de su boca, cruza a la otra mitad (con lo que se le oye llegar) y llega a su objetivo. */
  private async bullet(aim: Aim, bullet: Bullet, exchange: Exchange): Promise<void> {
    const { time, sounds } = this.host;
    const { weapon } = exchange.step;
    await time.wait(bullet.delay);
    if (aim.shot.isHeard) sounds.play(exchange.shooter.fighter.sounds.shot);
    await this.shoot(exchange, aim.gunner, bullet.barrel);
    await time.wait(weapon.flight.crossing);
    if (aim.shot.isHeard && weapon.incoming) sounds.play(weapon.incoming);
    await this.arrive(aim, bullet, exchange);
  }

  /** Dispara una boca: lo que se ve alli y su pieza, que sale del cuadro por donde diga su arma. */
  private async shoot({ step, shooter }: Exchange, figure: Figure, barrel: number): Promise<void> {
    const muzzle = muzzlePoint(shooter, figure, barrel);
    this.show(step.effects.muzzle, muzzle, shooter);
    await this.fly(shooter, step, outgoingLeg(step.weapon.flight, muzzle, shooter.facing, step.rise));
  }

  /** La pieza llega a donde toca el modelo de su objetivo (si falla, a donde diga el sistema): suena y se ve como acaba. */
  private async arrive({ shot, aimedAt }: Aim, bullet: Bullet, { step, target }: Exchange): Promise<void> {
    const { flight } = step.weapon;
    const to =
      shot.impact === 'miss'
        ? missedAt(target, aimedAt, bullet.aside, step.missesInAir)
        : hitPoint(target, aimedAt, bullet.aside, arrivalHeading(flight, target.facing, step.rise));
    await this.fly(target, step, incomingLeg(flight, to, target.facing, step.rise));
    // Suena en el fotograma en que llega, como el disparo al salir: no al acabar toda la andanada.
    if (shot.isHeard) this.host.sounds.play(step.landingSound);
    this.show(step.effects.landing[shot.impact], to, target);
  }

  /** La pieza de ese arma vuela ese tramo en su mitad, con su estela si la deja. */
  private async fly(side: Side, { weapon }: VolleyStep, leg: FlightLeg): Promise<void> {
    const onMove = weapon.look.trail ? trailOf(side, weapon.look.trail) : () => undefined;
    await flyLeg(fxOf(this.host.time, side), shotPiece(this.host.library, weapon.look), leg, weapon.flight.seconds, onMove);
  }

  private show(effects: readonly ShotEffect[], at: THREE.Vector3, side: Side): void {
    effects.forEach((effect) => this.run(effect, at, side));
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
