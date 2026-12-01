/**
 * Por donde van las balas de la escena de combate en cada escenario (en el espacio de la escuadra):
 * rectas por el carril de cada figura (systems/battle/battleFire.ts): desde una boca del arma hasta
 * fuera del cuadro y, en la otra mitad, desde fuera del cuadro hasta donde tocan el modelo de su
 * objetivo (un rayo contra sus mallas), apartadas a lo ancho lo que diga cada bala.
 */
import * as THREE from 'three';
import { frontOf, type FigureShape } from '../../systems/battle/battleFire';
import { projectile, type FxHost } from '../fx/fx';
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

/** El vuelo de una bala, de donde a donde. */
export interface BulletPath {
  readonly from: THREE.Vector3;
  readonly to: THREE.Vector3;
}

/** Lo lejos (por su carril) que acaba la bala que sale y empieza la que llega: fuera del cuadro. */
const OFF_FRAME = 9;
/** A que altura da la bala que llega (por lo que mide su objetivo, desde lo mas bajo de su modelo: los aviones vuelan) y de cuanto mas arriba viene. */
const HIT = { height: 0.45, rise: 0.3 };

/** De donde sale la bala de una boca (`barrel`), en la escuadra: su nodo, que va con la torreta, el cañon y el disparo; sin nodos, el pecho. */
export function muzzlePoint(side: SquadShape, figure: SquadFigure, barrel: number): THREE.Vector3 {
  const muzzle = figure.model.muzzles[barrel];
  if (muzzle) return side.squad.worldToLocal(muzzle.getWorldPosition(new THREE.Vector3()));
  return figure.home
    .clone()
    .addScaledVector(towardEnemy(side), CHEST_MUZZLE.ahead * side.height)
    .setY(CHEST_MUZZLE.up * side.height);
}

/** La bala que sale: de la boca, por el carril de quien dispara, hasta fuera del cuadro. */
export function outgoingPath(muzzle: THREE.Vector3, side: SquadShape): BulletPath {
  return { from: muzzle, to: muzzle.clone().addScaledVector(towardEnemy(side), OFF_FRAME) };
}

/** La bala que llega a una figura por su carril, apartada `aside` de su centro, hasta donde toca su modelo. */
export function incomingPath(side: SquadShape, target: SquadFigure, aside: number): BulletPath {
  return fromOffFrame(hitPoint(side, target, lineOf(target, aside)), side);
}

/** La bala que falla: por el carril de la figura a la que iba, apartada `aside` de su centro, hasta el suelo delante de ella. */
export function missPath(side: SquadShape, target: SquadFigure, aside: number): BulletPath {
  const { footprint } = side.shape;
  const front = frontOf(lineOf(target, aside), footprint, side.facing);
  const ground = new THREE.Vector3(front.x, 0, front.z).addScaledVector(towardEnemy(side), footprint.halfLength);
  return fromOffFrame(ground, side);
}

/** La bala vuela ese camino, recta. */
export function flyAlong(host: FxHost, path: BulletPath): Promise<void> {
  return projectile(host, path.from, path.to, false);
}

/** Por donde llega la bala a una figura: su sitio, apartado `aside` hacia la camara. */
const lineOf = (target: SquadFigure, aside: number): THREE.Vector3 => target.home.clone().setZ(target.home.z + aside);

/**
 * Donde da la bala que llega por esa linea (`line`, en el carril de su objetivo), a la altura de los
 * impactos: lo primero que toca de su modelo y, si pasa sin tocarlo (entre las piernas), la cara de
 * delante de su caja.
 */
function hitPoint(side: SquadShape, target: SquadFigure, line: THREE.Vector3): THREE.Vector3 {
  side.squad.updateWorldMatrix(true, true);
  const height = hitHeight(side, target);
  const start = line.clone().addScaledVector(towardEnemy(side), OFF_FRAME).setY(height);
  const inward = towardEnemy(side).negate().transformDirection(side.squad.matrixWorld);
  const ray = new THREE.Raycaster(side.squad.localToWorld(start), inward, 0, OFF_FRAME);
  const [first] = ray.intersectObject(target.model.object, true);
  if (first) return side.squad.worldToLocal(first.point.clone());
  const front = frontOf(line, side.shape.footprint, side.facing);
  return new THREE.Vector3(front.x, height, front.z);
}

/** A que altura de la escuadra da la bala que llega a una figura: a esa parte de su modelo, de abajo arriba. */
function hitHeight(side: SquadShape, target: SquadFigure): number {
  const box = new THREE.Box3().setFromObject(target.model.object);
  const bottom = side.squad.worldToLocal(box.min).y;
  const top = side.squad.worldToLocal(box.max).y;
  return bottom + HIT.height * (top - bottom);
}

/** Por donde llega una bala a `to`: desde fuera del cuadro por su carril, y algo mas arriba. */
function fromOffFrame(to: THREE.Vector3, side: SquadShape): BulletPath {
  const from = to.clone().addScaledVector(towardEnemy(side), OFF_FRAME);
  from.y += HIT.rise;
  return { from, to };
}

/** Hacia el enemigo de esa escuadra, por el suelo. */
const towardEnemy = (side: SquadShape): THREE.Vector3 => new THREE.Vector3(side.facing, 0, 0);
