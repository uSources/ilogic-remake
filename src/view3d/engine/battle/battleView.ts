/**
 * La escena de combate (ports/battle.ts) en el motor, sobre el mapa de verdad: la pantalla se parte en
 * dos y cada mitad es una camara pegada a una de las dos unidades, con todo lo que vive en el tablero
 * alrededor (las casillas vecinas, los edificios, el cielo, el clima, los animalitos). Mientras dura,
 * cada unidad es una escuadra en su casilla (una figura por cada 10 de vida) en vez de su pieza; se
 * disparan de verdad de una casilla a la otra, y caen las figuras que pierden vida. Las camaras se
 * acercan despacio, siguen el disparo, se acercan de golpe al recibir y tiemblan con los criticos.
 * Donde se ponen las figuras y las camaras lo dice systems/battle/battleShots.ts; se salta con `skip`.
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
import type { Point3 } from '../../ports/camera';
import { cameraSide, HALF_CAMERA, halfPose, inFrontOf, squadSlots, type HalfFraming } from '../../systems/battle/battleShots';
import { ThreeCameraView } from '../camera/cameraView';
import type { World } from '../core/world';
import { explosion } from '../fx/explosion';
import { projectile, sparks, type FxHost } from '../fx/fx';
import type { GlbLibrary } from '../pieces/glbModels';
import { ROTOR_SPEED, unitFigure, type UnitFigure } from '../pieces/unitPiece';

/** Lo que necesita la escena del tablero en el que se filma. */
export interface BattleBoard {
  /** El suelo de la casilla de esa unidad (la de su pieza, si no se dice la casilla). */
  spotOf(fighter: BattleFighter): Point3;
  /** Ese punto del suelo (x, z) esta dentro del mapa (fuera, la camara veria el corte del terreno). */
  isOnMap(x: number, z: number): boolean;
  /** La pieza de esa unidad esta encima de un edificio. */
  standsOnBuilding(uid: number): boolean;
  /** Lo que puede tapar a la camara (el terreno, los edificios, las piezas). */
  readonly occluders: readonly THREE.Object3D[];
  /** Esconde lo que no se filma (las marcas, las chapas y las piezas de esas unidades); devuelve como volver a enseñarlo. */
  hideForFilming(uids: readonly number[]): () => void;
  /** Lo que vive en el tablero (el clima, los animalitos) se pone alrededor de ese punto (null: de la camara de siempre). */
  focus(spot: Point3 | null): void;
}

/** Lo que necesita la escena: el mundo (su pintado y su reloj), el tablero, los modelos, la interfaz y el sonido. */
export interface BattleViewHost {
  readonly world: World;
  readonly board: BattleBoard;
  readonly library: GlbLibrary;
  readonly hud: BattleHud;
  readonly sounds: BattleSounds;
}

/** Entre las dos mitades, una raya oscura de estos pixeles. */
const GAP_PX = 6;
const GAP_COLOR = 0x0e1118;
const CAMERA_FOV = 42;
/** Lo que dura cada momento, en segundos. */
const TIMES = { open: 0.35, settle: 0.3, volley: 0.07, between: 0.4, hold: 0.55, close: 0.3, critStop: 0.22, scene: 4 };
/** El tamaño de cada figura de la escuadra (la pieza del tablero mide 1). */
const FIGURE_SCALE = 0.38;
/** A que altura salen los disparos y llegan los golpes (ya a su tamaño), y lo que se adelanta el cañon. */
const MUZZLE = { up: 0.14, ahead: 0.16 };
const HIT_HEIGHT = 0.13;
/** Mas lejos que esto (casillas), el disparo va en arco. */
const ARCHED_FROM = 1.5;
/** Lo que se acerca la camara al disparar y al recibir, y lo que tiembla con un critico. */
const LEAN_SECONDS = 0.35;
const PUNCH = { hit: 0.6, critical: 1, fade: 2.2 };
const SHAKE = { size: 0.05, speed: 45, fade: 2.5 };

interface Figure {
  readonly model: UnitFigure;
  alive: boolean;
}

interface Side {
  readonly fighter: BattleFighter;
  /** El suelo de su casilla. */
  readonly spot: Point3;
  /** Esta encima de un edificio: la escuadra se pone delante de el. */
  readonly onBuilding: boolean;
  readonly camera: THREE.PerspectiveCamera;
  readonly view: ThreeCameraView;
  readonly figures: Figure[];
  pitch: number;
  lean: number;
  punch: number;
  shake: number;
  life: number;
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

export class BattleView implements BattleStage {
  /** Las escuadras y sus disparos: en el mundo, pero solo se ven en las dos mitades. */
  private readonly squads = new THREE.Group();
  private readonly sides = new Map<BattleHalf, Side>();
  /** Lo abierta que esta la escena (0: cerrada; 1: las dos mitades enteras). */
  private opening = 0;
  /** Lo que lleva la escena (segundos): las camaras se acercan con el. */
  private elapsed = 0;
  private hit: BattleHudState['hit'] = null;
  private hits = 0;
  private finish: (() => void) | null = null;
  private stopTicking: (() => void) | null = null;
  private readonly raycaster = new THREE.Raycaster();
  /** Las camaras miran desde el otro lado de la linea: el atacante sale en la mitad de la derecha (o de abajo). */
  private otherSide = false;

  constructor(private readonly host: BattleViewHost) {
    this.squads.visible = false;
    host.world.scene.add(this.squads);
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

  // ---- Montar y desmontar ----

  private build(script: BattleScript): void {
    const { board } = this.host;
    this.sides.set('left', this.sideOf(script.left));
    this.sides.set('right', this.sideOf(script.right));
    this.otherSide = this.pickOtherSide();
    for (const side of this.sides.values()) {
      side.pitch = this.clearPitch(side);
      this.addSquad(side);
    }
    const [left, right] = [this.squadSpot('left', this.otherSide), this.squadSpot('right', this.otherSide)];
    board.focus({ x: (left.x + right.x) / 2, y: left.y, z: (left.z + right.z) / 2 });
    this.hit = null;
    this.opening = 0;
    this.elapsed = 0;
    this.stopTicking = this.host.world.onFrame((seconds) => this.tick(seconds));
    this.showHud();
  }

  private sideOf(fighter: BattleFighter): Side {
    const { board } = this.host;
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.05, 400);
    return {
      fighter,
      spot: board.spotOf(fighter),
      onBuilding: board.standsOnBuilding(fighter.uid),
      camera,
      view: new ThreeCameraView(camera),
      figures: [],
      pitch: HALF_CAMERA.pitches[0],
      lean: 0,
      punch: 0,
      shake: 0,
      life: fighter.lifeBefore,
    };
  }

  /** La escuadra de un lado, en su casilla, mirando al otro. */
  private addSquad(side: Side): void {
    const half = this.halfOf(side);
    const own = this.squadSpot(half, this.otherSide);
    const enemy = this.squadSpot(other(half), this.otherSide);
    const line = { attacker: this.sides.get('left')!.spot, target: this.sides.get('right')!.spot };
    for (const slot of squadSlots(side.fighter.figures, own, enemy, cameraSide(line, this.otherSide)))
      side.figures.push(this.addFigure(side.fighter, { x: slot.x, y: own.y, z: slot.z }, slot.heading));
  }

  private halfOf(side: Side): BattleHalf {
    return this.sides.get('left') === side ? 'left' : 'right';
  }

  /** Donde se pone la escuadra de ese lado: en su casilla o, encima de un edificio, delante de el (del lado de la camara). */
  private squadSpot(half: BattleHalf, otherSide: boolean): Point3 {
    const side = this.sides.get(half)!;
    if (!side.onBuilding) return side.spot;
    const line = { attacker: this.sides.get('left')!.spot, target: this.sides.get('right')!.spot };
    return inFrontOf(side.spot, line, otherSide);
  }

  private addFigure(fighter: BattleFighter, at: Point3, heading: number): Figure {
    const model = unitFigure(fighter.unitType, fighter.side, this.host.library);
    model.object.scale.setScalar(FIGURE_SCALE);
    model.object.position.set(at.x, at.y, at.z);
    model.object.rotation.order = 'YXZ';
    model.object.rotation.y = heading;
    model.object.traverse((part) => (part.castShadow = true));
    this.squads.add(model.object);
    return { model, alive: true };
  }

  /** Se mira desde el otro lado si desde el de siempre alguna de las dos camaras queda fuera del mapa o tapada. */
  private pickOtherSide(): boolean {
    const fitsFrom = (otherSide: boolean) =>
      [...this.sides.values()].every((side) => HALF_CAMERA.pitches.some((pitch) => this.fits(side, pitch, otherSide)));
    return !fitsFrom(false) && fitsFrom(true);
  }

  /** La inclinacion mas baja desde la que se ve bien la escuadra; si desde ninguna, la mas alta. */
  private clearPitch(side: Side): number {
    const pitches = HALF_CAMERA.pitches;
    return pitches.find((pitch) => this.fits(side, pitch, this.otherSide)) ?? pitches[pitches.length - 1]!;
  }

  /** Desde ahi (lo mas lejos que se pone) la camara esta sobre el mapa y nada se mete entre ella y su escuadra. */
  private fits(side: Side, pitch: number, otherSide: boolean): boolean {
    side.view.place(this.poseOf(side, { closeness: 0, lean: 0, punch: 0, pitch, otherSide }));
    const { position } = side.camera;
    return this.host.board.isOnMap(position.x, position.z) && !this.isHidden(side);
  }

  private isHidden(side: Side): boolean {
    const target = side.view.target;
    const toCamera = side.camera.position.clone().sub(target);
    this.raycaster.set(target, toCamera.clone().normalize());
    this.raycaster.far = toCamera.length();
    this.raycaster.camera = side.camera;
    // Lo de la propia casilla (su pieza, el suelo de debajo) no tapa.
    return this.raycaster.intersectObjects([...this.host.board.occluders], true).some((hit) => hit.distance > 0.5);
  }

  private teardown(): void {
    this.stopTicking?.();
    this.stopTicking = null;
    this.squads.clear();
    this.sides.clear();
    this.finish = null;
    this.opening = 0;
    this.host.board.focus(null);
    this.host.world.hideMain = false;
    this.host.hud.show(null);
  }

  // ---- La escena ----

  private async perform(script: BattleScript): Promise<void> {
    const { world } = this.host;
    await world.animate(TIMES.open, (progress) => (this.opening = progress));
    world.hideMain = true;
    await this.wait(TIMES.settle);
    for (const blow of script.blows) {
      await this.strike(blow);
      await this.wait(TIMES.between);
    }
    await this.wait(TIMES.hold);
    world.hideMain = false;
    await world.animate(TIMES.close, (progress) => (this.opening = 1 - progress));
  }

  private wait(seconds: number): Promise<void> {
    return this.host.world.animate(seconds, () => undefined);
  }

  /** Un golpe: disparan las figuras de un lado (su camara sigue el disparo), llegan al otro, baja su vida y caen las que la pierden. */
  private async strike(blow: BattleBlow): Promise<void> {
    const shooter = this.sides.get(blow.from)!;
    const target = this.sides.get(other(blow.from))!;
    void this.leanTo(shooter, 1);
    await this.fire(shooter, target);
    this.host.sounds.hit(target.fighter.unitType, blow.damage);
    target.punch = blow.critical ? PUNCH.critical : PUNCH.hit;
    if (blow.critical) target.shake = 1;
    this.hit = { half: other(blow.from), damage: blow.damage, critical: blow.critical, id: ++this.hits };
    this.showHud();
    void this.impacts(target, blow.critical);
    if (blow.critical) await this.wait(TIMES.critStop);
    const lost = this.alive(target).slice(blow.figuresAfter);
    void this.leanTo(shooter, 0);
    await Promise.all([this.drain(target, blow), ...lost.map((figure) => this.fall(target, figure))]);
  }

  private alive(side: Side): Figure[] {
    return side.figures.filter((figure) => figure.alive);
  }

  /** La camara de una mitad mira poco a poco mas hacia el enemigo (1) o vuelve a su escuadra (0). */
  private leanTo(side: Side, lean: number): Promise<void> {
    const from = side.lean;
    return this.host.world.animate(
      LEAN_SECONDS,
      (progress) => (side.lean = from + (lean - from) * progress * progress * (3 - 2 * progress)),
    );
  }

  /** Las figuras vivas de un lado disparan una detras de otra, con su fogonazo, a las del otro. */
  private async fire(shooter: Side, target: Side): Promise<void> {
    this.host.sounds.shot(shooter.fighter.unitType);
    const targets = this.alive(target);
    const shots = this.alive(shooter).map(async (figure, index) => {
      await this.wait(index * TIMES.volley);
      figure.model.glb?.play('fire');
      const muzzle = this.muzzleOf(figure);
      void sparks(this.fx, muzzle, 0.2);
      const aim = targets[index % Math.max(targets.length, 1)];
      if (!aim) return;
      const to = aim.model.object.position.clone().setY(aim.model.object.position.y + HIT_HEIGHT);
      await projectile(this.fx, muzzle, to, muzzle.distanceTo(to) > ARCHED_FROM);
    });
    await Promise.all(shots);
  }

  private muzzleOf(figure: Figure): THREE.Vector3 {
    const { object } = figure.model;
    const ahead = new THREE.Vector3(Math.sin(object.rotation.y), 0, Math.cos(object.rotation.y)).multiplyScalar(MUZZLE.ahead);
    return object.position
      .clone()
      .add(ahead)
      .setY(object.position.y + MUZZLE.up);
  }

  private async impacts(side: Side, critical: boolean): Promise<void> {
    const hits = this.alive(side).map((figure) => {
      const at = figure.model.object.position.clone().setY(figure.model.object.position.y + HIT_HEIGHT);
      return sparks(this.fx, at, critical ? 0.6 : 0.35);
    });
    await Promise.all(hits);
  }

  /** La vida de un lado cuenta hacia abajo hasta como queda. */
  private drain(side: Side, blow: BattleBlow): Promise<void> {
    return this.host.world.animate(0.6, (progress) => {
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
    void explosion(this.fx, ground.clone().setY(ground.y + 0.15), ground, 0.22);
    await this.host.world.animate(0.7, (progress) => {
      object.rotation.x = -progress * (Math.PI / 2) * 0.9;
      object.position.y = ground.y - progress * progress * 0.2;
    });
    object.visible = false;
  }

  private get fx(): FxHost {
    return { layer: this.squads, animate: (seconds, step) => this.host.world.animate(seconds, step) };
  }

  private showHud(): void {
    const left = this.sides.get(this.onScreen('left'));
    const right = this.sides.get(this.onScreen('right'));
    if (!left || !right) return;
    const fighterOf = (side: Side) => ({ name: side.fighter.name, side: side.fighter.side, life: side.life });
    const hit = this.hit && { ...this.hit, half: this.onScreen(this.hit.half) };
    this.host.hud.show({ left: fighterOf(left), right: fighterOf(right), hit });
  }

  // ---- Cada fotograma ----

  private tick(seconds: number): void {
    this.elapsed += seconds;
    for (const side of this.sides.values()) {
      for (const { model } of side.figures) {
        model.glb?.update(seconds);
        if (model.rotor) model.rotor.rotation.y += seconds * ROTOR_SPEED;
      }
      side.punch = Math.max(0, side.punch - seconds * PUNCH.fade);
      side.shake = Math.max(0, side.shake - seconds * SHAKE.fade);
    }
  }

  /**
   * Las dos mitades, cada una con su camara sobre el tablero, abriendose desde el centro; entre ellas,
   * una raya oscura. En una pantalla apaisada, una al lado de la otra; de pie (el movil), una encima de la otra.
   */
  private draw(renderer: THREE.WebGLRenderer): void {
    if (!this.isShowing || this.opening <= 0) return;
    const size = renderer.getSize(new THREE.Vector2());
    const layout = splitScreen(size.x, size.y, this.opening);
    const uids = [...this.sides.values()].map((side) => side.fighter.uid);
    const showAgain = this.host.board.hideForFilming(uids);
    this.squads.visible = true;
    renderer.setScissorTest(true);
    renderer.setClearColor(GAP_COLOR, 1);
    renderer.setScissor(layout.gap.x, layout.gap.y, layout.gap.w, layout.gap.h);
    renderer.clear();
    for (const half of ['left', 'right'] as const) this.drawHalf(renderer, half, layout[half]);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    this.squads.visible = false;
    showAgain();
  }

  /** Que lado del guion sale en esa mitad de la pantalla (los dos se cambian si se mira desde el otro lado). */
  private onScreen(half: BattleHalf): BattleHalf {
    return this.otherSide ? other(half) : half;
  }

  private drawHalf(renderer: THREE.WebGLRenderer, half: BattleHalf, { view, shown }: HalfLayout): void {
    const side = this.sides.get(this.onScreen(half));
    if (!side || shown.w <= 0 || shown.h <= 0) return;
    this.placeCamera(side, view.w / Math.max(view.h, 1));
    renderer.setViewport(view.x, view.y, view.w, view.h);
    renderer.setScissor(shown.x, shown.y, shown.w, shown.h);
    renderer.render(this.host.world.scene, side.camera);
  }

  private poseOf(side: Side, framing: HalfFraming) {
    const half = this.halfOf(side);
    const line = { attacker: this.squadSpot('left', framing.otherSide), target: this.squadSpot('right', framing.otherSide) };
    return halfPose(this.squadSpot(half, framing.otherSide), this.squadSpot(other(half), framing.otherSide), line, framing);
  }

  /** La camara de una mitad: se acerca con la escena, mira hacia donde dispara, se acerca de golpe al recibir y tiembla con un critico. */
  private placeCamera(side: Side, aspect: number): void {
    const closeness = Math.min(this.elapsed / TIMES.scene, 1);
    side.view.place(
      this.poseOf(side, {
        closeness: closeness * (2 - closeness),
        lean: side.lean,
        punch: side.punch,
        pitch: side.pitch,
        otherSide: this.otherSide,
      }),
    );
    const jolt = side.shake * SHAKE.size;
    side.camera.position.add(
      new THREE.Vector3(Math.sin(this.elapsed * SHAKE.speed) * jolt, Math.cos(this.elapsed * SHAKE.speed * 1.3) * jolt, 0),
    );
    side.camera.aspect = aspect;
    side.camera.updateProjectionMatrix();
  }
}
