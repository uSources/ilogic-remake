/**
 * [CAMBIO] Las fronteras de los sectores (escaramuza de frente): una tira fina por dentro de cada lado
 * de casilla que da a otro sector, del color del lado que lo tiene (apagado si esta cortado) y gris
 * si es de nadie. Solo dibuja
 * lo que le dice systems/board/sectorBorders.ts; sobre el relieve, en trozos (groundFit.ts).
 */
import * as THREE from 'three';
import type { OwnerSide } from '../../../ui/sides';
import type { BorderEnd, SectorBorder } from '../../systems/board/sectorBorders';
import { stripsOn, type MarkGround } from './groundFit';
import { flatMaterial, instanced, makeRoomFor, unitBox, type StripSize } from './markParts';
import { CAPTURE_COLOR } from '../pieces/sidePaint';

/** Por debajo de las demas marcas (alcance, amenaza), que mandan sobre ella. */
const LIFT = 0.008;
/** Un poco hacia dentro del lado: las dos lineas de una frontera se ven juntas pero separadas. */
const INSET = 0.42;
const LINE: StripSize = { width: 0.06, height: 0.03 };
/** Gris de lo que no es de nadie: se lee sobre la hierba, la arena y la nieve sin parecer de un bando. */
const NEUTRAL_GREY = '#9ea4ad';
/** Las fronteras no son mas que esto de entrada (las mallas crecen si hace falta). */
const START_PIECES = 512;

/** Hasta donde llega una linea por cada punta, desde el centro de la casilla, segun como acaba. */
const END_REACH: Readonly<Record<BorderEnd, number>> = {
  straight: 0.5,
  outer: INSET,
  inner: 1 - INSET + LINE.width,
};

/** Donde va la tira de una frontera: su largo y lo que se corre a lo largo del lado. */
function placementOf(border: SectorBorder) {
  const back = END_REACH[border.ends[0]];
  const ahead = END_REACH[border.ends[1]];
  return { inset: INSET, length: back + ahead, shift: (ahead - back) / 2, lift: LIFT };
}

const LINE_COLORS: Readonly<Record<OwnerSide, string>> = { ...CAPTURE_COLOR, neutral: NEUTRAL_GREY };
/** Lo que queda del color en un sector cortado (sin suministro): el mismo bando, apagado. */
const CUT_OFF_SHADE = 0.45;

/** Como se pinta una linea: de que lado y si su sector esta cortado. */
interface LineLook {
  readonly owner: OwnerSide;
  readonly cutOff: boolean;
}

const LOOKS: readonly LineLook[] = (Object.keys(LINE_COLORS) as OwnerSide[]).flatMap((owner) => [
  { owner, cutOff: false },
  { owner, cutOff: true },
]);

function colorOf(look: LineLook): number {
  const color = new THREE.Color(LINE_COLORS[look.owner]);
  return (look.cutOff ? color.multiplyScalar(CUT_OFF_SHADE) : color).getHex();
}

const hasLook = (border: SectorBorder, look: LineLook) => border.owner === look.owner && border.cutOff === look.cutOff;

export class SectorLines {
  readonly object = new THREE.Group();
  /** Una malla por aspecto de linea, en el orden de LOOKS. */
  private readonly meshes: readonly THREE.InstancedMesh[];

  constructor(private readonly ground: MarkGround) {
    this.meshes = LOOKS.map((look) => instanced(unitBox(), flatMaterial(colorOf(look), 1), START_PIECES));
    this.object.add(...this.meshes);
  }

  /** Dibuja estas fronteras (vacio: ninguna). */
  show(borders: readonly SectorBorder[]): void {
    LOOKS.forEach((look, index) => {
      const mesh = this.meshes[index]!;
      const matrices = borders
        .filter((border) => hasLook(border, look))
        .flatMap((border) => stripsOn(this.ground, border.pos, border.side, placementOf(border), LINE));
      makeRoomFor(mesh, matrices.length);
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.count = matrices.length;
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}
