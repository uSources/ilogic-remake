/**
 * Las marcas que dejan las unidades en el suelo: al moverse, su huella (las rodadas o las pisadas que
 * diga systems/board/groundTrails.ts); al caer, una mancha quemada. Son manchas oscuras a ras de suelo
 * en una malla instanciada que se va reciclando (las mas viejas dejan sitio a las nuevas) y que se
 * encogen hasta borrarse al cabo de un rato.
 */
import * as THREE from 'three';
import { printOf, type GroundTrail } from '../../systems/board/groundTrails';

const MAX_MARKS = 600;
const MARK_SECONDS = 14;
/** Lo que tarda en borrarse al final de su vida. */
const FADE_SECONDS = 4;
/** Lo justo por encima del suelo para no parpadear con el. */
const LIFT = 0.008;
const TRACK_COLOR = new THREE.Color(0x3a2a1a);
const SCORCH_COLOR = new THREE.Color(0x14100c);
const SCORCH_SIZE = 0.6;
const MARK_OPACITY = 0.45;

interface Mark {
  at: THREE.Vector3;
  heading: number;
  width: number;
  length: number;
  color: THREE.Color;
  age: number;
}

export class GroundMarks {
  readonly mesh: THREE.InstancedMesh;
  private readonly marks: (Mark | null)[] = Array.from({ length: MAX_MARKS }, () => null);
  private next = 0;
  /** Las veces que se ha dejado huella: las marcas de cada vez van por turnos (un pie y otro). */
  private prints = 0;

  constructor() {
    // Blanco: el color de cada marca va en la suya (setColorAt).
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: MARK_OPACITY, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, MAX_MARKS);
    this.mesh.count = MAX_MARKS;
    this.mesh.frustumCulled = false;
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let index = 0; index < MAX_MARKS; index++) {
      this.mesh.setMatrixAt(index, hidden);
      this.mesh.setColorAt(index, TRACK_COLOR);
    }
  }

  /** Las marcas de esa huella en `at` (el suelo), mirando hacia `heading` (radianes, como las piezas). */
  leave(at: THREE.Vector3, heading: number, trail: GroundTrail): void {
    const across = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
    for (const aside of printOf(trail, this.prints++))
      this.add({
        at: at.clone().addScaledVector(across, aside),
        heading,
        width: trail.width,
        length: trail.length,
        color: TRACK_COLOR,
        age: 0,
      });
  }

  /** La mancha quemada donde ha caido una unidad (`at`, el suelo), girada al azar. */
  scorch(at: THREE.Vector3): void {
    this.add({ at: at.clone(), heading: Math.random() * Math.PI, width: SCORCH_SIZE, length: SCORCH_SIZE, color: SCORCH_COLOR, age: 0 });
  }

  private add(mark: Mark): void {
    this.marks[this.next] = mark;
    this.mesh.setColorAt(this.next, mark.color);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.next = (this.next + 1) % MAX_MARKS;
  }

  update(seconds: number): void {
    this.marks.forEach((mark, index) => {
      if (!mark) return;
      mark.age += seconds;
      if (mark.age >= MARK_SECONDS) this.marks[index] = null;
      this.mesh.setMatrixAt(index, placeOf(mark));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Donde va una marca y su tamaño (al final de su vida, encogiendose; borrada, de tamaño 0). */
function placeOf(mark: Mark): THREE.Matrix4 {
  const left = MARK_SECONDS - mark.age;
  const scale = left <= 0 ? 0 : Math.min(1, left / FADE_SECONDS);
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), mark.heading);
  const at = mark.at.clone().add(new THREE.Vector3(0, LIFT, 0));
  return new THREE.Matrix4().compose(at, turn, new THREE.Vector3(mark.width * scale, 1, mark.length * scale));
}
