/**
 * Las piezas que vuelan en la escena de combate, una por arma (systems/battle/weapons.ts): modelos de
 * Ashfox (tools/art/ashfox/models/shots.mjs, en assets/models/shots). Sin el modelo, el proyectil del
 * tablero (un cubito que brilla).
 */
import type * as THREE from 'three';
import { SHOT_PIECES, type ShotLook, type ShotPiece } from '../../systems/battle/weapons';
import { shellPiece } from '../fx/fx';
import type { GlbLibrary } from '../pieces/glbModels';

const fileOf = (piece: ShotPiece): string => `shots/${piece}`;

/** Los modelos de las piezas, para cargarlos con los demas (`GlbLibrary.load`). */
export const SHOT_MODEL_FILES: readonly string[] = SHOT_PIECES.map(fileOf);

/** Una pieza nueva con ese aspecto, a su tamaño y mirando hacia +z (hacia donde vuela). */
export function shotPiece(library: GlbLibrary, look: ShotLook): THREE.Object3D {
  const piece = library.copy(fileOf(look.piece)) ?? shellPiece();
  piece.scale.setScalar(look.size);
  return piece;
}
