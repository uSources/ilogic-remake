/**
 * La escena de combate (ports/battle.ts) en el motor: una escena 3D aparte que se pinta encima del
 * tablero partida en dos. A la izquierda el atacante y a la derecha quien recibe, cada uno con sus
 * figuras (una por cada 10 de vida) sobre un trozo de su terreno, mirandose de perfil. Se abre desde
 * el centro, se dispara por turnos (las figuras de quien dispara dan su golpe; en la otra mitad llegan
 * los proyectiles, saltan chispas y caen las figuras que pierden vida) y se cierra. Se salta con `skip`.
 */
import * as THREE from 'three';
import type {
  BattleBlow,
  BattleFighter,
  BattleHalf,
  BattleHud,
  BattleHudState,
  BattleScript,
  BattleSounds,
  BattleStage,
} from '../../ports/battle';
import type { World } from '../core/world';
import { explosion } from '../fx/explosion';
import { projectile, sparks, type FxHost } from '../fx/fx';
import type { GlbLibrary } from '../pieces/glbModels';
import { ROTOR_SPEED, unitFigure, type UnitFigure } from '../pieces/unitPiece';
import { terrainParts, tileNoise } from '../terrain/placed';
import { tileTop, variantFiles, type TerrainPiece } from '../terrain/pieces';
import { battleField, figureSlots, type FieldTile } from './battleField';

/** Lo que necesita la escena: el mundo (su pintado y su reloj), los modelos, la interfaz, el sonido y el terreno de cada uno. */
export interface BattleViewHost {
  readonly world: World;
  readonly library: GlbLibrary;
  readonly hud: BattleHud;
  readonly sounds: BattleSounds;
  /** El terreno de la casilla de esa unidad (el de su pieza en el tablero, si no se dice la casilla). */
  terrainOf(fighter: BattleFighter): TerrainPiece;
}

/** Cada trozo de terreno, a un lado del centro de la escena (lejos: cada camara solo ve el suyo). */
const FIELD_OFFSET = 15;
/** Entre las dos mitades, una raya oscura de estos pixeles. */
const GAP_PX = 6;
const GAP_COLOR = 0x0e1118;
/** El cielo: azul arriba y claro en el horizonte (un degradado de dos colores; la niebla, del de abajo). */
const SKY_TOP = '#6fa8dc';
const SKY_HORIZON = '#d8e8f4';
/** La camara de cada mitad: de frente a las figuras, que se miran de perfil. */
const CAMERA_FOV = 34;
const CAMERA_AT = new THREE.Vector3(0, 2.3, 9.5);
const CAMERA_LOOK = new THREE.Vector3(0, 0.75, 0);
/** Lo que dura cada momento, en segundos. */
const TIMES = { open: 0.35, settle: 0.35, volley: 0.07, flight: 0.3, drain: 0.6, between: 0.45, hold: 0.55, close: 0.3 };
/** Las figuras de cada lado se acercan un poco al centro (hacia la otra mitad). */
const FRONT_SHIFT = 0.25;
/** De donde llegan los proyectiles en la mitad de quien recibe: de fuera del cuadro, del lado de quien dispara. */
const INCOMING_FROM = 5.5;
const FIGURE_HIT_HEIGHT = 0.45;

interface Figure {
  readonly model: UnitFigure;
  alive: boolean;
}

interface Side {
  readonly fighter: BattleFighter;
  readonly field: THREE.Group;
  readonly camera: THREE.PerspectiveCamera;
  readonly figures: Figure[];
  /** Hacia donde mira (1: a la derecha; -1: a la izquierda). */
  readonly facing: 1 | -1;
  life: number;
  /** Lo que tiembla la camara (los criticos): baja solo. */
  shake: number;
}

/** El centro del trozo de terreno de cada mitad. */
const centerOf = (half: BattleHalf): THREE.Vector3 => new THREE.Vector3(half === 'left' ? -FIELD_OFFSET : FIELD_OFFSET, 0, 0);
/** Un degradado vertical del cielo, de lo alto al horizonte, como fondo de la escena. */
function skyGradient(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 128;
  const draw = canvas.getContext('2d')!;
  const gradient = draw.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, SKY_TOP);
  gradient.addColorStop(0.75, SKY_HORIZON);
  draw.fillStyle = gradient;
  draw.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Un rectangulo de la pantalla en pixeles (y desde abajo, como en WebGL). */
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Cada mitad: donde se dibuja entera (`view`) y lo que se ve de ella mientras se abre (`shown`). */
interface HalfLayout {
  view: Rect;
  shown: Rect;
}

/**
 * Como se parte la pantalla (de `width` x `height`) con la escena abierta en `opening` (0 a 1): de lado a
 * lado si es apaisada (el atacante a la izquierda), de arriba abajo si es de pie (el atacante arriba).
 * `gap`: lo que se limpia en oscuro (las dos mitades y la raya de en medio, lo abierto ya).
 */
function splitScreen(width: number, height: number, opening: number): { left: HalfLayout; right: HalfLayout; gap: Rect } {
  if (width >= height) {
    const half = (width - GAP_PX) / 2;
    const shown = half * opening;
    return {
      left: { view: { x: 0, y: 0, w: half, h: height }, shown: { x: half - shown, y: 0, w: shown, h: height } },
      right: { view: { x: half + GAP_PX, y: 0, w: half, h: height }, shown: { x: half + GAP_PX, y: 0, w: shown, h: height } },
      gap: { x: half - shown, y: 0, w: shown * 2 + GAP_PX, h: height },
    };
  }
  const half = (height - GAP_PX) / 2;
  const shown = half * opening;
  return {
    left: { view: { x: 0, y: half + GAP_PX, w: width, h: half }, shown: { x: 0, y: half + GAP_PX, w: width, h: shown } },
    right: { view: { x: 0, y: 0, w: width, h: half }, shown: { x: 0, y: half - shown, w: width, h: shown } },
    gap: { x: 0, y: half - shown, w: width, h: shown * 2 + GAP_PX },
  };
}

const other = (half: BattleHalf): BattleHalf => (half === 'left' ? 'right' : 'left');
const wait = (world: World, seconds: number): Promise<void> => world.animate(seconds, () => undefined);

export class BattleView implements BattleStage {
  private readonly scene = new THREE.Scene();
  private readonly sides = new Map<BattleHalf, Side>();
  /** Lo abierta que esta la escena (0: cerrada; 1: las dos mitades enteras). */
  private opening = 0;
  private hit: BattleHudState['hit'] = null;
  private hits = 0;
  private finish: (() => void) | null = null;
  private stopTicking: (() => void) | null = null;

  constructor(private readonly host: BattleViewHost) {
    this.scene.background = skyGradient();
    this.scene.fog = new THREE.Fog(SKY_HORIZON, 12, 26);
    this.addLights();
    host.world.addOverlay((renderer) => this.draw(renderer));
  }

  /** Esta la escena puesta (para que la entrada la salte en vez de tocar el tablero). */
  get isShowing(): boolean {
    return this.finish !== null;
  }

  async play(script: BattleScript): Promise<void> {
    this.build(script);
    const skipped = new Promise<void>((resolve) => (this.finish = resolve));
    await Promise.race([this.perform(script), skipped]);
    this.teardown();
  }

  /** Se acaba ya (un clic, Esc o Enter): el tablero sigue con como ha quedado. */
  skip(): void {
    this.finish?.();
  }

  private addLights(): void {
    const sun = new THREE.DirectionalLight(0xfff2dc, 2.2);
    sun.position.set(-4, 10, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 10, bottom: -10, far: 40 });
    sun.shadow.camera.updateProjectionMatrix();
    this.scene.add(sun, new THREE.HemisphereLight(0xdbeaff, 0x8a7a5a, 1.4));
  }

  // ---- Montar y desmontar ----

  private build(script: BattleScript): void {
    this.sides.set('left', this.sideOf(script.left, 'left'));
    this.sides.set('right', this.sideOf(script.right, 'right'));
    this.hit = null;
    this.opening = 0;
    this.stopTicking = this.host.world.onFrame((seconds) => this.tick(seconds));
    this.showHud();
  }

  private sideOf(fighter: BattleFighter, half: BattleHalf): Side {
    const center = centerOf(half);
    const field = new THREE.Group();
    field.position.copy(center);
    const terrain = this.host.terrainOf(fighter);
    const top = tileTop(terrain.tile);
    for (const tile of battleField()) this.addTile(field, terrain, tile);
    const facing = half === 'left' ? 1 : -1;
    const figures = figureSlots(fighter.figures).map((slot) => this.addFigure(field, fighter, slot, top, facing));
    this.scene.add(field);
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60);
    return { fighter, field, camera, figures, facing, life: fighter.lifeBefore, shake: 0 };
  }

  /** Una casilla del trozo de terreno y, en las de atras y los lados, su decorado. */
  private addTile(field: THREE.Group, terrain: TerrainPiece, tile: FieldTile): void {
    const variants = variantFiles(terrain.tile);
    const file = variants[Math.floor(tileNoise(tile, 7) * variants.length)]!;
    const place = new THREE.Matrix4().makeTranslation(tile.x, 0, tile.y);
    this.addModel(field, file, place);
    const decor = terrain.decor;
    if (!decor?.length || !tile.decorated) return;
    const which = decor[Math.floor(tileNoise(tile, 4) * decor.length)]!;
    this.addModel(
      field,
      which,
      new THREE.Matrix4().makeTranslation(tile.x, tileTop(terrain.tile), tile.y).scale(new THREE.Vector3(0.82, 0.82, 0.82)),
    );
  }

  private addModel(field: THREE.Group, file: string, place: THREE.Matrix4): void {
    for (const part of terrainParts(this.host.library, file)) {
      const mesh = new THREE.Mesh(part.geometry, part.material);
      mesh.applyMatrix4(place.clone().multiply(part.matrix));
      mesh.castShadow = mesh.receiveShadow = true;
      field.add(mesh);
    }
  }

  private addFigure(field: THREE.Group, fighter: BattleFighter, slot: THREE.Vector2Like, top: number, facing: 1 | -1): Figure {
    const model = unitFigure(fighter.unitType, fighter.side, this.host.library);
    model.object.position.set(slot.x + FRONT_SHIFT * facing, top, slot.y);
    model.object.rotation.y = (facing * Math.PI) / 2;
    model.object.traverse((part) => (part.castShadow = true));
    field.add(model.object);
    return { model, alive: true };
  }

  private teardown(): void {
    this.stopTicking?.();
    this.stopTicking = null;
    for (const side of this.sides.values()) this.scene.remove(side.field);
    this.sides.clear();
    this.finish = null;
    this.opening = 0;
    this.host.hud.show(null);
  }

  // ---- La escena ----

  private async perform(script: BattleScript): Promise<void> {
    const { world } = this.host;
    await world.animate(TIMES.open, (progress) => (this.opening = progress));
    await wait(world, TIMES.settle);
    for (const blow of script.blows) {
      await this.strike(blow);
      await wait(world, TIMES.between);
    }
    await wait(world, TIMES.hold);
    await world.animate(TIMES.close, (progress) => (this.opening = 1 - progress));
  }

  /** Un golpe: disparan las figuras de un lado, llegan los proyectiles al otro, baja su vida y caen las que la pierden. */
  private async strike(blow: BattleBlow): Promise<void> {
    const shooter = this.sides.get(blow.from)!;
    const target = this.sides.get(other(blow.from))!;
    await this.fire(shooter);
    await this.incoming(target, shooter.facing);
    this.host.sounds.hit(target.fighter.unitType, blow.damage);
    if (blow.critical) target.shake = 1;
    this.hit = { half: other(blow.from), damage: blow.damage, critical: blow.critical, id: ++this.hits };
    const lost = target.figures.filter((figure) => figure.alive).slice(blow.figuresAfter);
    await Promise.all([this.drain(target, blow), this.impacts(target, blow.critical), ...lost.map((figure) => this.fall(target, figure))]);
  }

  /** Las figuras vivas de un lado disparan una detras de otra, con su fogonazo. */
  private async fire(side: Side): Promise<void> {
    this.host.sounds.shot(side.fighter.unitType);
    const shots = side.figures
      .filter((figure) => figure.alive)
      .map(async (figure, index) => {
        await wait(this.host.world, index * TIMES.volley);
        figure.model.glb?.play('fire');
        const muzzle = figure.model.object.position.clone().add(new THREE.Vector3(0.45 * side.facing, 0.4, 0));
        await sparks(this.fxHost(side), muzzle, 0.35);
      });
    await Promise.all(shots);
  }

  /** Los proyectiles que llegan a las figuras vivas de un lado, desde el de quien dispara (fuera del cuadro). */
  private async incoming(side: Side, shooterFacing: 1 | -1): Promise<void> {
    const flights = side.figures
      .filter((figure) => figure.alive)
      .map((figure) => {
        const to = figure.model.object.position.clone().setY(figure.model.object.position.y + FIGURE_HIT_HEIGHT);
        const from = to
          .clone()
          .setX(-shooterFacing * INCOMING_FROM)
          .setY(to.y + 0.4);
        return projectile(this.fxHost(side), from, to, false);
      });
    await Promise.all(flights);
  }

  private async impacts(side: Side, critical: boolean): Promise<void> {
    const hits = side.figures
      .filter((figure) => figure.alive)
      .map((figure) => {
        const at = figure.model.object.position.clone().setY(figure.model.object.position.y + FIGURE_HIT_HEIGHT);
        return sparks(this.fxHost(side), at, critical ? 1.3 : 0.8);
      });
    await Promise.all(hits);
  }

  /** La vida de un lado cuenta hacia abajo hasta como queda. */
  private drain(side: Side, blow: BattleBlow): Promise<void> {
    return this.host.world.animate(TIMES.drain, (progress) => {
      side.life = Math.round(blow.lifeBefore - (blow.lifeBefore - blow.lifeAfter) * progress);
      this.showHud();
    });
  }

  /** Una figura cae: se tumba hacia atras y se hunde, con una explosion pequeña. */
  private async fall(side: Side, figure: Figure): Promise<void> {
    figure.alive = false;
    const { object } = figure.model;
    const ground = object.position.clone();
    this.host.sounds.fall(side.fighter.unitType);
    void explosion(this.fxHost(side), ground.clone().setY(ground.y + 0.4), ground, 0.5);
    const startY = object.position.y;
    await this.host.world.animate(0.7, (progress) => {
      object.rotation.z = -side.facing * progress * (Math.PI / 2) * 0.9;
      object.position.y = startY - progress * progress * 0.6;
    });
    object.visible = false;
  }

  private fxHost(side: Side): FxHost {
    return { layer: side.field, animate: (seconds, step) => this.host.world.animate(seconds, step) };
  }

  private showHud(): void {
    const left = this.sides.get('left');
    const right = this.sides.get('right');
    if (!left || !right) return;
    const fighterOf = (side: Side) => ({ name: side.fighter.name, side: side.fighter.side, life: side.life });
    this.host.hud.show({ left: fighterOf(left), right: fighterOf(right), hit: this.hit });
  }

  // ---- Cada fotograma ----

  private tick(seconds: number): void {
    for (const side of this.sides.values()) {
      for (const { model } of side.figures) {
        model.glb?.update(seconds);
        if (model.rotor) model.rotor.rotation.y += seconds * ROTOR_SPEED;
      }
      side.shake = Math.max(0, side.shake - seconds * 2.5);
    }
  }

  /**
   * Las dos mitades, cada una con su camara, abriendose desde el centro; entre ellas, una raya oscura.
   * En una pantalla apaisada, una al lado de la otra; de pie (el movil), una encima de la otra.
   */
  private draw(renderer: THREE.WebGLRenderer): void {
    if (!this.isShowing || this.opening <= 0) return;
    const size = renderer.getSize(new THREE.Vector2());
    const layout = splitScreen(size.x, size.y, this.opening);
    renderer.setScissorTest(true);
    renderer.setClearColor(GAP_COLOR, 1);
    renderer.setScissor(layout.gap.x, layout.gap.y, layout.gap.w, layout.gap.h);
    renderer.clear();
    for (const half of ['left', 'right'] as const) this.drawHalf(renderer, half, layout[half]);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
  }

  private drawHalf(renderer: THREE.WebGLRenderer, half: BattleHalf, { view, shown }: HalfLayout): void {
    const side = this.sides.get(half);
    if (!side || shown.w <= 0 || shown.h <= 0) return;
    this.placeCamera(side, view.w / Math.max(view.h, 1));
    renderer.setViewport(view.x, view.y, view.w, view.h);
    renderer.setScissor(shown.x, shown.y, shown.w, shown.h);
    renderer.render(this.scene, side.camera);
  }

  /** La camara de una mitad, de frente a su trozo de terreno (y temblando si acaba de recibir un critico). */
  private placeCamera(side: Side, aspect: number): void {
    const jolt = side.shake * 0.12;
    side.camera.aspect = aspect;
    side.camera.position
      .copy(side.field.position)
      .add(CAMERA_AT)
      .add(new THREE.Vector3(Math.sin(side.shake * 40) * jolt, 0, 0));
    side.camera.lookAt(side.field.position.clone().add(CAMERA_LOOK));
    side.camera.updateProjectionMatrix();
  }
}
