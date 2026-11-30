/**
 * La escena de combate (ports/battle.ts) en el motor: al atacar, la pantalla se parte en dos y en cada
 * mitad sale una unidad en su escenario (battleStage.ts: su terreno, su decorado, su edificio, el cielo
 * y la luz del tablero), hecha escuadra (una figura por cada 10 de vida), mirando hacia la otra mitad.
 * Se abre desde el centro; las figuras de quien ataca disparan (retroceden y el disparo sale del cuadro),
 * en la otra mitad llegan los disparos (las figuras se sacuden, saltan chispas y caen las que pierden
 * vida) y, si responde, al reves. La camara de cada mitad mira en tres cuartos y se mueve sola: se
 * acerca despacio, se adelanta al disparar, se acerca de golpe al recibir y, con un critico, tiembla y
 * todo se para un instante. Donde va cada figura y cada camara, systems/battle/battleShots.ts.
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
  BattleStage as Stage,
} from '../../ports/battle';
import { facingOf, halfPose, squadSlots, squadWidth } from '../../systems/battle/battleShots';
import { ThreeCameraView } from '../camera/cameraView';
import { moodOf, type World } from '../core/world';
import { explosion } from '../fx/explosion';
import { projectile, sparks, type FxHost } from '../fx/fx';
import type { GlbLibrary } from '../pieces/glbModels';
import { ROTOR_SPEED, unitFigure, type UnitFigure } from '../pieces/unitPiece';
import { BattleStage, type BattleSetting } from './battleStage';
import { SplitComposite } from './splitComposite';

/** Lo que necesita la escena: el mundo (su pintado y su reloj), los modelos, la interfaz, el sonido, donde pelea cada uno y el clima. */
export interface BattleViewHost {
  readonly world: World;
  readonly library: GlbLibrary;
  readonly hud: BattleHud;
  readonly sounds: BattleSounds;
  settingOf(fighter: BattleFighter): BattleSetting;
  /** El clima de hoy (id de weather.json; null: despejado): la luz y el cielo de los escenarios. */
  weather(): string | null;
}

/** El filo del corte de cada mitad: azul lo tuyo (y lo aliado), rojo lo enemigo. */
const EDGE_BLUE = 0x3d8bff;
const EDGE_RED = 0xef4b43;
const CAMERA_FOV = 20;
/** Lo que dura cada momento, en segundos (`scene`: lo que tarda la camara en acercarse del todo). */
const TIMES = { open: 0.35, settle: 0.35, volley: 0.08, crossing: 0.12, between: 0.4, hold: 0.6, close: 0.3, critStop: 0.2, scene: 4.5 };
/** Lo que se adelanta la camara al disparar y vuelve, en segundos. */
const LEAN_SECONDS = 0.4;
/** El golpe de camara al recibir (y con un critico) y lo que tarda en irse; el temblor, cuanto y que deprisa. */
const PUNCH = { hit: 0.7, critical: 1, fade: 1.8 };
const SHAKE = { size: 0.12, speed: 42, fade: 2.4 };
/** El retroceso al disparar y la sacudida al recibir (por lo que mide la figura), en segundos. */
const RECOIL = { size: 0.1, out: 0.06, back: 0.22 };
const FLINCH = { size: 0.14, tilt: 0.25, seconds: 0.3 };
/** De donde salen y a donde van los disparos: desde la boca, y hasta fuera del cuadro (o desde fuera). */
const OFF_FRAME = 9;
/** Lo que tarda la vida en bajar hasta como queda, en segundos. */
const DRAIN_SECONDS = 0.6;
/** Una figura que cae (por lo que mide): salta hacia atras, se tumba casi del todo y se hunde, con su explosion. */
const FALL = { seconds: 0.75, back: 0.35, hop: 0.2, sink: 0.5, tilt: 0.9, blastUp: 0.4, blast: 0.55 };
/** Las dos mitades, en el orden en que se pintan. */
const HALVES = ['left', 'right'] as const;
const MUZZLE = { up: 0.42, ahead: 0.5 };
const HIT_HEIGHT = 0.45;

interface Figure {
  readonly model: UnitFigure;
  /** Su sitio (vuelve a el tras el retroceso y la sacudida). */
  readonly home: THREE.Vector3;
  alive: boolean;
}

interface Side {
  readonly fighter: BattleFighter;
  readonly stage: BattleStage;
  readonly squad: THREE.Group;
  readonly camera: THREE.PerspectiveCamera;
  readonly view: ThreeCameraView;
  readonly figures: Figure[];
  readonly facing: 1 | -1;
  /** Lo que mide la escuadra de ancho y una figura de alto (para encuadrarla). */
  readonly width: number;
  readonly height: number;
  lean: number;
  punch: number;
  shake: number;
  life: number;
}

const other = (half: BattleHalf): BattleHalf => (half === 'left' ? 'right' : 'left');
const isFriendly = (side: BattleFighter['side']): boolean => side === 'own' || side === 'ally';
const smooth = (k: number): number => k * k * (3 - 2 * k);

/** Lo que corta lo que quedaba de una escena saltada (o acabada): sus animaciones ya no tocan nada. */
class Skipped extends Error {}
const ignoreSkipped = (error: unknown): void => {
  if (!(error instanceof Skipped)) throw error;
};

/** Lo que mide una figura: de lado a lado por el suelo (lo mas ancho) y de alto. */
function sizeOf(object: THREE.Object3D): { size: number; height: number } {
  const box = new THREE.Box3().setFromObject(object);
  return { size: Math.max(box.max.x - box.min.x, box.max.z - box.min.z), height: box.max.y - box.min.y };
}

export class BattleView implements Stage {
  private readonly sides = new Map<BattleHalf, Side>();
  /** Lo abierta que esta la escena (0: cerrada; 1: las dos mitades enteras). */
  private opening = 0;
  /** Lo que lleva la escena (segundos): las camaras se acercan con el. */
  private elapsed = 0;
  /** Segundos que le quedan a la parada de un critico (las figuras no se mueven). */
  private stopped = 0;
  private hit: BattleHudState['hit'] = null;
  private hits = 0;
  private finish: (() => void) | null = null;
  private stopTicking: (() => void) | null = null;
  private readonly split = new SplitComposite();
  /** La escena que se ve ahora: cuenta una mas al acabar cada una, y lo que quede de las de antes se corta. */
  private scene = 0;
  /** El color del filo de cada mitad, segun de quien sea. */
  private edges: Record<BattleHalf, number> = { left: EDGE_BLUE, right: EDGE_RED };

  constructor(private readonly host: BattleViewHost) {
    host.world.addOverlay((renderer) => this.draw(renderer));
  }

  /** Esta la escena puesta (para que la entrada la salte en vez de tocar el tablero). */
  get isShowing(): boolean {
    return this.finish !== null;
  }

  async play(script: BattleScript): Promise<void> {
    this.build(script);
    const skipped = new Promise<void>((resolve) => (this.finish = resolve));
    try {
      await Promise.race([this.perform(script).catch(ignoreSkipped), skipped]);
    } finally {
      this.scene++;
      this.teardown();
    }
  }

  /** Se acaba ya (un clic, Esc o Enter): el tablero sigue con como ha quedado. */
  skip(): void {
    this.finish?.();
  }

  // ---- Montar y desmontar ----

  private build(script: BattleScript): void {
    this.sides.set('left', this.sideOf(script.left, 'left'));
    this.sides.set('right', this.sideOf(script.right, 'right'));
    this.hit = null;
    this.opening = 0;
    this.elapsed = 0;
    this.stopped = 0;
    this.edges = { left: this.edgeOf(script.left), right: this.edgeOf(script.right) };
    this.stopTicking = this.host.world.onFrame((seconds) => this.tick(seconds));
    this.showHud();
  }

  private edgeOf(fighter: BattleFighter): number {
    return isFriendly(fighter.side) ? EDGE_BLUE : EDGE_RED;
  }

  private sideOf(fighter: BattleFighter, half: BattleHalf): Side {
    const facing = facingOf(half);
    const setting = this.host.settingOf(fighter);
    const models = Array.from({ length: fighter.figures }, () => unitFigure(fighter.unitType, fighter.side, this.host.library));
    const { size, height } = sizeOf(models[0]?.object ?? new THREE.Object3D());
    const slots = squadSlots(models.length, Math.max(size, 0.5), facing);
    const width = squadWidth(slots, size);
    const depth = slots.length ? Math.max(...slots.map((slot) => -slot.z)) * 2 + size : size;
    const stage = new BattleStage(this.host.library, setting, moodOf(this.host.weather()), { width, depth });
    const squad = new THREE.Group();
    squad.position.y = BattleStage.groundOf(setting);
    stage.scene.add(squad);
    const figures = models.map((model, index) => {
      const home = new THREE.Vector3(slots[index]!.x, 0, slots[index]!.z);
      model.object.position.copy(home);
      model.object.rotation.order = 'YXZ';
      model.object.rotation.y = (facing * Math.PI) / 2;
      model.object.traverse((part) => (part.castShadow = true));
      squad.add(model.object);
      return { model, home, alive: true };
    });
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 400);
    const view = new ThreeCameraView(camera);
    return {
      fighter,
      stage,
      squad,
      camera,
      view,
      figures,
      facing,
      width,
      height: Math.max(height, 0.5),
      lean: 0,
      punch: 0,
      shake: 0,
      life: fighter.lifeBefore,
    };
  }

  private teardown(): void {
    this.stopTicking?.();
    this.stopTicking = null;
    for (const side of this.sides.values()) side.stage.dispose();
    this.sides.clear();
    this.finish = null;
    this.opening = 0;
    this.host.world.hideMain = false;
    this.host.hud.show(null);
  }

  // ---- La escena ----

  private async perform(script: BattleScript): Promise<void> {
    const { world } = this.host;
    await this.animate(TIMES.open, (progress) => (this.opening = smooth(progress)));
    world.hideMain = true;
    await this.wait(TIMES.settle);
    for (const blow of script.blows) {
      await this.strike(blow);
      await this.wait(TIMES.between);
    }
    await this.wait(TIMES.hold);
    world.hideMain = false;
    await this.animate(TIMES.close, (progress) => (this.opening = 1 - smooth(progress)));
  }

  /**
   * Una animacion de esta escena: si se salta antes de que acabe, deja de moverse y corta lo que venia
   * detras (Skipped), para que no toque la siguiente.
   */
  private async animate(seconds: number, step: (progress: number) => void): Promise<void> {
    const scene = this.scene;
    await this.host.world.animate(seconds, (progress) => {
      if (this.scene === scene) step(progress);
    });
    if (this.scene !== scene) throw new Skipped('escena saltada');
  }

  /** Algo que va por su cuenta (no se espera): si la escena se salta, se corta sin mas. */
  private loose(task: Promise<unknown>): void {
    task.catch(ignoreSkipped);
  }

  private wait(seconds: number): Promise<void> {
    return this.animate(seconds, () => undefined);
  }

  /** Un golpe: disparan las figuras de un lado (su camara se adelanta), llegan al otro, se sacuden, baja su vida y caen las que la pierden. */
  private async strike(blow: BattleBlow): Promise<void> {
    const shooter = this.sides.get(blow.from)!;
    const target = this.sides.get(other(blow.from))!;
    this.loose(this.leanTo(shooter, 1));
    await this.fire(shooter);
    await this.wait(TIMES.crossing);
    this.loose(this.leanTo(shooter, 0));
    await this.incoming(target);
    this.host.sounds.hit(target.fighter.unitType, blow.damage);
    target.punch = blow.critical ? PUNCH.critical : PUNCH.hit;
    if (blow.critical) {
      target.shake = 1;
      this.stopped = TIMES.critStop;
    }
    this.hit = { half: other(blow.from), damage: blow.damage, critical: blow.critical, id: ++this.hits };
    this.showHud();
    this.loose(this.impacts(target, !!blow.critical));
    if (blow.critical) await this.wait(TIMES.critStop);
    const lost = this.alive(target).slice(blow.figuresAfter);
    const standing = this.alive(target).slice(0, blow.figuresAfter);
    await Promise.all([
      this.drain(target, blow),
      ...standing.map((figure) => this.flinch(target, figure)),
      ...lost.map((figure) => this.fall(target, figure)),
    ]);
  }

  private alive(side: Side): Figure[] {
    return side.figures.filter((figure) => figure.alive);
  }

  private fx(side: Side): FxHost {
    return { layer: side.squad, animate: (seconds, step) => this.animate(seconds, step) };
  }

  /** La camara de una mitad se adelanta poco a poco hacia el enemigo (1) o vuelve (0). */
  private leanTo(side: Side, lean: number): Promise<void> {
    const from = side.lean;
    return this.animate(LEAN_SECONDS, (progress) => (side.lean = from + (lean - from) * smooth(progress)));
  }

  /** Las figuras vivas de un lado disparan una detras de otra: fogonazo, retroceso y el disparo, que sale del cuadro. */
  private async fire(side: Side): Promise<void> {
    this.host.sounds.shot(side.fighter.unitType);
    const shots = this.alive(side).map(async (figure, index) => {
      await this.wait(index * TIMES.volley);
      figure.model.glb?.play('fire');
      const muzzle = this.muzzleOf(side, figure);
      this.loose(sparks(this.fx(side), muzzle, 0.45));
      this.loose(this.recoil(side, figure));
      await projectile(this.fx(side), muzzle, muzzle.clone().setX(side.facing * OFF_FRAME), false);
    });
    await Promise.all(shots);
  }

  private muzzleOf(side: Side, figure: Figure): THREE.Vector3 {
    return figure.home.clone().add(new THREE.Vector3(side.facing * MUZZLE.ahead * side.height, MUZZLE.up * side.height, 0));
  }

  private async recoil(side: Side, figure: Figure): Promise<void> {
    const { object } = figure.model;
    const back = -side.facing * RECOIL.size * side.height;
    await this.animate(RECOIL.out, (progress) => (object.position.x = figure.home.x + back * progress));
    await this.animate(RECOIL.back, (progress) => (object.position.x = figure.home.x + back * (1 - smooth(progress))));
  }

  /** Los disparos que llegan a las figuras vivas de un lado, desde fuera del cuadro, de donde esta el enemigo. */
  private async incoming(side: Side): Promise<void> {
    const flights = this.alive(side).map(async (figure, index) => {
      const to = figure.home.clone().setY(HIT_HEIGHT * side.height);
      const from = to
        .clone()
        .setX(side.facing * OFF_FRAME)
        .setY(to.y + 0.3);
      await this.wait(index * TIMES.volley * 0.5);
      await projectile(this.fx(side), from, to, false);
    });
    await Promise.all(flights);
  }

  private async impacts(side: Side, critical: boolean): Promise<void> {
    const hits = this.alive(side).map((figure) =>
      sparks(this.fx(side), figure.home.clone().setY(HIT_HEIGHT * side.height), critical ? 1.3 : 0.8),
    );
    await Promise.all(hits);
  }

  /** Una figura que aguanta se sacude hacia atras y vuelve. */
  private async flinch(side: Side, figure: Figure): Promise<void> {
    const { object } = figure.model;
    const back = -side.facing * FLINCH.size * side.height;
    await this.animate(FLINCH.seconds, (progress) => {
      const push = Math.sin(progress * Math.PI) * (1 - progress * 0.3);
      object.position.x = figure.home.x + back * push;
      object.rotation.x = -FLINCH.tilt * push;
    });
    object.rotation.x = 0;
  }

  /** La vida de un lado cuenta hacia abajo hasta como queda. */
  private drain(side: Side, blow: BattleBlow): Promise<void> {
    return this.animate(DRAIN_SECONDS, (progress) => {
      side.life = Math.round(blow.lifeBefore - (blow.lifeBefore - blow.lifeAfter) * progress);
      this.showHud();
    });
  }

  /** Una figura cae: salta un poco hacia atras, se tumba y se hunde, con una explosion. */
  private async fall(side: Side, figure: Figure): Promise<void> {
    figure.alive = false;
    const { object } = figure.model;
    const home = figure.home;
    this.host.sounds.fall(side.fighter.unitType);
    this.loose(explosion(this.fx(side), home.clone().setY(FALL.blastUp * side.height), home, FALL.blast));
    await this.animate(FALL.seconds, (progress) => {
      object.position.x = home.x - side.facing * FALL.back * side.height * smooth(progress);
      object.position.y = (Math.sin(progress * Math.PI) * FALL.hop - progress * progress * FALL.sink) * side.height;
      object.rotation.x = -smooth(progress) * (Math.PI / 2) * FALL.tilt;
    });
    object.visible = false;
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
    this.elapsed += seconds;
    this.stopped = Math.max(0, this.stopped - seconds);
    const moving = this.stopped > 0 ? 0 : seconds;
    for (const side of this.sides.values()) {
      for (const { model } of side.figures) {
        model.glb?.update(moving);
        if (model.rotor) model.rotor.rotation.y += moving * ROTOR_SPEED;
      }
      side.punch = Math.max(0, side.punch - seconds * PUNCH.fade);
      side.shake = Math.max(0, side.shake - seconds * SHAKE.fade);
      side.stage.update(seconds, side.camera);
    }
  }

  /**
   * Las dos mitades, cada una con su escenario y su camara, juntas con el corte en diagonal (splitComposite.ts)
   * y abriendose desde el. En una pantalla apaisada, una al lado de la otra; de pie (el movil), una encima de la otra.
   */
  private draw(renderer: THREE.WebGLRenderer): void {
    if (!this.isShowing || this.opening <= 0) return;
    const layout = this.split.layoutFor(renderer);
    renderer.setScissorTest(false);
    for (const half of HALVES) {
      const side = this.sides.get(half);
      if (!side) return;
      const view = layout.views[half];
      this.placeCamera(side, half, view.w / Math.max(view.h, 1));
      this.split.drawHalf(renderer, half, view, side.stage.scene, side.camera);
    }
    this.split.compose(renderer, layout, this.opening, this.edges);
  }

  /** La camara de una mitad: se acerca con la escena, se adelanta al disparar, se acerca de golpe al recibir y tiembla con un critico. */
  private placeCamera(side: Side, half: BattleHalf, aspect: number): void {
    const progress = smooth(Math.min(this.elapsed / TIMES.scene, 1));
    side.view.place(halfPose(half, side.width, side.height, { progress, lean: side.lean, punch: smooth(side.punch) }));
    const jolt = side.shake * SHAKE.size;
    side.camera.position.x += Math.sin(this.elapsed * SHAKE.speed) * jolt;
    side.camera.position.y += Math.cos(this.elapsed * SHAKE.speed * 1.3) * jolt;
    side.camera.aspect = aspect;
    side.camera.updateProjectionMatrix();
  }
}
