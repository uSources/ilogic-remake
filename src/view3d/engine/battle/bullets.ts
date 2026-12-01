/**
 * Por donde vuelan las piezas de la escena de combate en cada escenario (en el espacio de la escuadra),
 * cada una por su tramo (systems/battle/bulletFlight.ts, segun su arma) y por el carril de su figura:
 * desde una boca del arma hasta fuera del cuadro y, en la otra mitad, desde fuera del cuadro hasta
 * donde toca el modelo de su objetivo (un rayo contra sus mallas, en la direccion en la que llega) o,
 * si falla, hasta el suelo delante de el (o el aire, si vuela).
 */
import * as THREE from 'three';
import { frontOf, type FigureShape } from '../../systems/battle/battleFire';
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

/** Lo lejos de su objetivo que empieza el rayo que busca donde le da la pieza (casillas: fuera de la escuadra). */
const RAY_REACH = 9;
/** A que altura da la pieza que llega (por lo que mide su objetivo, desde lo mas bajo de su modelo: los aviones vuelan). */
const HIT_HEIGHT = 0.45;
/** Donde revienta la que falla a una que vuela: por delante de ella y por encima de donde le daria (por lo que mide). */
const AIR_MISS = { ahead: 0.35, up: 0.5 };

/** De donde sale la bala de una boca (`barrel`), en la escuadra: su nodo, que va con la torreta, el cañon y el disparo; sin nodos, el pecho. */
export function muzzlePoint(side: SquadShape, figure: SquadFigure, barrel: number): THREE.Vector3 {
  const muzzle = figure.model.muzzles[barrel];
  if (muzzle) return side.squad.worldToLocal(muzzle.getWorldPosition(new THREE.Vector3()));
  return figure.home
    .clone()
    .addScaledVector(towardEnemy(side), CHEST_MUZZLE.ahead * side.height)
    .setY(CHEST_MUZZLE.up * side.height);
}

/**
 * Donde da la pieza que llega a una figura por su carril (apartada `aside` de su centro) yendo hacia
 * `heading`: lo primero que toca de su modelo y, si pasa sin tocarlo (entre las piernas), su caja.
 */
export function hitPoint(side: SquadShape, target: SquadFigure, aside: number, heading: Point3): THREE.Vector3 {
  side.squad.updateWorldMatrix(true, true);
  const aim = lineOf(target, aside).setY(hitHeight(side, target));
  const direction = new THREE.Vector3(heading.x, heading.y, heading.z).normalize();
  const start = side.squad.localToWorld(aim.clone().addScaledVector(direction, -RAY_REACH));
  const ray = new THREE.Raycaster(start, direction.transformDirection(side.squad.matrixWorld), 0, RAY_REACH * 2);
  const [first] = ray.intersectObject(target.model.object, true);
  const entry = first?.point ?? ray.ray.intersectBox(new THREE.Box3().setFromObject(target.model.object), new THREE.Vector3());
  return entry ? side.squad.worldToLocal(entry.clone()) : aim;
}

/** Donde acaba la que falla: en el suelo delante de la figura a la que iba (por su carril) o, si vuela, en el aire cerca de ella. */
export function missPoint(side: SquadShape, target: SquadFigure, aside: number, inAir: boolean): THREE.Vector3 {
  const { footprint } = side.shape;
  const front = frontOf(lineOf(target, aside), footprint, side.facing);
  const ground = new THREE.Vector3(front.x, 0, front.z).addScaledVector(towardEnemy(side), footprint.halfLength);
  if (!inAir) return ground;
  return ground.setY(hitHeight(side, target) + AIR_MISS.up * side.height).addScaledVector(towardEnemy(side), AIR_MISS.ahead * side.height);
}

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

/** Por donde llega una pieza a una figura: su sitio, apartado `aside` hacia la camara. */
const lineOf = (target: SquadFigure, aside: number): THREE.Vector3 => target.home.clone().setZ(target.home.z + aside);

/** A que altura de la escuadra da la pieza que llega a una figura: a esa parte de su modelo, de abajo arriba. */
function hitHeight(side: SquadShape, target: SquadFigure): number {
  const box = new THREE.Box3().setFromObject(target.model.object);
  const bottom = side.squad.worldToLocal(box.min).y;
  const top = side.squad.worldToLocal(box.max).y;
  return bottom + HIT_HEIGHT * (top - bottom);
}

/** Hacia el enemigo de esa escuadra, por el suelo. */
const towardEnemy = (side: SquadShape): THREE.Vector3 => new THREE.Vector3(side.facing, 0, 0);
