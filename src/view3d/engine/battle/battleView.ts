/**
 * La escena de combate (ports/battle.ts) en el motor: al atacar, la pantalla se parte en dos y en cada
 * mitad sale una unidad en su escenario, hecha escuadra (battleSide.ts). Aqui no se decide nada: se
 * cumplen los pasos de la escena (systems/battle/battleTimeline.ts: se abre mientras entran las
 * escuadras, los disparos de cada golpe con su arma, como llega y como reacciona cada figura), cada
 * uno con quien lo hace (los disparos, shotPlayer.ts; como se mueven las figuras, figureMoves.ts), y se
 * pone cada camara donde dice la suya (halfCamera.ts). Tambien la interfaz de encima, cada fotograma y
 * el dibujo de las dos mitades juntas (splitComposite.ts). El tiempo de la escena, que se puede
 * saltar: sceneTimer.ts.
 */
import type * as THREE from 'three';
import { isFriendly } from '../../../ui/sides';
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
import { smoothStep } from '../../systems/battle/battleShots';
import { battleSteps, otherHalf, type BattleStep, type BattleStepKind, type BattleStepOf } from '../../systems/battle/battleTimeline';
import { moodOf, type World } from '../core/world';
import type { GlbLibrary } from '../pieces/glbModels';
import { ROTOR_SPEED } from '../pieces/unitPiece';
import { aliveFigures, buildSide, disposeSide, type Figure, type Side } from './battleSide';
import type { BattleSetting } from './battleStage';
import { fall, flinch, march } from './figureMoves';
import { ignoreSkipped, SceneTimer } from './sceneTimer';
import { ShotPlayer } from './shotPlayer';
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
/** Lo que tarda la vida en bajar hasta como queda, en segundos. */
const DRAIN_SECONDS = 0.6;
/** Las dos mitades, en el orden en que se pintan. */
const HALVES = ['left', 'right'] as const;

/** Quien cumple cada clase de paso de la escena. */
type StepRunners = { readonly [K in BattleStepKind]: (step: BattleStepOf<K>) => Promise<void> | void };
type AnyStepRunner = (step: BattleStep) => Promise<void> | void;

/** Las figuras de esos indices. */
const figuresAt = (figures: readonly Figure[], indices: readonly number[]): Figure[] => indices.flatMap((index) => figures[index] ?? []);
const edgeOf = (fighter: BattleFighter): number => (isFriendly(fighter.side) ? EDGE_BLUE : EDGE_RED);

export class BattleView implements Stage {
  private readonly sides = new Map<BattleHalf, Side>();
  /** Lo abierta que esta la escena (0: cerrada; 1: las dos mitades enteras). */
  private opening = 0;
  /** Segundos que le quedan a la parada de un critico (las figuras no se mueven). */
  private stopped = 0;
  private hit: BattleHudState['hit'] = null;
  private hits = 0;
  private finish: (() => void) | null = null;
  private stopTicking: (() => void) | null = null;
  private readonly split = new SplitComposite();
  private readonly time: SceneTimer;
  private readonly shots: ShotPlayer;
  /** El color del filo de cada mitad, segun de quien sea. */
  private edges: Record<BattleHalf, number> = { left: EDGE_BLUE, right: EDGE_RED };
  private readonly runners: StepRunners = {
    open: (step) => this.open(step.seconds),
    wait: (step) => this.time.wait(step.seconds),
    lean: (step) => this.side(step.half).framing.leanTowardEnemy(step.isLeaning),
    volley: (step) => this.shots.volley(step, this.side(step.from), this.side(otherHalf(step.from))),
    hit: (step) => this.landHit(step),
    freeze: (step) => this.freeze(step.seconds),
    react: (step) => this.react(step),
    close: (step) => this.close(step.seconds),
  };

  constructor(private readonly host: BattleViewHost) {
    this.time = new SceneTimer(host.world);
    this.shots = new ShotPlayer({ time: this.time, sounds: host.sounds, library: host.library });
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
      this.time.cut();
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
    this.stopped = 0;
    this.edges = { left: edgeOf(script.left), right: edgeOf(script.right) };
    this.stopTicking = this.host.world.onFrame((seconds) => this.tick(seconds));
    this.showHud();
  }

  private sideOf(fighter: BattleFighter, half: BattleHalf): Side {
    const setup = { library: this.host.library, setting: this.host.settingOf(fighter), mood: moodOf(this.host.weather()) };
    return buildSide(fighter, half, setup);
  }

  private teardown(): void {
    this.stopTicking?.();
    this.stopTicking = null;
    this.sides.forEach(disposeSide);
    this.sides.clear();
    this.finish = null;
    this.opening = 0;
    this.host.world.hideMain = false;
    this.host.hud.show(null);
  }

  private side(half: BattleHalf): Side {
    const side = this.sides.get(half);
    if (!side) throw new Error(`La escena de combate no tiene la mitad ${half}`);
    return side;
  }

  // ---- Los pasos de la escena ----

  private async perform(script: BattleScript): Promise<void> {
    const shapes = { left: this.side('left').shape, right: this.side('right').shape };
    for (const step of battleSteps(script, shapes)) await this.run(step);
  }

  private async run(step: BattleStep): Promise<void> {
    // TypeScript no sabe que la entrada de cada clase recibe un paso de esa misma clase.
    const run = this.runners[step.kind] as AnyStepRunner;
    await run(step);
  }

  /** Se abre desde el centro mientras las escuadras entran a su sitio y, ya abierta, tapa el tablero. */
  private async open(seconds: number): Promise<void> {
    const opened = this.time
      .animate(seconds, (progress) => (this.opening = smoothStep(progress)))
      .then(() => (this.host.world.hideMain = true));
    const marches = [...this.sides.values()].map((side) => march(this.time, side, this.host.sounds));
    await Promise.all([opened, ...marches]);
  }

  /** Vuelve el tablero y la escena se cierra hacia el centro. */
  private async close(seconds: number): Promise<void> {
    this.host.world.hideMain = false;
    await this.time.animate(seconds, (progress) => (this.opening = 1 - smoothStep(progress)));
  }

  /** Ha llegado el golpe (cada bala ya ha sonado al llegar, shotPlayer.ts): sale el daño y la camara de esa mitad lo recibe. */
  private landHit({ half, blow }: BattleStepOf<'hit'>): void {
    const side = this.side(half);
    side.framing.takeHit(!!blow.critical);
    this.hit = { half, damage: blow.damage, critical: blow.critical, id: ++this.hits };
    this.showHud();
  }

  /** Las figuras se quedan quietas ese rato (las camaras no). */
  private async freeze(seconds: number): Promise<void> {
    this.stopped = seconds;
    await this.time.wait(seconds);
  }

  /** Baja la vida de un lado y reaccionan sus figuras: caen unas y se sacude la tocada que aguanta. */
  private async react({ half, blow, reactions }: BattleStepOf<'react'>): Promise<void> {
    const side = this.side(half);
    const alive = aliveFigures(side);
    await Promise.all([
      this.drain(side, blow),
      ...figuresAt(alive, reactions.flinching).map((figure) => flinch(this.time, side, figure)),
      ...figuresAt(alive, reactions.falling).map((figure) => fall(this.time, side, figure, this.host.sounds)),
    ]);
  }

  // ---- La interfaz ----

  /** La vida de un lado cuenta hacia abajo hasta como queda. */
  private drain(side: Side, blow: BattleBlow): Promise<void> {
    return this.time.animate(DRAIN_SECONDS, (progress) => {
      side.life = Math.round(blow.lifeBefore - (blow.lifeBefore - blow.lifeAfter) * progress);
      this.showHud();
    });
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
    this.stopped = Math.max(0, this.stopped - seconds);
    const moving = this.stopped > 0 ? 0 : seconds;
    for (const side of this.sides.values()) {
      for (const { model } of side.figures) {
        model.glb?.update(moving);
        if (model.rotor) model.rotor.rotation.y += moving * ROTOR_SPEED;
      }
      side.particles.update(moving, side.camera, side.viewportHeight);
      side.framing.update(seconds);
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
      side.viewportHeight = view.h / renderer.getPixelRatio();
      this.placeCamera(side, view.w / Math.max(view.h, 1));
      this.split.drawHalf(renderer, half, view, side.stage.scene, side.camera);
    }
    this.split.compose(renderer, layout, this.opening, this.edges);
  }

  /** La camara de una mitad, donde dice su logica (halfCamera.ts), con la forma de su trozo de pantalla. */
  private placeCamera(side: Side, aspect: number): void {
    side.view.place(side.framing.pose);
    side.camera.aspect = aspect;
    side.camera.updateProjectionMatrix();
  }
}
