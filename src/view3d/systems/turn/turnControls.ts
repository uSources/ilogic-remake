/**
 * Lo que hace la persona en el 3D, sin menus (docs/PLAN-INTERFAZ.md). Tocar una unidad suya la elige:
 * enseña a donde llega (azul), a quien puede atacar (rojo) y, al lado, solo las fichas de lo que no se
 * hace tocando el tablero (unitOptions.ts). Con una elegida, un clic acierta solo segun lo que hay en
 * la casilla (clickIntent.ts): ir, atacar, subir a un transporte, unirse, capturar al llegar a un
 * edificio; tocarla otra vez la deja como esta. Esperar es implicito: la que se ha movido y ya no
 * puede hacer nada espera sola, y la que se deja (eligiendo otra o tocando fuera) tambien. Lo poco
 * frecuente (ordenes, escuadras, esperar alli, deshacer, disolver) va en la rueda: clic derecho o
 * mantener pulsado sobre ella; el clic derecho en otra casilla le da la orden que tiene sentido alli.
 * Tocar una fabrica propia abre la compra. Las reglas las dice siempre el nucleo: aqui solo se mandan
 * acciones a quien lleva la partida (`MatchRunner`: la sesion de esta pantalla o la sala del servidor)
 * y se animan sus sucesos. Tambien enseña los turnos de los demas (la IA, otras personas por la red),
 * animando cada cosa que hacen. Por la red cada vista trae unidades nuevas: lo elegido se vuelve a
 * buscar por su uid (`onBoardNow`) despues de cada accion.
 */
import type { SoundStage } from '../../ports/stage';
import { availableActions, groupMoveOrder, groupMoveStep, isValidAction } from '../../../core/actions';
import { arrivalOf, orderKindOf, wheelOptions, type WheelOption } from './orderWheel';
import { boxSelect, clickSelect, type ClickMods, type Selection } from '../../../controls/selection';
import { posOf, samePos } from '../../../core/geom';
import type { Building, GameAction, GameEvent, Pos, TeamId, TurnEndOrderKind, Unit } from '../../../core/model';
import type { GroupMode } from '../../../controls/inputCommands';
import { exactSquad, squadById, squadByKey, squadUnits, SQUAD_NAME_MAX } from '../../../core/squads';
import {
  attackTargets,
  buildingAt,
  buyOptions,
  canBuyAt,
  canMoveNow,
  canStillAct,
  cargoUnits,
  isOnMap,
  lastUndoableMove,
  moveRange,
  reachableTiles,
  unitAt,
  unloadTiles,
  type BuyOption,
  type MoveRange,
} from '../../../core/rules';
import { showBanner, showToast, ui, type MenuItemVM, type StandingVM } from '../../../hud/store';
import { buyItem } from './buyItems';
import { optionItems, targetItems } from './menuItems';
import { fmtNum, nameOf, settings, t } from '../../../settings';
import { buyBlockedText, endBanner, turnBanner } from '../../../ui/hudModels';
import { sideOf } from '../../../ui/sides';
import { buildingTypeOf, unitTypeOf } from '../../../core/gameContent';
import { teamState } from '../../../core/teams';
import { endSound, selectSound } from '../sound/soundCues';
import { feet } from '../events/steps';
import { attackPlan, targetsInReach, type AttackPlan } from './attackPlan';
import type { EventPlayer, MovePreview, ScreenView, TileMarks } from '../../ports/turn';
import { arcShotOf, pathFor, previewAt } from './movePreview';
import { attackReachTiles } from './attackReach';
import { clickIntent, travelOrder, type ClickIntent } from './clickIntent';
import {
  chipChoices,
  choiceOf,
  groupRadialOptions,
  isEnabled,
  optionAction,
  orderForTile,
  ORDER_KINDS,
  radialOptions,
  type UnitChoice,
  type UnitOption,
} from './unitOptions';
import { isSelectable, pickedFrom } from './selection';
import { pointAt, pointedTarget, startPick, stepPick, targetEntries, type TargetPick } from './targetPick';
import type { MenuCommand } from '../../../controls/menu';
import type { MatchRunner } from './matchRunner';

/** Un clic sin teclas. */
const PLAIN_CLICK: ClickMods = { shift: false, ctrl: false, count: 1 };
/** Pulsar la misma tecla de grupo dos veces en este tiempo lleva la camara hasta el. */
const GROUP_KEY_TWICE_MS = 450;

type Mode =
  | { kind: 'idle' }
  /**
   * Una unidad propia elegida: `range`, a donde llega (null si ya no puede moverse); `trail`, el camino
   * trazado con el cursor; `chips`, lo de su bocadillo; `radial`, su rueda si esta abierta; `selected`,
   * la opcion señalada (de la rueda si esta abierta; si no, del bocadillo).
   */
  | { kind: 'unit'; unit: Unit; range: MoveRange | null; trail: Pos[]; chips: UnitChoice[]; radial: UnitOption[] | null; selected: number }
  /**
   * Elegir a quien ataca la unidad (tras «Atacar» en su bocadillo; targetPick.ts): `pick`, los enemigos
   * a tiro y el señalado; `selected`, la entrada señalada del bocadillo; `range` y `trail`, como al
   * tenerla elegida.
   */
  | { kind: 'target'; unit: Unit; range: MoveRange | null; trail: Pos[]; pick: TargetPick; selected: number }
  /** Varias unidades propias elegidas (Mayusculas + clic, doble clic o recuadro): un clic las lleva o ataca; su rueda, ordenes y escuadras. */
  | { kind: 'group'; units: Unit[]; radial: UnitOption[] | null; selected: number }
  /** Elegir la casilla de la orden `order` para estas unidades. */
  | { kind: 'order'; units: Unit[]; order: TurnEndOrderKind }
  /** Elegir la casilla donde bajar a `passenger` del transporte `unit`. */
  | { kind: 'unload'; unit: Unit; passenger: Unit; tiles: Pos[] }
  | { kind: 'buy'; building: Building; options: BuyOption[]; selected: number }
  /** [EXPERIMENTO] La rueda de ordenes en la casilla `at` para estas unidades (pulsos: orderWheel.ts). */
  | { kind: 'orderWheel'; units: Unit[]; at: Pos; options: WheelOption[]; selected: number };

type UnitMode = Extract<Mode, { kind: 'unit' }>;
type WheelMode = Extract<Mode, { kind: 'orderWheel' }>;
type TargetMode = Extract<Mode, { kind: 'target' }>;
type GroupMode3D = Extract<Mode, { kind: 'group' }>;

/** El menu abierto, para la interfaz (junto a la casilla `at`). */
export interface MenuView {
  /**
   * Las fichas junto a lo elegido, su rueda, una casilla que elegir (con «Atras»), la compra o la
   * pausa (esta, de matchMenus.ts).
   */
  kind: 'chips' | 'radial' | 'prompt' | 'buy' | 'game';
  title: string;
  subtitle?: string;
  /** Lineas extra (el objetivo de la mision, en la pausa). */
  info?: string[];
  /** En la pausa: «Cómo va» la partida. */
  standing?: StandingVM;
  items: MenuItemVM[];
  selected: number;
  at: Pos;
  /** Lo que el bocadillo no tapa si puede: los enemigos a tiro (de la unidad elegida, o a quien elegir). */
  avoid?: Pos[];
}

export interface TurnHost {
  /** Quien lleva la partida: hace las acciones de quien mira y los turnos de los demas. */
  runner: MatchRunner;
  viewer: TeamId;
  /** Las marcas del tablero (alcance, objetivos, lo elegido). */
  marks: TileMarks;
  /** A donde llegaria la unidad elegida: flecha del camino y fantasma. */
  preview: MovePreview;
  /** Enseña los sucesos de cada accion (las propias y las de los demas). */
  events: EventPlayer;
  /** Elegir unidad, comprar, tu turno y el final. */
  sounds: SoundStage;
  /** Que casillas se ven ahora (doble clic: todas las de ese tipo que se ven). */
  screen: ScreenView;
  /** Se juega con el dedo: la rueda ofrece ademas «Elegir varias» (con raton hay recuadro y Mayusculas). */
  touch?: boolean;
  /**
   * [EXPERIMENTO] La partida va por pulsos (`?pulsos`, docs/PLAN-PULSOS.md): clic derecho o mantener en
   * una casilla abre la rueda de ordenes, y las mandadas ir alli llegan solas.
   */
  pulses?: boolean;
  /** [EXPERIMENTO] Pulsos en marcha: los turnos pasan sin su cartel ni su sonido (cortarian el ritmo). */
  quietTurns?(): boolean;
  /** La partida o lo elegido ha cambiado: volver a pintar piezas e interfaz. */
  refresh(): void;
  /** Volver a pintar solo la interfaz: mientras se anima una accion propia, las piezas siguen como antes de ella. */
  publish(): void;
  /** La partida se ha acabado (tras el cartel de victoria o derrota). */
  onOver(): void;
}

export class TurnControls {
  private mode: Mode = { kind: 'idle' };
  /** Mientras se anima algo (o juega otro) no se atiende la entrada. */
  private isBusy = false;
  /** El clima del ultimo cartel del dia (undefined: aun ninguno). */
  private bannerWeather: string | null | undefined = undefined;
  /** «Elegir varias» (para el dedo): cada toque en una unidad la suma o la quita, como con Mayusculas. */
  private isAdding = false;
  /** La ultima tecla de grupo que eligio uno, y cuando: dos seguidas llevan la camara. */
  private lastGroupKey: { n: number; at: number } | null = null;
  /** [EXPERIMENTO] Pulsos: a donde se mando ir a cada unidad (uid), hasta que llega (arriveTravellers). */
  private readonly travelGoals = new Map<number, Pos>();
  /** Se esta llevando la partida hasta el turno propio (`runUntilInput`): no se empieza otra vez. */
  private isRunning = false;
  /** La partida ha seguido sin quien mira mientras se animaba algo: al acabar, a mirar a los demas. */
  private isOthersDue = false;
  /** Se hace y se anima una accion propia (`perform`): las piezas no se ponen al dia hasta que acaba. */
  private isActing = false;
  /** Los enemigos marcados en rojo ahora (showMarks): el bocadillo no los tapa si puede. */
  private markedTargets: Pos[] = [];

  constructor(private readonly host: TurnHost) {}

  private get s() {
    return this.host.runner.session.state;
  }

  get busy(): boolean {
    return this.isBusy;
  }

  /** Juegan los demas (sus turnos animados o, por la red, la espera a que acaben): quien mira solo mira. */
  get isWatchingOthers(): boolean {
    return this.isRunning;
  }

  /** Le toca a quien mira y la partida espera lo que haga (no se anima nada). */
  get isMyTurn(): boolean {
    return !this.isBusy && this.host.runner.session.awaitingInput === this.host.viewer;
  }

  // ---- Turnos ----

  /** Lleva la partida (los turnos de los demas, animados) hasta que le toca a la persona o se acaba. */
  async runUntilInput(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    this.isOthersDue = false;
    this.isBusy = true;
    this.host.refresh();
    const stop = await this.host.runner.untilInput((events) => this.showOthers(events));
    this.isRunning = false;
    if (stop.kind === 'over') return this.finish(stop.result.winners.some((team) => team === this.host.viewer));
    this.isBusy = false;
    if (!this.host.quietTurns?.()) {
      showBanner(turnBanner('own', this.s.day, this.weatherIfChanged()));
      this.host.sounds.play('turn_start');
    }
    this.host.refresh();
  }

  private async showOthers(events: GameEvent[]): Promise<void> {
    this.announceOthersTurn(events);
    await this.host.events.play(events);
    this.host.refresh();
  }

  /** Al empezar el turno de otro equipo, el cartel con de quien es (el propio lo enseña runUntilInput). */
  private announceOthersTurn(events: readonly GameEvent[]): void {
    if (this.host.quietTurns?.()) return;
    for (const event of events) {
      if (event.kind === 'turnStart' && event.actor !== this.host.viewer) {
        showBanner(turnBanner(sideOf(this.s, this.host.viewer, event.actor), event.day));
      }
    }
  }

  endTurn(): void {
    if (!this.isMyTurn) return;
    this.setMode({ kind: 'idle' });
    this.host.runner.finishTurn();
    void this.runUntilInput();
  }

  /**
   * La partida ha seguido sin que quien mira acabara su turno (por la red: se le acabo el tiempo, o
   * ha acabado): se suelta lo elegido y se mira a los demas, en cuanto acabe lo que se esta animando.
   */
  othersGoOn(): void {
    if (this.isBusy) {
      this.isOthersDue = true;
      return;
    }
    this.setMode({ kind: 'idle' });
    void this.runUntilInput();
  }

  /**
   * La partida que se ve ha cambiado desde fuera (por la red, una vista nueva): lo elegido ya no vale.
   * Durante una accion propia (su respuesta, o lo que llegue mientras se anima) no se pinta: quitaria
   * las piezas de lo que cae antes de su animacion; las pone al dia `perform` al acabar.
   */
  viewReplaced(): void {
    if (this.isActing) return;
    if (this.isBusy) return this.host.refresh();
    this.setMode({ kind: 'idle' });
  }

  /** El clima de hoy si no es el del ultimo cartel (el primero, siempre): va grande en la banderola. */
  private weatherIfChanged(): string | null {
    const weather = this.s.weather?.kind ?? null;
    const isNew = weather !== this.bannerWeather;
    this.bannerWeather = weather;
    return isNew ? weather : null;
  }

  private finish(won: boolean): void {
    this.isBusy = true;
    showBanner(endBanner(won, this.s.day));
    this.host.sounds.play(endSound(won));
    this.host.refresh();
    this.host.onOver();
  }

  // ---- Tocar el tablero ----

  /** Tocar una casilla; con Mayusculas, Ctrl o doble clic, cambia lo elegido (controls/selection.ts). */
  async tap(pos: Pos, mods: ClickMods = PLAIN_CLICK): Promise<void> {
    if (!this.isMyTurn) return;
    if (this.closeRadial()) return;
    await this.leavingMovedUnit(() => this.tapBoard(pos, mods));
  }

  private async tapBoard(pos: Pos, mods: ClickMods): Promise<void> {
    const isAddingTap = this.isAdding && !!unitAt(this.s, pos);
    if (mods.shift || mods.ctrl || mods.count >= 2 || isAddingTap)
      return this.clickSelect(pos, { ...mods, shift: mods.shift || isAddingTap });
    const mode = this.mode;
    switch (mode.kind) {
      case 'idle':
        return this.tapIdle(pos);
      case 'unit':
        return this.tapWithUnit(mode, pos);
      case 'target':
        return this.tapTarget(mode, pos);
      case 'group':
        return this.tapWithGroup(mode.units, pos);
      case 'order':
        return this.giveOrderAt(mode.units, mode.order, pos);
      case 'unload':
        return this.tapUnload(mode.unit, mode.passenger, mode.tiles, pos);
      case 'buy':
      case 'orderWheel':
        return void this.cancel();
    }
  }

  // ---- Elegir varias ----

  /** Las unidades elegidas ahora (para el panel de lo elegido). */
  selectedUnits(): readonly Unit[] {
    const mode = this.mode;
    if (mode.kind === 'unit' || mode.kind === 'target') return [mode.unit];
    return mode.kind === 'group' || mode.kind === 'order' || mode.kind === 'orderWheel' ? mode.units : [];
  }

  /** Los uids de lo elegido ahora. */
  private get selection(): Selection {
    return new Set(this.selectedUnits().map((unit) => unit.uid));
  }

  private clickSelect(pos: Pos, mods: ClickMods): void {
    const hit = unitAt(this.s, pos);
    const own = hit && isSelectable(this.host.viewer, hit) ? hit : null;
    this.choose(clickSelect(this.selection, own, mods, (unit) => this.sameTypeOnScreen(unit)));
  }

  /** Las propias que se pueden elegir del mismo tipo que se ven en pantalla (doble clic). */
  private sameTypeOnScreen(unit: Unit): Unit[] {
    const isTwin = (other: Unit) => other.type === unit.type && isSelectable(this.host.viewer, other);
    return this.s.units.filter((other) => isTwin(other) && this.host.screen.isOnScreen(other));
  }

  /** Elegir las unidades de un recuadro (`add`: se suman a lo elegido). */
  selectBox(inside: readonly Unit[], add: boolean): void {
    if (!this.isMyTurn) return;
    void this.leavingMovedUnit(() => this.choose(boxSelect(this.selection, inside, add)));
  }

  /** Deja elegidas esas: ninguna, una (con su barra) o un grupo. */
  private choose(uids: Selection): void {
    const picked = pickedFrom(this.s, this.host.viewer, uids);
    if (picked.kind === 'none') return this.setMode({ kind: 'idle' });
    if (picked.kind === 'one') return this.chooseOwnUnit(picked.unit);
    this.host.sounds.play('group_select');
    this.setMode({ kind: 'group', units: picked.units, radial: null, selected: 0 });
  }

  /** «Elegir varias» con el dedo esta encendido. */
  get adding(): boolean {
    return this.isAdding;
  }

  /** «Elegir varias» con el dedo: a partir de ahora cada toque en una unidad la suma o la quita (otra vez, como antes). */
  toggleAdding(): void {
    this.isAdding = !this.isAdding;
  }

  /** «Elegir varias» desde la rueda: esta queda elegida y los toques siguientes suman o quitan. */
  private startAdding(unit: Unit): void {
    this.choose(new Set([unit.uid]));
    this.isAdding = true;
    this.host.refresh();
  }

  /** Elegir las unidades de una escuadra (su boton en la bandeja). */
  selectSquad(id: number): void {
    if (this.isMyTurn) void this.leavingMovedUnit(() => this.choose(new Set(squadUnits(this.s, id).map((unit) => unit.uid))));
  }

  /**
   * Un retrato del panel de lo elegido: solo esa; con Mayusculas, quitarla; con Ctrl, solo las de su
   * tipo de entre las elegidas.
   */
  pickInSelection(uid: number, shift: boolean, ctrl: boolean): void {
    const chosen = this.selectedUnits();
    const unit = chosen.find((candidate) => candidate.uid === uid);
    if (!unit || !this.isMyTurn) return;
    const keep = shift ? chosen.filter((other) => other !== unit) : ctrl ? chosen.filter((other) => other.type === unit.type) : [unit];
    this.choose(new Set(keep.map((other) => other.uid)));
  }

  /**
   * Teclas de grupo (1-9): Ctrl hace de lo elegido el grupo de esa tecla, Mayusculas lo añade y sola
   * elige el grupo. Devuelve la unidad a la que llevar la camara si se pulsa dos veces seguidas.
   */
  async groupKey(n: number, mode: GroupMode, now: number): Promise<Unit | null> {
    if (!this.isMyTurn) return null;
    const uids = [...this.selection];
    if (mode !== 'select') {
      if (uids.length) await this.performThenChoose({ kind: mode === 'set' ? 'setGroup' : 'addToGroup', uids, key: n }, uids);
      return null;
    }
    const isTwice = this.lastGroupKey?.n === n && now - this.lastGroupKey.at <= GROUP_KEY_TWICE_MS;
    this.lastGroupKey = { n, at: now };
    const squad = squadByKey(this.s, this.host.viewer, n);
    if (!squad) return null;
    const units = squadUnits(this.s, squad.id);
    this.choose(new Set(units.map((unit) => unit.uid)));
    return isTwice ? (units[0] ?? null) : null;
  }

  /** Teclas de orden: atacar, capturar o defender alli (luego la casilla) o quitar la orden de lo elegido. */
  orderKey(order: TurnEndOrderKind | 'cancel'): void {
    const units = [...this.selectedUnits()];
    if (!units.length || !this.isMyTurn) return;
    if (order !== 'cancel') return this.setMode({ kind: 'order', units, order });
    void this.performThenChoose(
      { kind: 'cancelStandingOrder', uids: units.map((unit) => unit.uid) },
      units.map((unit) => unit.uid),
    );
  }

  /** La orden en la casilla tocada; despues siguen elegidas. */
  private async giveOrderAt(units: readonly Unit[], order: TurnEndOrderKind, at: Pos): Promise<void> {
    const uids = units.map((unit) => unit.uid);
    await this.performThenChoose({ kind: 'giveStandingOrder', uids, order: { kind: order, at: { x: at.x, y: at.y } } }, uids);
  }

  /** Hace la accion y deja elegidas esas unidades (las que aun se puedan elegir). */
  private async performThenChoose(action: GameAction, uids: readonly number[]): Promise<void> {
    this.setMode({ kind: 'idle' });
    await this.perform(action);
    this.choose(new Set(uids));
  }

  /** Cambiar el nombre de la escuadra (la ventana de la interfaz lo pide). */
  async renameSquad(id: number, name: string): Promise<void> {
    ui.set({ rename: null });
    const uids = squadUnits(this.s, id).map((unit) => unit.uid);
    if (this.isMyTurn) await this.performThenChoose({ kind: 'renameSquad', squad: id, name }, uids);
  }

  private openRename(units: readonly Unit[]): void {
    const squad = exactSquad(this.s, units);
    if (squad) ui.set({ rename: { id: squad.id, name: squadById(this.s, squad.id)?.name ?? squad.name, max: SQUAD_NAME_MAX } });
  }

  /**
   * Con un grupo elegido: tocar un enemigo hace que le ataquen las que pueden (moviendose si hace
   * falta, una tras otra); una unidad propia (del grupo o no) elige solo esa; cualquier otra casilla las lleva hacia alli,
   * lo mas cerca que llegue cada una (primero las mas cercanas). Despues sigue elegido lo que quede.
   */
  private async tapWithGroup(units: readonly Unit[], pos: Pos): Promise<void> {
    const own = unitAt(this.s, pos);
    if (own?.team === this.host.viewer) return this.chooseOwnUnit(own);
    const attackers = units.filter((unit) => this.planAt(unit, this.rangeOf(unit), pos));
    this.setMode({ kind: 'idle' });
    if (attackers.length) await this.attackTogether(attackers, pos);
    else await this.moveTogether(units, pos);
    this.choose(new Set(units.map((unit) => unit.uid)));
  }

  private async attackTogether(attackers: readonly Unit[], pos: Pos): Promise<void> {
    for (const chosen of attackers) {
      const attacker = this.onBoardNow(chosen);
      if (attacker) await this.attackAt(attacker, pos);
    }
  }

  /** Ataca al enemigo de `pos` desde donde llegue ahora (si aun puede). */
  private async attackAt(attacker: Unit, pos: Pos): Promise<void> {
    const range = this.rangeOf(attacker);
    const plan = this.planAt(attacker, range, pos);
    if (plan) await this.moveAndAttack(plan, range, []);
  }

  private async moveTogether(units: readonly Unit[], goal: Pos): Promise<void> {
    for (const chosen of groupMoveOrder(units, goal)) {
      const unit = this.onBoardNow(chosen);
      const step = unit && groupMoveStep(this.s, unit, goal);
      if (step) await this.perform(step);
    }
  }

  /** A donde llega ahora (null si ya no puede moverse este turno). */
  private rangeOf(unit: Unit): MoveRange | null {
    return canMoveNow(unit) ? moveRange(this.s, unit) : null;
  }

  // ---- Una unidad ----

  private tapIdle(pos: Pos): void {
    const unit = unitAt(this.s, pos);
    if (unit?.team === this.host.viewer) return this.chooseOwnUnit(unit);
    const building = buildingAt(this.s, pos);
    if (building?.owner === this.host.viewer && canBuyAt(this.s, building)) return this.openBuy(building);
    this.setMode({ kind: 'idle' });
  }

  /** Elegir una unidad propia suena en su casilla, con su «¡sí!» de juguete (o su bocina). */
  private chooseOwnUnit(unit: Unit): void {
    this.host.sounds.play('unit_select', feet(unit.uid));
    this.host.sounds.play(selectSound(unit.type, unitTypeOf(this.s, unit).motion), feet(unit.uid));
    this.select(unit);
  }

  /**
   * Elige la unidad (con su alcance, si aun se mueve, y sus fichas). Si ya no esta en el tablero (ha
   * subido a un transporte, se ha unido a otra, ha caido) o no puede hacer nada mas, nada elegido. Si
   * se ha movido y ya no le queda nada que hacer (ni fichas ni a quien atacar), espera sola.
   */
  private select(chosen: Unit): void {
    const unit = this.onBoardNow(chosen);
    if (!unit || !canStillAct(unit)) return this.setMode({ kind: 'idle' });
    const range = this.rangeOf(unit);
    const chips = chipChoices(this.s, this.host.viewer, unit, range);
    if (this.hasNothingLeft(unit, range, chips)) return void this.waitThere(unit);
    // Encima de un edificio que se puede capturar, lo normal es capturar (Intro lo hace).
    const capture = chips.findIndex((choice) => choice.option === 'capture' && isEnabled(choice));
    const selected = Math.max(0, capture);
    this.setMode({ kind: 'unit', unit, range, trail: [{ x: unit.x, y: unit.y }], chips, radial: null, selected });
  }

  /** La unidad tal como esta ahora en la partida, si sigue en el tablero (por la red, cada vista trae unidades nuevas). */
  private onBoardNow(unit: Unit): Unit | null {
    const now = this.s.units.find((candidate) => candidate.uid === unit.uid);
    return now && isOnMap(now) ? now : null;
  }

  /**
   * Ya se ha movido, no puede moverse mas y no le queda nada en el bocadillo (ni a quien atacar desde
   * alli: atacar va en el) que se pueda elegir (y la persona quiere que espere sola: opcion «Esperar
   * sola al soltar», `settings.autoWait`).
   */
  private hasNothingLeft(unit: Unit, range: MoveRange | null, chips: readonly UnitChoice[]): boolean {
    return settings.autoWait && unit.turnState === 'moved' && !range && !chips.some(isEnabled);
  }

  /** Esperar implicito: la unidad acaba aqui su turno (se puede deshacer su movimiento con Ctrl+Z). */
  private async waitThere(unit: Unit): Promise<void> {
    this.setMode({ kind: 'idle' });
    await this.perform({ kind: 'wait', uid: unit.uid });
  }

  /**
   * Hace `next` (lo que cambia lo elegido) y, si la unidad que estaba elegida se habia movido y se ha
   * dejado sin hacer nada mas, espera: dejarla es esperar.
   */
  private async leavingMovedUnit(next: () => void | Promise<void>): Promise<void> {
    const before = this.mode.kind === 'unit' ? this.mode.unit : null;
    await next();
    const left = before && this.onBoardNow(before);
    const isStillChosen = this.selectedUnits().some((unit) => unit.uid === left?.uid);
    const isLeft = settings.autoWait && !!left && !isStillChosen && left.turnState === 'moved';
    if (isLeft && this.isMyTurn) await this.perform({ kind: 'wait', uid: left.uid });
  }

  private async tapWithUnit(mode: UnitMode, pos: Pos): Promise<void> {
    const intent = clickIntent(this.s, this.host.viewer, mode, pos, this.planAt(mode.unit, mode.range, pos));
    await this.carryOut(mode, intent, pos);
  }

  /** Cumple lo que dice el clic (clickIntent.ts). */
  private async carryOut(mode: UnitMode, intent: ClickIntent, pos: Pos): Promise<void> {
    const { unit } = mode;
    switch (intent.kind) {
      case 'deselect':
        // Tocarla otra vez la deja como esta (si se habia movido, espera: leavingMovedUnit).
        return this.setMode({ kind: 'idle' });
      case 'attack':
        this.setMode({ kind: 'idle' });
        if (await this.moveAndAttack(intent.plan, mode.range, mode.trail)) this.select(unit);
        return;
      case 'load':
        return this.actThenSelect(unit, { kind: 'load', uid: unit.uid, into: intent.into.uid });
      case 'merge':
        return this.actThenSelect(unit, { kind: 'merge', uid: unit.uid, into: intent.into.uid });
      case 'move':
        return this.moveTo(mode, intent.to, intent.thenCapture);
      case 'travel':
        return this.travelTo(unit, intent.to);
      case 'elsewhere':
        this.setMode({ kind: 'idle' });
        return this.tapIdle(pos);
      default:
        return intent satisfies never;
    }
  }

  private async tapUnload(transport: Unit, passenger: Unit, tiles: readonly Pos[], pos: Pos): Promise<void> {
    const to = tiles.find((tile) => samePos(tile, pos));
    if (!to) return this.select(transport);
    await this.actThenSelect(transport, { kind: 'unload', uid: transport.uid, passenger: passenger.uid, to });
  }

  /** El plan de ataque a un enemigo visible en `pos` (null si no hay o no se le puede atacar). */
  private planAt(unit: Unit, range: MoveRange | null, pos: Pos): AttackPlan | null {
    const target = attackTargets(this.s, unit).find((candidate) => samePos(candidate, pos));
    const reachable = targetsInReach(this.s, unit, range).find((candidate) => samePos(candidate, pos));
    const enemy = target ?? reachable;
    return enemy ? attackPlan(this.s, unit, range, enemy) : null;
  }

  /**
   * Lo que la interfaz enseña como prevision de combate con el cursor en `pos`: el combate de esa
   * casilla o, eligiendo a quien atacar, el del señalado (tambien con el teclado). null si no hay.
   */
  forecastAt(pos: Pos | null): AttackPlan | null {
    const mode = this.mode;
    if (mode.kind === 'target') return this.pointedPlan(mode);
    return mode.kind === 'unit' && pos ? this.planAt(mode.unit, mode.range, pos) : null;
  }

  // ---- Elegir a quien atacar ----

  /** «Atacar» en el bocadillo: elegir a cual de los que tiene a tiro, con el mas cercano señalado. */
  private startPicking(unit: Unit): void {
    const range = this.rangeOf(unit);
    const pick = startPick(this.s, unit, range);
    if (!pick) return;
    this.setMode({ kind: 'target', unit, range, trail: [posOf(unit)], pick, selected: 0 });
    this.aimAtPointed();
  }

  /** Eligiendo a quien atacar, las teclas son suyas (un panel encima del mapa, keyInput.ts). */
  get isPickingTarget(): boolean {
    return this.mode.kind === 'target' && !this.isBusy;
  }

  /** Una tecla eligiendo a quien atacar: ← → otro enemigo, ↑ ↓ por el bocadillo, Intro elige y Esc vuelve. */
  targetCommand(command: MenuCommand): void {
    const mode = this.mode;
    if (mode.kind !== 'target') return;
    if (command.kind === 'move' && command.dx) return this.pointNext(mode, command.dx);
    if (command.kind === 'move' && command.dy) return this.hoverMenu(this.cycledEntry(mode, command.dy));
    if (command.kind === 'ok') return this.pickMenu(mode.selected);
    if (command.kind === 'back') this.select(mode.unit);
  }

  /** La entrada del bocadillo de al lado de la señalada (dando la vuelta). */
  private cycledEntry(mode: TargetMode, step: -1 | 1): number {
    const count = targetEntries(mode.pick).length;
    return (mode.selected + step + count) % count;
  }

  private async pickTargetEntry(mode: TargetMode, index: number): Promise<void> {
    const entry = targetEntries(mode.pick)[index];
    if (entry === 'attack') return this.attackPointed(mode);
    if (entry === 'nextTarget') return this.pointNext(mode, 1);
    if (entry === 'back') this.select(mode.unit);
  }

  private pointNext(mode: TargetMode, step: -1 | 1): void {
    this.mode = { ...mode, pick: stepPick(mode.pick, step) };
    this.aimAtPointed();
  }

  /** El raton sobre un enemigo a tiro lo señala (sobre otra casilla, sigue el que estaba). */
  private pointAtTile(mode: TargetMode, pos: Pos | null): void {
    if (pos) this.mode = { ...mode, pick: pointAt(mode.pick, pos) };
    this.aimAtPointed();
  }

  /** Tocar un enemigo a tiro le ataca; tocar otra casilla vuelve a la unidad. */
  private async tapTarget(mode: TargetMode, pos: Pos): Promise<void> {
    const isTarget = mode.pick.targets.some((target) => samePos(target, pos));
    if (!isTarget) return this.select(mode.unit);
    await this.attackPointed({ ...mode, pick: pointAt(mode.pick, pos) });
  }

  /** El combate con el señalado (null si ya no se puede). */
  private pointedPlan({ unit, range, pick }: TargetMode): AttackPlan | null {
    const target = pointedTarget(pick);
    return target ? attackPlan(this.s, unit, range, target) : null;
  }

  /** El camino hasta donde dispararia al señalado y el visor del disparo (la prevision la publica la interfaz). */
  private aimAtPointed(): void {
    const mode = this.mode;
    if (mode.kind !== 'target') return;
    const plan = this.pointedPlan(mode);
    this.host.preview.aim(arcShotOf(plan));
    if (!plan || !mode.range) return this.host.preview.show(null);
    const { trail, look } = previewAt(mode.unit.uid, mode.range, mode.trail, plan.target, plan.from);
    this.mode = { ...mode, trail };
    this.host.preview.show(look);
  }

  /** Ataca al señalado, moviendose antes si hace falta, como al tocarlo con la unidad elegida. */
  private async attackPointed(mode: TargetMode): Promise<void> {
    const plan = this.pointedPlan(mode);
    if (!plan) return this.select(mode.unit);
    this.setMode({ kind: 'idle' });
    if (await this.moveAndAttack(plan, mode.range, mode.trail)) this.select(mode.unit);
  }

  // ---- Acciones ----

  /**
   * Manda la accion y anima lo que ha pasado. false si no vale (y dice por que). Mientras contesta
   * quien lleva la partida (por la red, el servidor) no se atiende la entrada. Se anima con las piezas
   * como estaban antes (la partida ya va por despues: sin la unidad que cae, ni su pieza para su
   * disparo y su caida) y despues se ponen al dia.
   */
  private async perform(action: GameAction): Promise<boolean> {
    this.isBusy = true;
    this.isActing = true;
    const reply = await this.host.runner.act(action);
    if (!reply.ok) {
      this.isBusy = false;
      this.isActing = false;
      showToast(reply.notice);
      this.host.sounds.play('ui_error');
      return false;
    }
    this.host.publish();
    await this.host.events.play(reply.events);
    this.isBusy = false;
    this.isActing = false;
    this.host.refresh();
    const isOver = this.host.runner.session.result.status !== 'playing';
    if (isOver || this.isOthersDue) void this.runUntilInput();
    return true;
  }

  /** Hace la accion con la unidad y, si aun puede hacer algo, la deja elegida (con su barra al dia). */
  private async actThenSelect(unit: Unit, action: GameAction): Promise<void> {
    this.setMode({ kind: 'idle' });
    if (await this.perform(action)) this.select(unit);
  }

  /** Va a `to` por el camino trazado; si es un edificio ajeno y al llegar puede capturarlo, empieza. */
  private async moveTo({ unit, range, trail }: UnitMode, to: Pos, thenCapture: boolean): Promise<void> {
    if (!range) return;
    this.setMode({ kind: 'idle' });
    if (!(await this.perform({ kind: 'move', uid: unit.uid, to, path: pathFor(range, trail, to) }))) return;
    const moved = this.onBoardNow(unit);
    const canCapture = thenCapture && !!moved && availableActions(this.s, this.host.viewer, moved).includes('capture');
    if (moved && canCapture) return this.actThenSelect(moved, { kind: 'capture', uid: moved.uid });
    this.select(unit);
  }

  /**
   * «Ir alli»: le da la orden de varios turnos y el primer paso es ya, con este turno. Despues nada
   * queda elegido (dejarla, que se ha movido, es esperar: leavingMovedUnit).
   */
  private async travelTo(unit: Unit, goal: Pos): Promise<void> {
    this.setMode({ kind: 'idle' });
    if (!(await this.perform(travelOrder(unit, goal)))) return;
    showToast(t('travelSet'));
    this.host.sounds.play('travel_order', feet(unit.uid));
    await this.perform({ kind: 'gotoStep', uid: unit.uid });
  }

  /** Va a donde dice el plan (por el camino trazado, si lo hay) y ataca. false si algo no vale. */
  private async moveAndAttack(plan: AttackPlan, range: MoveRange | null, trail: readonly Pos[]): Promise<boolean> {
    const { attacker, from, target } = plan;
    const mustMove = !samePos(from, attacker) && range;
    if (mustMove && !(await this.perform({ kind: 'move', uid: attacker.uid, to: from, path: pathFor(range, trail, from) }))) return false;
    return this.perform({ kind: 'attack', uid: attacker.uid, target: target.uid });
  }

  // ---- Barra de acciones y compra ----

  private openBuy(building: Building): void {
    const options = buyOptions(this.s, building);
    const firstAffordable = options.findIndex((option) => option.affordable);
    this.setMode({ kind: 'buy', building, options, selected: Math.max(0, firstAffordable) });
  }

  /**
   * Lo que sale junto a lo elegido, si hay algo: sus fichas o su rueda, el aviso de elegir casilla
   * (bajar a un pasajero, la casilla de una orden) o la compra.
   */
  menu(): MenuView | null {
    const mode = this.mode;
    switch (mode.kind) {
      case 'unit':
        return this.unitMenu(mode);
      case 'target':
        return this.targetPrompt(mode);
      case 'unload': {
        const title = t('unloadPick').replace('{name}', nameOf(unitTypeOf(this.s, mode.passenger)));
        return { kind: 'prompt', title, items: [{ id: 'back', label: t('back') }], selected: 0, at: mode.unit };
      }
      case 'buy':
        return this.buyMenu(mode.building, mode.options, mode.selected);
      case 'group':
        return this.groupRadial(mode);
      case 'order':
        return { kind: 'prompt', title: t('orderPick'), items: [{ id: 'back', label: t('back') }], selected: 0, at: mode.units[0]! };
      case 'orderWheel':
        return this.wheelMenu(mode);
      case 'idle':
        return null;
      default:
        return mode satisfies never;
    }
  }

  /** La rueda si esta abierta; si no, el bocadillo, si hay algo que se pueda elegir (solo lo apagado no lo abre). */
  private unitMenu({ unit, chips, radial, selected }: UnitMode): MenuView | null {
    const choices = radial?.map(choiceOf) ?? chips;
    if (!choices.some(isEnabled)) return null;
    const title = nameOf(unitTypeOf(this.s, unit));
    const items = optionItems(this.s, unit, choices);
    return { kind: radial ? 'radial' : 'chips', title, items, selected, at: unit, avoid: this.markedTargets };
  }

  /** Elegir a quien atacar: el aviso en el bocadillo de la unidad, sin tapar a los enemigos a tiro. */
  private targetPrompt({ unit, pick, selected }: TargetMode): MenuView {
    const items = targetItems(targetEntries(pick));
    return { kind: 'prompt', title: t('targetPick'), items, selected, at: unit, avoid: this.markedTargets };
  }

  private groupRadial({ units, radial, selected }: GroupMode3D): MenuView | null {
    const [first] = units;
    if (!radial?.length || !first) return null;
    const title = `${t('pickedTitle')} · ${units.length}`;
    return { kind: 'radial', title, items: optionItems(this.s, first, radial.map(choiceOf)), selected, at: first };
  }

  private wheelMenu({ units, at, options, selected }: WheelMode): MenuView | null {
    const [first] = units;
    if (!first) return null;
    const title = `${t('pickedTitle')} · ${units.length}`;
    return { kind: 'radial', title, items: optionItems(this.s, first, options.map(choiceOf)), selected, at };
  }

  private buyMenu(building: Building, options: readonly BuyOption[], selected: number): MenuView {
    const { funds } = teamState(this.s, this.host.viewer);
    const items = options.map((option) => buyItem(this.s, this.host.viewer, option, funds));
    const title = nameOf(buildingTypeOf(this.s, building));
    // El dinero que tienes; la lista dice «Tienes» delante (game/BuyList.tsx).
    const subtitle = fmtNum(funds);
    return { kind: 'buy', title, subtitle, items, selected, at: building };
  }

  hoverMenu(index: number): void {
    const mode = this.mode;
    if (mode.kind !== 'unit' && mode.kind !== 'target' && mode.kind !== 'group' && mode.kind !== 'buy' && mode.kind !== 'orderWheel')
      return;
    this.setMode({ ...mode, selected: index });
  }

  pickMenu(index: number): void {
    if (this.isBusy) return;
    const mode = this.mode;
    if (mode.kind === 'unit') void this.pickOption([mode.unit], this.unitOptionAt(mode, index));
    if (mode.kind === 'target') void this.pickTargetEntry(mode, index);
    if (mode.kind === 'group') void this.pickOption(mode.units, mode.radial?.[index]);
    if (mode.kind === 'unload') this.select(mode.unit);
    if (mode.kind === 'order') this.choose(this.selection);
    if (mode.kind === 'buy') void this.pickBuy(mode.building, mode.options[index]);
    if (mode.kind === 'orderWheel') void this.pickWheel(mode, mode.options[index]);
  }

  /** La opcion `index` de la rueda abierta o del bocadillo (ninguna si esta apagada: no se elige). */
  private unitOptionAt({ radial, chips }: UnitMode, index: number): UnitOption | undefined {
    if (radial) return radial[index];
    const choice = chips[index];
    return choice && isEnabled(choice) ? choice.option : undefined;
  }

  /** Elegir la opcion señalada (Intro). */
  acceptMenu(): void {
    const mode = this.mode;
    if (mode.kind === 'unit' || mode.kind === 'target' || mode.kind === 'group' || mode.kind === 'buy' || mode.kind === 'orderWheel')
      this.pickMenu(mode.selected);
  }

  /** Una opcion (ficha o rueda) con estas unidades (una o un grupo). */
  private async pickOption(units: readonly Unit[], option: UnitOption | undefined): Promise<void> {
    const [first] = units;
    if (!option || !first) return;
    if (option === 'attack') return this.startPicking(first);
    if (option === 'unload') return this.startUnloading(first);
    if (option === 'squadRename') return this.openRename(units);
    if (option === 'squadSelect' && first.squad != null) return this.selectSquad(first.squad);
    if (option === 'pickSeveral') return this.startAdding(first);
    const order = ORDER_KINDS[option];
    if (order) return this.setMode({ kind: 'order', units: [...units], order });
    const action = optionAction(this.s, this.host.viewer, units, option);
    if (!action) return;
    if (units.length === 1) return this.actThenSelect(first, action);
    await this.performThenChoose(
      action,
      units.map((unit) => unit.uid),
    );
  }

  /** Desembarcar: el primer pasajero que puede bajar, y en que casillas. */
  private startUnloading(transport: Unit): void {
    const passenger = cargoUnits(this.s, transport).find((cargo) => unloadTiles(this.s, transport, cargo).length > 0);
    if (!passenger) return;
    this.setMode({ kind: 'unload', unit: transport, passenger, tiles: unloadTiles(this.s, transport, passenger) });
  }

  private async pickBuy(building: Building, option: BuyOption | undefined): Promise<void> {
    if (!option) return this.setMode({ kind: 'idle' });
    if (option.blocked) {
      this.host.sounds.play('buy_denied');
      return showToast(buyBlockedText(this.s, this.host.viewer, option.blocked));
    }
    this.setMode({ kind: 'idle' });
    // Suena con su suceso (`spawn`, eventSteps.ts), como las compras de la IA.
    await this.perform({ kind: 'buy', at: { x: building.x, y: building.y }, unitType: option.unitType.id });
  }

  /** La compra esta abierta: el teclado es suyo, como en la pausa (buyKeys.ts). */
  get isBuying(): boolean {
    return this.mode.kind === 'buy';
  }

  /** Las flechas en la compra: señalar la unidad de encima (-1) o la de debajo (+1), sin pasar de la primera ni de la ultima. */
  stepBuy(step: number): void {
    const mode = this.mode;
    if (mode.kind !== 'buy') return;
    const last = mode.options.length - 1;
    this.setMode({ ...mode, selected: Math.min(last, Math.max(0, mode.selected + step)) });
  }

  /**
   * Esc: un paso atras. Con una unidad elegida que se acaba de mover, deshace el movimiento; si no, la
   * suelta. false si no habia nada elegido (Esc abre entonces la pausa).
   */
  cancel(): boolean {
    if (this.isBusy || this.closeRadial()) return true;
    const mode = this.mode;
    if (mode.kind === 'idle') return false;
    if (mode.kind === 'unit' && lastUndoableMove(this.s)?.uid === mode.unit.uid)
      void this.actThenSelect(mode.unit, { kind: 'undoMove', uid: mode.unit.uid });
    else if (mode.kind === 'unload' || mode.kind === 'target') this.select(mode.unit);
    else if (mode.kind === 'order' || mode.kind === 'orderWheel') this.choose(this.selection);
    else this.setMode({ kind: 'idle' });
    return true;
  }

  // ---- La rueda y el clic derecho ----

  /**
   * Clic derecho o mantener pulsado en `pos`. Sobre una unidad propia: su rueda (la del grupo si es
   * del grupo elegido). En otra casilla, con algo elegido: la orden que tiene sentido alli
   * (orderForTile: atacar, capturar o defender).
   */
  context(pos: Pos): void {
    if (!this.isMyTurn) return;
    const own = unitAt(this.s, pos);
    const chosen = this.selectedUnits();
    if (own && isSelectable(this.host.viewer, own)) return this.openRadialOf(own, chosen);
    if (chosen.length && this.host.pulses) return this.openOrderWheel(chosen, pos);
    if (chosen.length) void this.giveOrderAt(chosen, orderForTile(this.s, this.host.viewer, pos), pos);
  }

  private openRadialOf(own: Unit, chosen: readonly Unit[]): void {
    if (chosen.length > 1 && chosen.includes(own)) return this.openGroupRadial(chosen);
    if (!chosen.includes(own)) this.chooseOwnUnit(own);
    const mode = this.mode;
    if (mode.kind !== 'unit' || mode.unit !== own) return;
    const touchOnly: UnitOption[] = this.host.touch ? ['pickSeveral'] : [];
    const radial = [...radialOptions(this.s, this.host.viewer, own), ...touchOnly];
    if (!radial.length) return;
    this.host.sounds.play('ui_open');
    this.setMode({ ...mode, radial, selected: 0 });
  }

  private openGroupRadial(units: readonly Unit[]): void {
    const radial = groupRadialOptions(this.s, this.host.viewer, units);
    if (!radial.length) return;
    this.host.sounds.play('ui_open');
    this.setMode({ kind: 'group', units: [...units], radial, selected: 0 });
  }

  /** [EXPERIMENTO] Pulsos: la rueda de lo que se puede mandar a esas unidades en `at`. */
  private openOrderWheel(units: readonly Unit[], at: Pos): void {
    const options = wheelOptions(this.s, this.host.viewer, units, at);
    if (!options.length) return void this.host.sounds.play('ui_error');
    this.host.sounds.play('ui_open');
    this.setMode({ kind: 'orderWheel', units: [...units], at: posOf(at), options, selected: 0 });
  }

  private async pickWheel({ units, at }: WheelMode, option: WheelOption | undefined): Promise<void> {
    if (!option) return;
    if (option !== 'goHere') return this.giveOrderAt(units, orderKindOf(option), at);
    this.setMode({ kind: 'idle' });
    for (const unit of units) await this.sendTo(unit, at);
    await this.arriveTravellers();
    this.choose(new Set(units.map((unit) => unit.uid)));
  }

  /** Ir alli: la orden de viaje si no llega ya (y su primer paso, si aun se mueve); si llega, lo hara al llegar. */
  private async sendTo(unit: Unit, at: Pos): Promise<void> {
    this.travelGoals.set(unit.uid, posOf(at));
    const order = travelOrder(unit, at);
    if (!isValidAction(this.s, this.host.viewer, order) || !(await this.perform(order))) return;
    const step: GameAction = { kind: 'gotoStep', uid: unit.uid };
    if (isValidAction(this.s, this.host.viewer, step)) await this.perform(step);
  }

  /**
   * [EXPERIMENTO] Pulsos: las mandadas ir alli cuyo viaje ha acabado al quedar el destino al alcance
   * hacen ese ultimo trozo (en la partida normal lo hace quien juega). Antes de acabar cada pulso.
   */
  async arriveTravellers(): Promise<void> {
    for (const [uid, goal] of [...this.travelGoals]) {
      const unit = this.s.units.find((candidate) => candidate.uid === uid);
      const arrival = unit ? arrivalOf(this.s, this.host.viewer, unit, goal) : ({ kind: 'done' } as const);
      if (arrival.kind === 'travelling') continue;
      this.travelGoals.delete(uid);
      if (arrival.kind === 'arrive') await this.perform(arrival.move);
    }
  }

  /** Cierra la rueda si estaba abierta (lo elegido sigue elegido). true si lo estaba. */
  private closeRadial(): boolean {
    const mode = this.mode;
    if ((mode.kind !== 'unit' && mode.kind !== 'group') || !mode.radial) return false;
    this.host.sounds.play('ui_close');
    this.setMode({ ...mode, radial: null, selected: 0 });
    return true;
  }

  /** Ctrl+Z: deshace el ultimo movimiento propio (tambien de una unidad que ya espero) y la vuelve a elegir. */
  undoLastMove(): void {
    const last = lastUndoableMove(this.s);
    const unit = last && this.s.units.find((candidate) => candidate.uid === last.uid);
    if (!unit || unit.team !== this.host.viewer || !this.isMyTurn) return;
    void this.actThenSelect(unit, { kind: 'undoMove', uid: unit.uid });
  }

  // ---- Elegir desde la interfaz ----

  /** Elegir una unidad por su uid (la bandeja, Tab). */
  focusUnit(uid: number): void {
    const unit = this.s.units.find((candidate) => candidate.uid === uid);
    if (unit && this.isMyTurn) void this.leavingMovedUnit(() => this.chooseOwnUnit(unit));
  }

  /** La siguiente unidad propia que aun puede moverse, despues de la elegida (null si no queda ninguna). */
  nextIdleUnit(): number | null {
    const idle = this.s.units.filter((unit) => unit.team === this.host.viewer && canMoveNow(unit));
    const chosen = 'unit' in this.mode ? this.mode.unit.uid : null;
    const current = idle.findIndex((unit) => unit.uid === chosen);
    return idle[(current + 1) % idle.length]?.uid ?? null;
  }

  // ---- Señalar ----

  /** La casilla señalada (raton encima): con una unidad elegida que aun se mueve, por donde iria y a donde llegaria. */
  hover(pos: Pos | null): void {
    const mode = this.mode;
    if (mode.kind === 'target' && !this.isBusy) return this.pointAtTile(mode, pos);
    if (mode.kind !== 'unit' || !pos || this.isBusy) return this.clearPreview();
    const plan = this.planAt(mode.unit, mode.range, pos);
    this.host.preview.aim(arcShotOf(plan));
    if (!mode.range) return this.host.preview.show(null);
    const { trail, look } = previewAt(mode.unit.uid, mode.range, mode.trail, pos, plan?.from ?? null);
    this.mode = { ...mode, trail };
    this.host.preview.show(look);
  }

  /** Sin camino, fantasma ni visor. */
  private clearPreview(): void {
    this.host.preview.show(null);
    this.host.preview.aim(null);
  }

  // ---- Marcas ----

  private setMode(mode: Mode): void {
    this.mode = mode;
    if (mode.kind === 'idle') this.isAdding = false;
    this.showMarks();
    this.host.refresh();
  }

  private showMarks(): void {
    const mode = this.mode;
    const { marks } = this.host;
    this.clearPreview();
    marks.showReach(this.reachTiles());
    marks.showAttackReach(mode.kind === 'unit' ? attackReachTiles(this.s, mode.unit, mode.range) : []);
    this.markedTargets = this.targetTiles();
    marks.showTargets(this.markedTargets);
    marks.select('unit' in mode ? mode.unit : 'building' in mode ? mode.building : null);
    marks.showGroup(mode.kind === 'group' || mode.kind === 'order' ? mode.units : []);
  }

  /** En azul: a donde llega la elegida, o donde se puede bajar al pasajero. */
  private reachTiles(): Pos[] {
    const mode = this.mode;
    if (mode.kind === 'unload') return mode.tiles;
    return mode.kind === 'unit' && mode.range ? reachableTiles(mode.range) : [];
  }

  /** En rojo: a quien puede atacar la elegida (o alguna del grupo) este turno; eligiendo a quien, esos. */
  private targetTiles(): Pos[] {
    const mode = this.mode;
    if (mode.kind === 'unit') return targetsInReach(this.s, mode.unit, mode.range);
    if (mode.kind === 'target') return [...mode.pick.targets];
    if (mode.kind !== 'group') return [];
    const targets = mode.units.flatMap((unit) => targetsInReach(this.s, unit, this.rangeOf(unit)));
    return [...new Set(targets)];
  }
}
