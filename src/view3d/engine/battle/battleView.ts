/**
 * La escena de combate (ports/battle.ts) en el motor: al atacar, la pantalla se parte en dos y en cada
 * mitad sale una unidad en su escenario (battleStage.ts: su terreno, su decorado, su edificio, el cielo
 * y la luz del tablero), hecha escuadra (una figura por cada 10 de vida), mirando hacia la otra mitad;
 * las que vuelan, altas. Aqui no se decide nada: se cumplen los pasos de la escena
 * (systems/battle/battleTimeline.ts: se abre mientras entran las escuadras, los disparos de cada golpe
 * con su arma, como llega y como reacciona cada figura) y se pone cada camara donde dice la suya
 * (halfCamera.ts). Donde va cada figura y desde donde se filma, battleShots.ts; que disparo va a cual y
 * cuando, battleFire.ts; como es cada arma, weapons.ts; lo que mide cada figura, figureShape.ts; por
 * donde vuela cada pieza, bullets.ts, y cual es, shotPieces.ts.
 */
import * as THREE from 'three';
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
import type { Bullet, FigureShape, Impact, Shot } from '../../systems/battle/battleFire';
import {
  enteringAt,
  entranceSeconds,
  facingOf,
  fullSquadGround,
  halfViewOf,
  smoothStep,
  squadEntrance,
  squadSlots,
  type SquadSlot,
} from '../../systems/battle/battleShots';
import { arrivalHeading, incomingLeg, outgoingLeg, type FlightLeg } from '../../systems/battle/bulletFlight';
import type { Weapon } from '../../systems/battle/weapons';
import { battleSteps, otherHalf, type BattleStep, type BattleStepKind, type BattleStepOf } from '../../systems/battle/battleTimeline';
import { HalfCamera } from '../../systems/battle/halfCamera';
import { ThreeCameraView } from '../camera/cameraView';
import { moodOf, type World } from '../core/world';
import { explosion } from '../fx/explosion';
import { sparks, type FxHost } from '../fx/fx';
import { ParticleSystem } from '../fx/particles';
import type { GlbLibrary } from '../pieces/glbModels';
import { ROTOR_SPEED, unitFigure, type UnitFigure } from '../pieces/unitPiece';
import { BattleStage, type BattleSetting } from './battleStage';
import { flyLeg, hitPoint, missPoint, muzzlePoint, type SquadFigure } from './bullets';
import { measureFigure } from './figureShape';
import { shotPiece } from './shotPieces';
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
/** La camara de cada mitad: su apertura (grados) y lo cerca y lo lejos que ve. */
const CAMERA = { fov: 20, near: 0.1, far: 400 };
/** Lo que mide de alto, como poco, una figura para encuadrarla (una sin modelo no mide nada). */
const MIN_FIGURE_HEIGHT = 0.5;
/** El retroceso al disparar (por lo que mide la figura), en segundos. */
const RECOIL = { size: 0.1, out: 0.06, back: 0.22 };
/** La sacudida: lo que va hacia atras, lo que se inclina, lo que dura y lo que se apaga al volver (que no rebote igual de fuerte). */
const FLINCH = { size: 0.14, tilt: 0.25, seconds: 0.3, damping: 0.3 };
/** Las chispas del fogonazo de la boca y las de la bala al llegar, segun como acabe. */
const FLASH_SPARKS = 0.45;
const IMPACT_SPARKS: Readonly<Record<Impact, number>> = { miss: 0.4, hit: 0.8, critical: 1.3 };
/** Lo grande de la explosion de lo que explota al llegar (por lo que diga su arma), segun como acabe. */
const IMPACT_BLAST: Readonly<Record<Impact, number>> = { miss: 0.8, hit: 1, critical: 1.4 };
/** El antiaereo: las bocanadas negras de cada estallido y sus chispas. */
const FLAK = { puffs: 6, sparks: 0.5 };
/** El polvo que levanta lo que da en el suelo (bocanadas). */
const MISS_DUST = 4;
/** Cada cuanto deja una bocanada la estela de un cohete (casillas de vuelo). */
const TRAIL_SPACING = 0.3;
/** Lo que tarda la vida en bajar hasta como queda, en segundos. */
const DRAIN_SECONDS = 0.6;
/** Una figura que cae (por lo que mide): salta hacia atras, se tumba casi del todo y se hunde, con su explosion. */
const FALL = { seconds: 0.75, back: 0.35, hop: 0.2, sink: 0.5, tilt: 0.9, blastUp: 0.4, blast: 0.55 };
/** Las dos mitades, en el orden en que se pintan. */
const HALVES = ['left', 'right'] as const;

interface Figure extends SquadFigure {
  alive: boolean;
}

/** Un disparo en marcha: el disparo, la figura que lo hace y a la que va. */
interface Aim {
  readonly shot: Shot;
  readonly gunner: Figure;
  readonly aimedAt: Figure;
}

/**
 * Unos disparos en marcha: quien dispara y quien recibe, con sus figuras vivas al empezar (los indices
 * de los disparos son de estas), el arma, lo que sube de una escuadra a la otra y si las que fallan
 * revientan en el aire (el paso `volley`).
 */
interface Exchange {
  readonly shooter: Side;
  readonly target: Side;
  readonly gunners: readonly Figure[];
  readonly targets: readonly Figure[];
  readonly weapon: Weapon;
  readonly rise: number;
  readonly missesInAir: boolean;
}

interface Side {
  readonly fighter: BattleFighter;
  readonly stage: BattleStage;
  readonly squad: THREE.Group;
  readonly camera: THREE.PerspectiveCamera;
  readonly view: ThreeCameraView;
  /** Donde va su camara (como logica). */
  readonly framing: HalfCamera;
  readonly figures: Figure[];
  readonly facing: 1 | -1;
  /** Lo que mide una figura de alto. */
  readonly height: number;
  /** Como es una figura por el suelo, mirando al enemigo: lo que ocupa y donde tiene las bocas del arma (por donde van sus balas). */
  readonly shape: FigureShape;
  /** Donde queda el suelo bajo sus figuras (en el espacio de la escuadra): el suyo o, si vuelan, muy por debajo. */
  readonly floor: number;
  /** El humo de su mitad (de las bocas, las estelas, los estallidos), en el espacio de la escuadra. */
  readonly particles: ParticleSystem;
  /** Lo alta que se ve su mitad (pixeles de la pagina), para el tamaño del humo. */
  viewportHeight: number;
  life: number;
}

/** Quien cumple cada clase de paso de la escena. */
type StepRunners = { readonly [K in BattleStepKind]: (step: BattleStepOf<K>) => Promise<void> | void };
type AnyStepRunner = (step: BattleStep) => Promise<void> | void;

/** Lo que corta lo que quedaba de una escena saltada (o acabada): sus animaciones ya no tocan nada. */
class Skipped extends Error {}
const ignoreSkipped = (error: unknown): void => {
  if (!(error instanceof Skipped)) throw error;
};

/** Lo que gira una figura (en y; 0 es mirar hacia +z) para mirar al enemigo. */
const yawFacing = (facing: 1 | -1): number => (facing * Math.PI) / 2;
/** Hacia atras de una figura (lejos del enemigo), esa distancia. */
const backFrom = (side: Side, distance: number): THREE.Vector3 => new THREE.Vector3(-side.facing * distance, 0, 0);
/** Las figuras de esos indices. */
const figuresAt = (figures: readonly Figure[], indices: readonly number[]): Figure[] => indices.flatMap((index) => figures[index] ?? []);
const edgeOf = (fighter: BattleFighter): number => (isFriendly(fighter.side) ? EDGE_BLUE : EDGE_RED);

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

/** El grupo de la escuadra en su escenario, a esa altura (el espacio de sus figuras), con el humo de su mitad. */
function squadIn(stage: BattleStage, altitude: number): { squad: THREE.Group; particles: ParticleSystem } {
  const squad = new THREE.Group();
  squad.position.y = altitude;
  const particles = new ParticleSystem();
  squad.add(particles.object);
  stage.scene.add(squad);
  return { squad, particles };
}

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
  /** La escena que se ve ahora: cuenta una mas al acabar cada una, y lo que quede de las de antes se corta. */
  private scene = 0;
  /** El color del filo de cada mitad, segun de quien sea. */
  private edges: Record<BattleHalf, number> = { left: EDGE_BLUE, right: EDGE_RED };
  private readonly runners: StepRunners = {
    open: (step) => this.open(step.seconds),
    wait: (step) => this.wait(step.seconds),
    lean: (step) => this.side(step.half).framing.leanTowardEnemy(step.isLeaning),
    volley: (step) => this.volley(step),
    hit: (step) => this.landHit(step),
    freeze: (step) => this.freeze(step.seconds),
    react: (step) => this.react(step),
    close: (step) => this.close(step.seconds),
  };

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
    this.stopped = 0;
    this.edges = { left: edgeOf(script.left), right: edgeOf(script.right) };
    this.stopTicking = this.host.world.onFrame((seconds) => this.tick(seconds));
    this.showHud();
  }

  private sideOf(fighter: BattleFighter, half: BattleHalf): Side {
    const facing = facingOf(half);
    const setting = this.host.settingOf(fighter);
    const models = Array.from({ length: fighter.figures }, () => unitFigure(fighter.unitType, fighter.side, this.host.library));
    const { size, height, shape } = measureFigure(models[0], facing);
    const stage = new BattleStage(this.host.library, setting, moodOf(this.host.weather()), fullSquadGround(shape, size, facing));
    const filming = halfViewOf(fighter.flies);
    const { squad, particles } = squadIn(stage, BattleStage.groundOf(setting) + filming.altitude);
    const slots = squadSlots(models.length, shape, facing);
    const figures = models.map((model, index) => placeFigure(squad, model, slots[index]!, facing));
    const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far);
    const figureHeight = Math.max(height, MIN_FIGURE_HEIGHT);
    const framing = new HalfCamera(half, figureHeight, filming);
    const parts = { fighter, stage, squad, camera, view: new ThreeCameraView(camera), framing, figures, facing, shape, particles };
    return { ...parts, height: figureHeight, floor: -filming.altitude, viewportHeight: 0, life: fighter.lifeBefore };
  }

  private teardown(): void {
    this.stopTicking?.();
    this.stopTicking = null;
    for (const side of this.sides.values()) {
      side.stage.dispose();
      side.particles.dispose();
    }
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
    const opened = this.animate(seconds, (progress) => (this.opening = smoothStep(progress))).then(() => (this.host.world.hideMain = true));
    await Promise.all([opened, ...[...this.sides.values()].map((side) => this.march(side))]);
  }

  /** Vuelve el tablero y la escena se cierra hacia el centro. */
  private async close(seconds: number): Promise<void> {
    this.host.world.hideMain = false;
    await this.animate(seconds, (progress) => (this.opening = 1 - smoothStep(progress)));
  }

  /**
   * Las figuras de un lado entran a su sitio por su carril (battleShots.ts), con su motor o sus pasos:
   * andan (o ruedan) mientras van y, al llegar cada una, se quedan en reposo.
   */
  private async march(side: Side): Promise<void> {
    const homes: SquadSlot[] = side.figures.map(({ home }) => ({ x: home.x, z: home.z }));
    const entrances = squadEntrance(homes, side.facing);
    const seconds = entranceSeconds(entrances);
    const placeAll = (elapsed: number) =>
      side.figures.forEach((figure, index) => {
        const { at, arrived } = enteringAt(homes[index]!, entrances[index]!, elapsed);
        figure.model.object.position.set(at.x, 0, at.z);
        figure.model.glb?.play(arrived ? 'idle' : 'drive');
      });
    placeAll(0);
    side.fighter.sounds.enter.forEach((sound) => this.host.sounds.play(sound));
    await this.animate(seconds, (progress) => placeAll(progress * seconds));
  }

  /** Los disparos de un lado: cada figura, en su momento, dispara sus balas, que llegan a la otra mitad. */
  private async volley({ from, shots, weapon, rise, missesInAir }: BattleStepOf<'volley'>): Promise<void> {
    const shooter = this.side(from);
    const target = this.side(otherHalf(from));
    const exchange = { shooter, target, gunners: this.alive(shooter), targets: this.alive(target), weapon, rise, missesInAir };
    await Promise.all(shots.map((shot) => this.fire(shot, exchange)));
  }

  /** Llega el golpe: suena, sale el daño y la camara de esa mitad lo recibe. */
  private landHit({ half, blow }: BattleStepOf<'hit'>): void {
    const side = this.side(half);
    this.host.sounds.play(blow.hitSound);
    side.framing.takeHit(!!blow.critical);
    this.hit = { half, damage: blow.damage, critical: blow.critical, id: ++this.hits };
    this.showHud();
  }

  /** Las figuras se quedan quietas ese rato (las camaras no). */
  private async freeze(seconds: number): Promise<void> {
    this.stopped = seconds;
    await this.wait(seconds);
  }

  /** Baja la vida de un lado y reaccionan sus figuras: caen unas y se sacude la tocada que aguanta. */
  private async react({ half, blow, reactions }: BattleStepOf<'react'>): Promise<void> {
    const side = this.side(half);
    const alive = this.alive(side);
    await Promise.all([
      this.drain(side, blow),
      ...figuresAt(alive, reactions.flinching).map((figure) => this.flinch(side, figure)),
      ...figuresAt(alive, reactions.falling).map((figure) => this.fall(side, figure)),
    ]);
  }

  // ---- Cada cosa que se ve ----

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

  private alive(side: Side): Figure[] {
    return side.figures.filter((figure) => figure.alive);
  }

  private fx(side: Side): FxHost {
    return { layer: side.squad, animate: (seconds, step) => this.animate(seconds, step) };
  }

  /** Un disparo, en su momento: la figura dispara y retrocede, y sale cada una de sus balas. */
  private async fire(shot: Shot, exchange: Exchange): Promise<void> {
    const gunner = exchange.gunners[shot.shooter];
    const aimedAt = exchange.targets[shot.target];
    if (!gunner || !aimedAt) return;
    await this.wait(shot.at);
    gunner.model.glb?.play('fire');
    this.loose(this.recoil(exchange.shooter, gunner));
    await Promise.all(shot.bullets.map((bullet) => this.bullet({ shot, gunner, aimedAt }, bullet, exchange)));
  }

  /** Una bala, en su momento: sale de su boca, cruza a la otra mitad (silbando, si su arma silba) y llega a su objetivo. */
  private async bullet(aim: Aim, bullet: Bullet, exchange: Exchange): Promise<void> {
    await this.wait(bullet.delay);
    if (aim.shot.isHeard) this.host.sounds.play(exchange.shooter.fighter.sounds.shot);
    await this.shoot(exchange, aim.gunner, bullet.barrel);
    await this.wait(exchange.weapon.crossing);
    if (aim.shot.isHeard && exchange.weapon.incoming) this.host.sounds.play(exchange.weapon.incoming);
    await this.arrive(aim, bullet, exchange);
  }

  /** Dispara una boca: su fogonazo, su humo y su pieza, que sale del cuadro por donde diga su arma. */
  private async shoot({ shooter, weapon, rise }: Exchange, figure: Figure, barrel: number): Promise<void> {
    const muzzle = muzzlePoint(shooter, figure, barrel);
    this.loose(sparks(this.fx(shooter), muzzle, FLASH_SPARKS));
    shooter.particles.emit('gunSmoke', muzzle, weapon.muzzleSmoke);
    await this.fly(shooter, weapon, outgoingLeg(weapon, muzzle, shooter.facing, rise));
  }

  /** La pieza llega a donde toca el modelo de su objetivo (si falla, al suelo delante de el, o al aire) y acaba como diga su arma. */
  private async arrive({ shot, aimedAt }: Aim, bullet: Bullet, { target, weapon, rise, missesInAir }: Exchange): Promise<void> {
    const isMiss = shot.impact === 'miss';
    const heading = arrivalHeading(weapon, target.facing, rise);
    const to = isMiss ? missPoint(target, aimedAt, bullet.aside, missesInAir) : hitPoint(target, aimedAt, bullet.aside, heading);
    await this.fly(target, weapon, incomingLeg(weapon, to, target.facing, rise));
    if (isMiss && !missesInAir) target.particles.emit('dust', to, MISS_DUST);
    this.land(target, weapon, to, shot.impact);
  }

  /** La pieza de ese arma vuela ese tramo en su mitad, con su estela si la deja. */
  private async fly(side: Side, weapon: Weapon, leg: FlightLeg): Promise<void> {
    const lastPuff = new THREE.Vector3();
    let hasPuffed = false;
    const trail = (at: THREE.Vector3) => {
      if (!weapon.trail || (hasPuffed && lastPuff.distanceTo(at) < TRAIL_SPACING)) return;
      hasPuffed = true;
      lastPuff.copy(at);
      side.particles.emit('trail', at);
    };
    await flyLeg(this.fx(side), shotPiece(this.host.library, weapon), leg, weapon.seconds, trail);
  }

  /** Como acaba la pieza al llegar, segun su arma: unas chispas, una explosion o, el antiaereo, una nube negra. */
  private land(side: Side, weapon: Weapon, at: THREE.Vector3, impact: Impact): void {
    const fx = this.fx(side);
    switch (weapon.arrival) {
      case 'sparks':
        this.loose(sparks(fx, at, IMPACT_SPARKS[impact]));
        return;
      case 'blast':
        this.loose(explosion(fx, at, at.clone().setY(side.floor), weapon.blast * IMPACT_BLAST[impact]));
        return;
      case 'flak':
        side.particles.emit('flak', at, FLAK.puffs);
        this.loose(sparks(fx, at, FLAK.sparks));
        return;
      default:
        weapon.arrival satisfies never;
    }
  }

  /** Al disparar, la figura retrocede un poco y vuelve. */
  private async recoil(side: Side, figure: Figure): Promise<void> {
    const { object } = figure.model;
    const back = backFrom(side, RECOIL.size * side.height);
    await this.animate(RECOIL.out, (progress) => object.position.copy(figure.home).addScaledVector(back, progress));
    await this.animate(RECOIL.back, (progress) => object.position.copy(figure.home).addScaledVector(back, 1 - smoothStep(progress)));
  }

  /** Una figura tocada que aguanta se sacude hacia atras y vuelve. */
  private async flinch(side: Side, figure: Figure): Promise<void> {
    const { object } = figure.model;
    const back = backFrom(side, FLINCH.size * side.height);
    await this.animate(FLINCH.seconds, (progress) => {
      const push = Math.sin(progress * Math.PI) * (1 - progress * FLINCH.damping);
      object.position.copy(figure.home).addScaledVector(back, push);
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
    this.host.sounds.play(side.fighter.sounds.fall);
    this.loose(explosion(this.fx(side), home.clone().setY(FALL.blastUp * side.height), home.clone().setY(side.floor), FALL.blast));
    await this.animate(FALL.seconds, (progress) => {
      object.position.x = home.x - side.facing * FALL.back * side.height * smoothStep(progress);
      object.position.y = (Math.sin(progress * Math.PI) * FALL.hop - progress * progress * FALL.sink) * side.height;
      object.rotation.x = -smoothStep(progress) * (Math.PI / 2) * FALL.tilt;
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
