/**
 * La escena de combate en una partida: une el motor (engine/battle, la escena a pantalla partida) con la
 * interfaz (UIState.battle), el sonido, el terreno de cada unidad y la opcion del jugador; y la salta
 * con un clic, Enter, Espacio o Esc mientras se ve (esas teclas no llegan al tablero).
 */
import type { GameState, TeamId } from '../../core/model';
import { unitTypeOf } from '../../core/gameContent';
import type { SoundStage } from '../ports/stage';
import type { BattleFighter, BattleHudState } from '../ports/battle';
import { ui, type BattleVM } from '../../hud/store';
import { nameOf, settings, t, type BattleScenes } from '../../settings';
import { isFriendly, sideOf } from '../../ui/sides';
import { BattleView } from '../engine/battle/battleView';
import type { MatchScene } from '../engine/matchScene';
import type { GlbLibrary } from '../engine/pieces/glbModels';
import { pieceAt } from '../engine/terrain/pieces';
import type { BattleLookup } from '../systems/battle/battleScript';
import { CloseupCamera } from '../systems/battle/closeup';
import type { CameraPose } from '../ports/camera';
import { hitSound, shotSound, unitSounds } from '../systems/sound/soundCues';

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

/** Lo que lee la interfaz de como va la escena. */
function battleVM(state: BattleHudState): BattleVM {
  const sideVM = (fighter: BattleHudState['left']) => ({ name: fighter.name, tone: toneOf(fighter.side), life: fighter.life });
  const { hit } = state;
  const hitText = hit && (hit.critical ? `${t('critical')} −${hit.damage}` : `−${hit.damage}`);
  return {
    left: sideVM(state.left),
    right: sideVM(state.right),
    hit: hit && hitText ? { half: hit.half, text: hitText, critical: hit.critical, id: hit.id } : null,
  };
}

/** La escena de combate de esta partida, con su entrada para saltarla. */
export function startBattleScene(host: BattleSceneHost): BattleView {
  const motionOf = (unitType: string) => unitTypeOf(host.state(), { type: unitType }).motion;
  const view = new BattleView({
    world: host.scene.world,
    library: host.glbModels,
    hud: { show: (state) => ui.set({ battle: state && battleVM(state) }) },
    sounds: {
      shot: (unitType) => host.sounds.play(shotSound(unitType, motionOf(unitType))),
      hit: (unitType, damage) => host.sounds.play(hitSound(motionOf(unitType), damage)),
      fall: (unitType) => host.sounds.play(unitSounds(unitType, motionOf(unitType)).down),
    },
    terrainOf: (fighter) => pieceAt(host.state(), fighter.at ?? host.scene.board.tileOf(fighter.uid) ?? { x: 0, y: 0 }),
  });
  skipOnInput(view);
  return view;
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

/** La escena de combate de cerca: la camara de esta partida se acerca a las dos piezas, con las bandas y la viñeta. */
export function startCloseup(scene: MatchScene, strategyPose: () => CameraPose): CloseupCamera {
  return new CloseupCamera({
    spotOf: (uid) => {
      const piece = scene.board.pieceOf(uid);
      return piece ? { x: piece.object.position.x, y: piece.object.position.y, z: piece.object.position.z } : null;
    },
    strategyPose,
    override: (pose) => (scene.cinematicPose = pose),
    animate: (seconds, step) => scene.world.animate(seconds, step),
    frame: (on) => ui.set({ closeup: on }),
  });
}

/** Como se nombra y de que lado es cada uno en la escena, para quien mira. */
export const battleLookupOf = (state: () => GameState, viewer: () => TeamId): BattleLookup => ({
  sideOf: (team) => sideOf(state(), viewer(), team),
  nameOf: (unitType) => nameOf(unitTypeOf(state(), { type: unitType })),
});

/** Cuando sale la escena: la opcion del jugador, salvo con «Reducir el movimiento» (nunca). */
export const battleScenesNow = (): BattleScenes => (settings.reduceMotion ? 'never' : settings.battleScenes);
