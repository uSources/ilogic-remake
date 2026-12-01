/**
 * La escena de combate en una partida: une el motor (engine/battle, la escena a pantalla partida sobre el tablero) con la
 * interfaz (UIState.battle), el sonido, el terreno de cada unidad y la opcion del jugador; y la salta
 * con un clic, Enter, Espacio o Esc mientras se ve (esas teclas no llegan al tablero).
 */
import type { Building, GameState, Pos, TeamId } from '../../core/model';
import { isOnBoard } from '../../core/mapGrid';
import { posKey, samePos } from '../../core/geom';
import type { BuildingLook } from '../systems/board/boardScene';
import type { BattleSetting } from '../engine/battle/battleStage';
import { pieceAt, type TerrainPiece, THEME_PIECES, TERRAIN_PIECES } from '../engine/terrain/pieces';
import { themeOf, unitTypeOf } from '../../core/gameContent';
import type { SoundStage } from '../ports/stage';
import type { BattleFighter, BattleHudState } from '../ports/battle';
import { ui, type BattleVM } from '../../hud/store';
import { nameOf, settings, t, type BattleScenes } from '../../settings';
import { MAX_LIFE } from '../../core/data';
import { isFriendly, sideOf } from '../../ui/sides';
import { BattleView } from '../engine/battle/battleView';
import type { MatchScene } from '../engine/matchScene';
import type { GlbLibrary } from '../engine/pieces/glbModels';
import type { BattleLookup } from '../systems/battle/battleScript';
import { hitSound, shotSound, stepSounds, surfaceOf, unitSounds } from '../systems/sound/soundCues';

/** Lo que se mira alrededor de cada unidad (casillas) para el fondo de su escenario. */
const NEARBY_REACH = 3;

/** Lo que suena cuando le llega algo desde arriba (como en el tablero, en los disparos en arco). */
const INCOMING_SOUND = 'shell_incoming';

/** Las teclas que saltan la escena (las demas no hacen nada mientras se ve). */
const SKIP_KEYS = new Set(['Enter', 'NumpadEnter', 'Space', 'Escape']);

/** Lo que necesita: la partida de ahora, quien mira, la escena del tablero, los modelos y el sonido. */
export interface BattleSceneHost {
  readonly state: () => GameState;
  readonly viewer: () => TeamId;
  readonly scene: MatchScene;
  readonly glbModels: GlbLibrary;
  readonly sounds: SoundStage;
}

const toneOf = (side: BattleFighter['side']): 'blue' | 'red' => (isFriendly(side) ? 'blue' : 'red');

const OWNER_TEXT = { own: 'battleOwn', ally: 'battleAlly', enemy: 'battleEnemy', neutral: 'battleEnemy' } as const;
/** Las barritas de vida de la escena, una por cada 10. */
const LIFE_SEGMENTS = 10;

/** De quien es y que hace en la escena («Tuyo · ataca»). */
const roleOf = (fighter: BattleHudState['left'], half: 'left' | 'right'): string =>
  `${t(OWNER_TEXT[fighter.side])} · ${t(half === 'left' ? 'battleAttacks' : 'battleReceives')}`;

const capitalized = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Lo que lee la interfaz de como va la escena. */
function battleVM(state: BattleHudState): BattleVM {
  const sideVM = (fighter: BattleHudState['left'], half: 'left' | 'right') => ({
    name: fighter.name,
    tone: toneOf(fighter.side),
    role: roleOf(fighter, half),
    life: fighter.life,
    segments: Array.from({ length: LIFE_SEGMENTS }, (_, index) => fighter.life > (index * MAX_LIFE) / LIFE_SEGMENTS),
  });
  const { hit } = state;
  const critical = hit?.critical ? { label: t('critical'), reason: capitalized(t(`critical_${hit.critical}`)) } : null;
  return {
    left: sideVM(state.left, 'left'),
    right: sideVM(state.right, 'right'),
    hit: hit && { half: hit.half, damage: `−${hit.damage}`, critical, id: hit.id },
  };
}

/** La escena de combate de esta partida, con su entrada para saltarla. */
export function startBattleScene(host: BattleSceneHost): BattleView {
  const motionOf = (unitType: string) => unitTypeOf(host.state(), { type: unitType }).motion;
  const tileOf = (fighter: BattleFighter) => fighter.at ?? host.scene.board.tileOf(fighter.uid) ?? { x: 0, y: 0 };
  const enterSounds = (fighter: BattleFighter) => {
    const motion = motionOf(fighter.unitType);
    return stepSounds(unitSounds(fighter.unitType, motion), motion, surfaceOf(host.state(), tileOf(fighter)));
  };
  const view = new BattleView({
    world: host.scene.world,
    library: host.glbModels,
    hud: { show: (state) => ui.set({ battle: state && battleVM(state) }) },
    sounds: {
      enter: (fighter) => enterSounds(fighter).forEach((sound) => host.sounds.play(sound)),
      shot: (unitType) => host.sounds.play(shotSound(unitType, motionOf(unitType))),
      hit: (unitType, damage) => host.sounds.play(hitSound(motionOf(unitType), damage)),
      fall: (unitType) => host.sounds.play(unitSounds(unitType, motionOf(unitType)).down),
      incoming: () => host.sounds.play(INCOMING_SOUND),
    },
    settingOf: (fighter) => settingOf(host.state(), host.viewer(), tileOf(fighter)),
    weather: () => host.state().weather?.kind ?? null,
  });
  skipOnInput(view);
  return view;
}

/** Donde pelea una unidad: el terreno de su casilla, el edificio de encima y los terrenos con decorado que tiene cerca. */
function settingOf(state: GameState, viewer: TeamId, pos: Pos): BattleSetting {
  const terrain = pieceAt(state, pos);
  const building = state.buildings.find((candidate) => samePos(candidate, pos));
  const around = squareAround(state, pos, NEARBY_REACH).map((tile) => pieceAt(state, tile));
  const nearby = [...new Set(around)].filter((piece) => piece !== terrain && piece.decor?.length);
  // Sin nada con decorado cerca (una llanura), al fondo, el bosque del tema: el horizonte no queda pelado.
  const backdrop = nearby.length ? nearby : [woodsOf(state)];
  return { terrain, building: building ? buildingLookOf(state, viewer, building) : null, nearby: backdrop };
}

function buildingLookOf(state: GameState, viewer: TeamId, building: Building): BuildingLook {
  const side = building.owner === null ? 'neutral' : sideOf(state, viewer, building.owner);
  return { key: posKey(building), type: building.type, pos: building, side, capture: null, isOccupied: false };
}

/** El bosque del tema de la partida. */
const woodsOf = (state: GameState): TerrainPiece => THEME_PIECES[themeOf(state).id]?.Woods ?? TERRAIN_PIECES.Woods!;

/** Las casillas del mapa a `reach` o menos (en cuadrado) de `pos`. */
function squareAround(state: GameState, pos: Pos, reach: number): Pos[] {
  const tiles: Pos[] = [];
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      const tile = { x: pos.x + dx, y: pos.y + dy };
      if (isOnBoard(state, tile)) tiles.push(tile);
    }
  }
  return tiles;
}

/** Un clic o una de SKIP_KEYS salta la escena; mientras se ve, la entrada no llega al tablero. */
function skipOnInput(view: BattleView): void {
  const swallow = (event: Event) => {
    if (!view.isShowing) return;
    event.stopPropagation();
    event.preventDefault();
    if (event instanceof KeyboardEvent && !SKIP_KEYS.has(event.code)) return;
    view.skip();
  };
  window.addEventListener('keydown', swallow, true);
  window.addEventListener('pointerdown', swallow, true);
}

/** Como se nombra, de que lado es, que arma lleva y si vuela cada uno en la escena, para quien mira. */
export function battleLookupOf(state: () => GameState, viewer: () => TeamId): BattleLookup {
  const typeOf = (unitType: string) => unitTypeOf(state(), { type: unitType });
  return {
    sideOf: (team) => sideOf(state(), viewer(), team),
    nameOf: (unitType) => nameOf(typeOf(unitType)),
    weaponOf: (unitType) => typeOf(unitType).attack?.weapon ?? null,
    fliesOf: (unitType) => typeOf(unitType).motion === 'fly',
  };
}

/** Cuando sale la escena: la opcion del jugador, salvo con «Reducir el movimiento» (nunca). */
export const battleScenesNow = (): BattleScenes => (settings.reduceMotion ? 'never' : settings.battleScenes);
