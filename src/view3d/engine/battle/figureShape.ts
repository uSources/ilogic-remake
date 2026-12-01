/**
 * Lo que mide una figura de la escena de combate, para colocar la escuadra y decidir sus disparos
 * (systems/battle/): se mide el modelo recien hecho, en el origen y mirando hacia +z, y se da como
 * queda mirando al enemigo.
 */
import * as THREE from 'three';
import type { FigureShape, GroundOffset, Stature } from '../../systems/battle/battleFire';
import type { UnitFigure } from '../pieces/unitPiece';

/** Lo que mide una figura: de lado a lado por el suelo (lo mas ancho) y de alto, y su forma mirando al enemigo. */
export interface FigureMeasure {
  readonly size: number;
  readonly height: number;
  readonly shape: FigureShape;
}

/** Lo poco que mide de ancho y de largo, como mucho, una figura sin modelo (que no quede una huella vacia). */
const MIN_HALF_SIZE = 0.25;
/** Sin nodos de las bocas del arma (un modelo de bloques), dispara desde delante del pecho (por lo que mide la figura). */
export const CHEST_MUZZLE = { up: 0.42, ahead: 0.5 };

/**
 * Lo que mide la figura de ese modelo (sin modelo, una escuadra vacia) y su forma mirando hacia
 * `facing`: su caja (por el suelo y de abajo arriba) y las bocas de su arma.
 */
export function measureFigure(model: UnitFigure | undefined, facing: 1 | -1): FigureMeasure {
  const box = new THREE.Box3().setFromObject(model?.object ?? new THREE.Object3D());
  const across = box.max.x - box.min.x;
  const along = box.max.z - box.min.z;
  const stature = statureOf(box);
  const height = stature.top - stature.bottom;
  const footprint = {
    ...groundOffsetOf(box.getCenter(new THREE.Vector3()), facing),
    halfLength: Math.max(along / 2, MIN_HALF_SIZE),
    halfWidth: Math.max(across / 2, MIN_HALF_SIZE),
  };
  const muzzles = model ? muzzleOffsetsOf(model, facing, height) : [];
  return { size: Math.max(across, along), height, shape: { footprint, stature, muzzles } };
}

/** De abajo arriba, la caja de un modelo en el origen (sin modelo, nada). */
const statureOf = (box: THREE.Box3): Stature => (box.isEmpty() ? { bottom: 0, top: 0 } : { bottom: box.min.y, top: box.max.y });

/** Donde tiene las bocas del arma la figura quieta, por el suelo y mirando al enemigo; sin nodos, una delante del pecho. */
function muzzleOffsetsOf(model: UnitFigure, facing: 1 | -1, height: number): GroundOffset[] {
  if (!model.muzzles.length) return [{ ahead: CHEST_MUZZLE.ahead * height, aside: 0 }];
  model.object.updateWorldMatrix(true, true);
  const origin = model.object.getWorldPosition(new THREE.Vector3());
  return model.muzzles.map((muzzle) => groundOffsetOf(muzzle.getWorldPosition(new THREE.Vector3()).sub(origin), facing));
}

/**
 * Un punto de un modelo que mira hacia +z, visto ya mirando al enemigo (`facing`): lo que queda por
 * delante y hacia la camara. Girado hacia +x, su izquierda (-x) queda hacia la camara; hacia -x, al reves.
 */
function groundOffsetOf(point: THREE.Vector3, facing: 1 | -1): GroundOffset {
  return { ahead: point.z, aside: -facing * point.x };
}
