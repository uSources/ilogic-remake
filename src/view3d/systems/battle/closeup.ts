/**
 * La escena de combate de cerca, en el propio tablero: al atacar, la camara baja y se acerca de lado a
 * las dos unidades (el atacante a la izquierda), con bandas negras y la viñeta; el ataque se ve como
 * siempre (disparos, chispas, la cifra, las caidas) y la camara vuelve a donde estaba. Aqui se decide la
 * pose de cerca y como se pasa de una pose a otra (puro); el motor solo pone la camara donde se le dice.
 */
import type { CameraPose, Point3 } from '../../ports/camera';

/** Lo que mide la escena de cerca: inclinacion (radianes), distancia minima y por casilla de separacion, y a que altura se mira. */
const CLOSEUP = { pitch: 0.3, minDistance: 2.9, distancePerTile: 1.2, lookHeight: 0.4 };
/** Lo que tarda en acercarse y en volver (segundos). */
export const CLOSEUP_IN = 0.55;
export const CLOSEUP_OUT = 0.45;

/**
 * La pose de cerca: mira al punto medio entre las dos, de lado a la linea que las une (el atacante a la
 * izquierda de la pantalla), baja y a una distancia que deja ver a las dos.
 */
export function closeupPose(attacker: Point3, target: Point3): CameraPose {
  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const apart = Math.hypot(dx, dz);
  return {
    target: { x: (attacker.x + target.x) / 2, y: (attacker.y + target.y) / 2 + CLOSEUP.lookHeight, z: (attacker.z + target.z) / 2 },
    distance: Math.max(CLOSEUP.minDistance, apart * CLOSEUP.distancePerTile + 1.6),
    // La camara se pone al lado: su derecha en la pantalla es la direccion del atacante al blanco.
    yaw: Math.atan2(-dz, dx),
    pitch: CLOSEUP.pitch,
  };
}

/** El giro de `from` a `to` por el camino corto (menos de media vuelta). */
function shortTurn(from: number, to: number): number {
  const turn = ((((to - from) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return from + turn;
}

const mix = (from: number, to: number, k: number): number => from + (to - from) * k;
/** Suave al empezar y al acabar. */
export const easeInOut = (k: number): number => k * k * (3 - 2 * k);

/** La pose a medio camino (`k` de 0 a 1) entre dos, girando por el camino corto. */
export function blendPose(from: CameraPose, to: CameraPose, k: number): CameraPose {
  return {
    target: { x: mix(from.target.x, to.target.x, k), y: mix(from.target.y, to.target.y, k), z: mix(from.target.z, to.target.z, k) },
    distance: mix(from.distance, to.distance, k),
    yaw: mix(from.yaw, shortTurn(from.yaw, to.yaw), k),
    pitch: mix(from.pitch, to.pitch, k),
  };
}

/** Lo que necesita: donde esta cada pieza, la pose de la camara de estrategia, ponerle otra encima, el reloj y la viñeta. */
export interface CloseupHost {
  spotOf(uid: number): Point3 | null;
  strategyPose(): CameraPose;
  /** La pose que manda sobre la de estrategia (null: la de estrategia otra vez). */
  override(pose: CameraPose | null): void;
  animate(seconds: number, step: (progress: number) => void): Promise<void>;
  /** Las bandas negras y la viñeta (y esconder la interfaz de la partida). */
  frame(on: boolean): void;
}

/** Lo que la linea de tiempo le pide a la escena de cerca (timeline.ts). */
export interface CloseupStage {
  focus(attacker: number, target: number): Promise<void>;
  release(): Promise<void>;
}

/** La camara de la escena de cerca: se acerca a dos unidades y luego vuelve. */
export class CloseupCamera implements CloseupStage {
  private closeup: CameraPose | null = null;

  constructor(private readonly host: CloseupHost) {}

  async focus(attacker: number, target: number): Promise<void> {
    const [from, to] = [this.host.spotOf(attacker), this.host.spotOf(target)];
    if (!from || !to) return;
    const start = this.host.strategyPose();
    const closeup = closeupPose(from, to);
    this.closeup = closeup;
    this.host.frame(true);
    await this.host.animate(CLOSEUP_IN, (k) => this.host.override(blendPose(start, closeup, easeInOut(k))));
  }

  async release(): Promise<void> {
    const closeup = this.closeup;
    if (!closeup) return;
    this.closeup = null;
    this.host.frame(false);
    await this.host.animate(CLOSEUP_OUT, (k) => this.host.override(blendPose(closeup, this.host.strategyPose(), easeInOut(k))));
    this.host.override(null);
  }
}
