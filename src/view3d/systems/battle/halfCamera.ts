/**
 * La camara de una mitad de la escena de combate, como logica (sin three.js): encuadra siempre lo
 * mismo (`FRAME_WIDTH`, battleShots.ts), se acerca despacio mientras dura la escena, se adelanta hacia
 * el enemigo mientras su escuadra dispara, se acerca de golpe al recibir y, con un critico, tiembla. Da
 * su pose como datos (`halfPose`) y el motor la aplica; la mueven los pasos de la escena
 * (battleTimeline.ts) y el reloj (`update`).
 */
import type { BattleHalf } from '../../ports/battle';
import type { CameraPose } from '../../ports/camera';
import { halfPose, smoothStep, type HalfView } from './battleShots';

/** Lo que tarda en acercarse del todo con la escena y en adelantarse (o volver) al disparar, en segundos. */
const SECONDS = { scene: 4.5, lean: 0.4 };
/** El golpe al recibir (y con un critico) y lo que se va por segundo. */
const PUNCH = { hit: 0.7, critical: 1, fade: 1.8 };
/**
 * El temblor de un critico: cuanto mueve lo que se mira, que deprisa (de lado; de arriba abajo,
 * `wobble` veces mas, que no vaya en diagonal) y lo que se va por segundo.
 */
const SHAKE = { size: 0.12, speed: 42, wobble: 1.3, fade: 2.4 };

export class HalfCamera {
  private elapsed = 0;
  private lean = 0;
  private leanFrom = 0;
  private leanGoal = 0;
  private leaning = SECONDS.lean;
  private punch = 0;
  private shake = 0;

  /** `figureHeight`: lo que mide de alto una figura de su escuadra (para mirarla a media altura); `view`: desde donde se filma (las que vuelan, desde abajo). */
  constructor(
    private readonly half: BattleHalf,
    private readonly figureHeight: number,
    private readonly view: HalfView,
  ) {}

  /** Se adelanta hacia el enemigo (mientras su escuadra dispara) o vuelve. */
  leanTowardEnemy(isLeaning: boolean): void {
    this.leanFrom = this.lean;
    this.leanGoal = isLeaning ? 1 : 0;
    this.leaning = 0;
  }

  /** Recibe un golpe: se acerca de golpe y, si es critico, mas y tiembla. */
  takeHit(isCritical: boolean): void {
    this.punch = isCritical ? PUNCH.critical : PUNCH.hit;
    if (isCritical) this.shake = 1;
  }

  /** Pasa el tiempo: se acerca con la escena, sigue adelantandose (o volviendo) y se le pasa el golpe y el temblor. */
  update(seconds: number): void {
    this.elapsed += seconds;
    this.leaning = Math.min(this.leaning + seconds, SECONDS.lean);
    this.lean = this.leanFrom + (this.leanGoal - this.leanFrom) * smoothStep(this.leaning / SECONDS.lean);
    this.punch = Math.max(0, this.punch - seconds * PUNCH.fade);
    this.shake = Math.max(0, this.shake - seconds * SHAKE.fade);
  }

  /** Donde esta ahora: la pose de su mitad, con lo que tiembla. */
  get pose(): CameraPose {
    const progress = smoothStep(Math.min(this.elapsed / SECONDS.scene, 1));
    const pose = halfPose(this.half, this.figureHeight, this.view, { progress, lean: this.lean, punch: smoothStep(this.punch) });
    const jolt = this.shake * SHAKE.size;
    const { target } = pose;
    return {
      ...pose,
      target: {
        x: target.x + Math.sin(this.elapsed * SHAKE.speed) * jolt,
        y: target.y + Math.cos(this.elapsed * SHAKE.speed * SHAKE.wobble) * jolt,
        z: target.z,
      },
    };
  }
}
