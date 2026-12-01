/**
 * Una mitad de la escena de combate en el motor: su escenario (battleStage.ts), su escuadra (una figura
 * por cada 10 de vida, cada una en su sitio: systems/battle/battleShots.ts, y a la altura desde la que
 * se filma), el humo de esa mitad y su camara. Se monta al poner la escena y se suelta al quitarla.
 */
import * as THREE from 'three';
import type { BattleFighter, BattleHalf } from '../../ports/battle';
import type { FigureShape } from '../../systems/battle/battleFire';
import { facingOf, fullSquadGround, halfViewOf, squadSlots, type HalfView, type SquadSlot } from '../../systems/battle/battleShots';
import { HalfCamera } from '../../systems/battle/halfCamera';
import { ThreeCameraView } from '../camera/cameraView';
import type { Mood } from '../core/world';
import type { FxHost } from '../fx/fx';
import { ParticleSystem } from '../fx/particles';
import type { GlbLibrary } from '../pieces/glbModels';
import { unitFigure, type UnitFigure } from '../pieces/unitPiece';
import { BattleStage, type BattleSetting } from './battleStage';
import type { SquadFigure } from './bullets';
import { measureFigure } from './figureShape';
import type { SceneTime } from './sceneTimer';

/** Una figura de la escuadra: su modelo, su sitio y si sigue en pie. */
export interface Figure extends SquadFigure {
  alive: boolean;
}

export interface Side {
  readonly fighter: BattleFighter;
  readonly stage: BattleStage;
  /** El grupo de sus figuras: el espacio de la escuadra (sus balas y su humo van en el). */
  readonly squad: THREE.Group;
  readonly figures: readonly Figure[];
  readonly facing: 1 | -1;
  /** Lo que mide una figura de alto (para encuadrarla, su retroceso y su caida). */
  readonly height: number;
  /** Como es una figura por el suelo, mirando al enemigo: lo que ocupa y donde tiene las bocas del arma (por donde van sus balas). */
  readonly shape: FigureShape;
  /** Donde queda el suelo bajo sus figuras (en el espacio de la escuadra): el suyo o, si vuelan, muy por debajo. */
  readonly floor: number;
  /** El humo de su mitad (de las bocas, las estelas, los estallidos), en el espacio de la escuadra. */
  readonly particles: ParticleSystem;
  readonly camera: THREE.PerspectiveCamera;
  readonly view: ThreeCameraView;
  /** Donde va su camara (como logica). */
  readonly framing: HalfCamera;
  /** Lo alta que se ve su mitad (pixeles de la pagina), para el tamaño del humo. */
  viewportHeight: number;
  /** La vida que enseña ahora (baja al recibir). */
  life: number;
}

/** Lo que hace falta para montar una mitad: los modelos, donde pelea y la luz del dia. */
export interface SideSetup {
  readonly library: GlbLibrary;
  readonly setting: BattleSetting;
  readonly mood: Mood;
}

/** La camara de cada mitad: su apertura (grados) y lo cerca y lo lejos que ve. */
const CAMERA = { fov: 20, near: 0.1, far: 400 };
/** Lo que mide de alto, como poco, una figura para encuadrarla (una sin modelo no mide nada). */
const MIN_FIGURE_HEIGHT = 0.5;

/** La mitad de `fighter` en ese lado de la pantalla, montada en su escenario. */
export function buildSide(fighter: BattleFighter, half: BattleHalf, setup: SideSetup): Side {
  const facing = facingOf(half);
  const models = Array.from({ length: fighter.figures }, () => unitFigure(fighter.unitType, fighter.side, setup.library));
  const { size, height, shape } = measureFigure(models[0], facing);
  const stage = new BattleStage(setup.library, setup.setting, setup.mood, fullSquadGround(shape, size, facing));
  const filming = halfViewOf(fighter.flies);
  const squad = squadOf(stage, BattleStage.groundOf(setup.setting) + filming.altitude, models, shape, facing);
  const figureHeight = Math.max(height, MIN_FIGURE_HEIGHT);
  const camera = halfCameraOf(half, figureHeight, filming);
  return {
    fighter,
    stage,
    ...squad,
    ...camera,
    facing,
    shape,
    height: figureHeight,
    floor: -filming.altitude,
    viewportHeight: 0,
    life: fighter.lifeBefore,
  };
}

/** Suelta lo que la mitad tiene en la tarjeta grafica. */
export function disposeSide(side: Side): void {
  side.stage.dispose();
  side.particles.dispose();
}

/** Las figuras que siguen en pie. */
export const aliveFigures = (side: Side): Figure[] => side.figures.filter((figure) => figure.alive);

/** Lo que necesita un efecto (fx/) en esa mitad: su escuadra y el tiempo de la escena. */
export const fxOf = (time: SceneTime, side: Side): FxHost => ({
  layer: side.squad,
  animate: (seconds, step) => time.animate(seconds, step),
});

/** Lo que gira una figura (en y; 0 es mirar hacia +z) para mirar al enemigo. */
const yawFacing = (facing: 1 | -1): number => (facing * Math.PI) / 2;

/** La escuadra en su escenario, a esa altura: su grupo, su humo y cada figura en su sitio. */
function squadOf(stage: BattleStage, altitude: number, models: readonly UnitFigure[], shape: FigureShape, facing: 1 | -1) {
  const squad = new THREE.Group();
  squad.position.y = altitude;
  const particles = new ParticleSystem();
  squad.add(particles.object);
  stage.scene.add(squad);
  const slots = squadSlots(models.length, shape, facing);
  const figures = slots.flatMap((slot, index) => {
    const model = models[index];
    return model ? [placeFigure(squad, model, slot, facing)] : [];
  });
  return { squad, particles, figures };
}

/** Pone una figura en su sitio de la escuadra, mirando al enemigo y con sombra. */
function placeFigure(squad: THREE.Group, model: UnitFigure, slot: SquadSlot, facing: 1 | -1): Figure {
  const home = new THREE.Vector3(slot.x, 0, slot.z);
  model.object.position.copy(home);
  model.object.rotation.order = 'YXZ';
  model.object.rotation.y = yawFacing(facing);
  model.object.traverse((part) => (part.castShadow = true));
  squad.add(model.object);
  return { model, home, alive: true };
}

/** La camara de una mitad (la de three.js y su logica), para figuras de `height` de alto filmadas asi. */
function halfCameraOf(half: BattleHalf, height: number, filming: HalfView) {
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far);
  return { camera, view: new ThreeCameraView(camera), framing: new HalfCamera(half, height, filming) };
}
