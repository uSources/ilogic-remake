/**
 * Las piezas que vuelan en la escena de combate, una por arma (systems/battle/weapons.ts): modelos de
 * Ashfox (tools/art/ashfox/models/shots.mjs, en assets/models/shots). Sin el modelo, un cubito que
 * brilla, como el proyectil del tablero.
 */
import * as THREE from 'three';
import { SHOT_PIECES, type ShotPiece, type Weapon } from '../../systems/battle/weapons';
import type { GlbLibrary } from '../pieces/glbModels';

const fileOf = (piece: ShotPiece): string => `shots/${piece}`;

/** Los modelos de las piezas, para cargarlos con los demas (`GlbLibrary.load`). */
export const SHOT_MODEL_FILES: readonly string[] = SHOT_PIECES.map(fileOf);

/** La pieza de reserva: lo que mide (casillas) y su color, el de los fogonazos. */
const FALLBACK = { size: 0.08, color: 0xfff3a0 };
const fallbackGeometry = new THREE.BoxGeometry(FALLBACK.size, FALLBACK.size, FALLBACK.size);
const fallbackMaterial = new THREE.MeshBasicMaterial({ color: FALLBACK.color });

/** Una pieza nueva de ese arma, a su tamaño y mirando hacia +z (hacia donde vuela). */
export function shotPiece(library: GlbLibrary, weapon: Weapon): THREE.Object3D {
  const piece = library.copy(fileOf(weapon.piece)) ?? new THREE.Mesh(fallbackGeometry, fallbackMaterial);
  piece.scale.setScalar(weapon.size);
  return piece;
}
