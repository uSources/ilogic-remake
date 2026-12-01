/**
 * Por donde vuelan las piezas de la escena de combate en cada escenario (en el espacio de la escuadra),
 * cada una por su tramo (systems/battle/bulletFlight.ts, segun su arma) y por el carril de su figura:
 * desde una boca del arma (sus nodos) hasta fuera del cuadro y, en la otra mitad, desde fuera del
 * cuadro hasta donde toca el modelo de su objetivo (un rayo contra sus mallas, en la direccion en la
 * que llega) o, si falla, hasta donde diga systems/battle/battleFire.ts (`missPoint`).
 */
import * as THREE from 'three';
import { aimPoint, missPoint, type FigureShape } from '../../systems/battle/battleFire';
import { OFF_FRAME } from '../../systems/battle/battleShots';
import { legAt, newFlightPoint, type FlightLeg, type Point3 } from '../../systems/battle/bulletFlight';
import type { FxHost } from '../fx/fx';
import type { UnitFigure } from '../pieces/unitPiece';
import { CHEST_MUZZLE } from './figureShape';

/** Una escuadra, para sus balas: su grupo (el espacio de sus figuras), como es cada figura, hacia donde mira y lo que mide de alto una. */
export interface SquadShape {
  readonly squad: THREE.Object3D;
  readonly shape: FigureShape;
  readonly facing: 1 | -1;
  readonly height: number;
}

/** Una figura de la escuadra, para las balas que dispara y las que le llegan: su modelo y su sitio (vuelve a el tras el retroceso y la sacudida). */
export interface SquadFigure {
  readonly model: UnitFigure;
  readonly home: THREE.Vector3;
}

const vectorOf = ({ x, y, z }: Point3): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** De donde sale la bala de una boca (`barrel`), en la escuadra: su nodo, que va con la torreta, el cañon y el disparo; sin nodos, el pecho. */
export function muzzlePoint(side: SquadShape, figure: SquadFigure, barrel: number): THREE.Vector3 {
  const muzzle = figure.model.muzzles[barrel];
  if (muzzle) return side.squad.worldToLocal(muzzle.getWorldPosition(new THREE.Vector3()));
  return figure.home
    .clone()
    .setX(figure.home.x + side.facing * CHEST_MUZZLE.ahead * side.height)
    .setY(CHEST_MUZZLE.up * side.height);
}

/**
 * Donde da la pieza que llega a una figura por su carril (apartada `aside` de su centro) yendo hacia
 * `heading`: lo primero que toca de su modelo y, si pasa sin tocarlo (entre las piernas), su caja.
 */
export function hitPoint(side: SquadShape, target: SquadFigure, aside: number, heading: Point3): THREE.Vector3 {
  side.squad.updateWorldMatrix(true, true);
  const aim = vectorOf(aimPoint(target.home, side.shape, aside));
  const direction = vectorOf(heading).normalize();
  const start = side.squad.localToWorld(aim.clone().addScaledVector(direction, -OFF_FRAME));
  const ray = new THREE.Raycaster(start, direction.transformDirection(side.squad.matrixWorld), 0, OFF_FRAME * 2);
  const [first] = ray.intersectObject(target.model.object, true);
  const entry = first?.point ?? ray.ray.intersectBox(new THREE.Box3().setFromObject(target.model.object), new THREE.Vector3());
  return entry ? side.squad.worldToLocal(entry.clone()) : aim;
}

/** Donde acaba la que falla a una figura (por su carril): en el suelo delante de ella o, si esta en el aire, reventando cerca. */
export const missedAt = (side: SquadShape, target: SquadFigure, aside: number, inAir: boolean): THREE.Vector3 =>
  vectorOf(missPoint(target.home, side.shape, side.facing, aside, inAir));

/** La pieza vuela su tramo en esos segundos, mirando hacia donde va; `onMove`, con donde va a cada momento (para su estela). */
export async function flyLeg(
  host: FxHost,
  piece: THREE.Object3D,
  leg: FlightLeg,
  seconds: number,
  onMove: (at: THREE.Vector3) => void,
): Promise<void> {
  piece.rotation.order = 'YXZ';
  host.layer.add(piece);
  const point = newFlightPoint();
  try {
    await host.animate(seconds, (progress) => {
      const { at, heading } = legAt(leg, progress, point);
      piece.position.set(at.x, at.y, at.z);
      pointAlong(piece, heading);
      onMove(piece.position);
    });
  } finally {
    host.layer.remove(piece);
  }
}

/** Gira la pieza (que mira hacia +z) hacia `heading`, sin ladearla. */
function pointAlong(piece: THREE.Object3D, heading: Point3): void {
  piece.rotation.y = Math.atan2(heading.x, heading.z);
  piece.rotation.x = -Math.atan2(heading.y, Math.hypot(heading.x, heading.z));
}
