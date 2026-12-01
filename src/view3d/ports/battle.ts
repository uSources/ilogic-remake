/**
 * La escena de combate: al atacar, la pantalla se parte en dos y cada unidad sale en grande sobre su
 * terreno, una figura por cada 10 de vida; disparan por turnos y caen las figuras que pierden vida.
 * El guion (quien sale a cada lado, los golpes, cuantas figuras caen) lo decide systems/battle; lo
 * dibuja el motor (engine/battle) por este puerto.
 */
import type { SoundName } from '../../audio/sounds';
import type { CriticalKind, Pos } from '../../core/model';
import type { OwnerSide } from '../../ui/sides';

/** De que lado de la pantalla: el atacante, a la izquierda; quien recibe, a la derecha. */
export type BattleHalf = 'left' | 'right';

/** Una de las dos unidades de la escena. */
export interface BattleFighter {
  readonly uid: number;
  /** La clase de unidad (id de units.json): su modelo. */
  readonly unitType: string;
  /** Su color para quien mira (azul lo suyo y lo aliado, rojo lo enemigo). */
  readonly side: OwnerSide;
  /** Su nombre, como se enseña («Tanque»). */
  readonly name: string;
  /** La casilla en la que esta: su terreno y el suelo que pisa al entrar. */
  readonly at: Pos;
  readonly lifeBefore: number;
  /** Las figuras con las que empieza (una por cada 10 de vida o lo que quede). */
  readonly figures: number;
  /** El arma que lleva (id de units.json, `attack.weapon`; null si no ataca): como se ven sus disparos. */
  readonly weapon: string | null;
  /** Si vuela: se filma alta y desde abajo, con el cielo detras. */
  readonly flies: boolean;
  readonly sounds: FighterSounds;
}

/** Lo que suena de una de las dos (systems/sound/soundCues.ts): al entrar (sus pasos por su suelo, o su motor), al disparar y al caer. */
export interface FighterSounds {
  readonly enter: readonly SoundName[];
  readonly shot: SoundName;
  readonly fall: SoundName;
}

/** Un golpe de un lado al otro: cuanto quita, a quien deja con cuanto y cuantas figuras le quedan. */
export interface BattleBlow {
  /** Quien dispara. */
  readonly from: BattleHalf;
  readonly damage: number;
  readonly lifeBefore: number;
  readonly lifeAfter: number;
  /** Las figuras que le quedan a quien lo recibe. */
  readonly figuresAfter: number;
  /** Si fue critico (regla de los criticos), por que: sale «¡Crítico!» y pega mas fuerte. */
  readonly critical: CriticalKind | null;
  /** Lo que suena al llegar: el golpe segun a quien le da o, si no le hace nada, el disparo que falla. */
  readonly hitSound: SoundName;
}

/** La escena entera: las dos unidades y los golpes en orden (el ataque y, si lo hay, el contraataque). */
export interface BattleScript {
  readonly left: BattleFighter;
  readonly right: BattleFighter;
  readonly blows: readonly BattleBlow[];
}

/** Lo que el motor sabe hacer con una escena: ponerla y esperar a que acabe (o a que la salten). */
export interface BattleStage {
  play(script: BattleScript): Promise<void>;
}

/** Lo que se lee encima de la escena (la interfaz HTML): el nombre y la vida de cada uno, y el ultimo golpe. */
export interface BattleHudFighter {
  readonly name: string;
  readonly side: OwnerSide;
  readonly life: number;
}

export interface BattleHudState {
  readonly left: BattleHudFighter;
  readonly right: BattleHudFighter;
  /** El daño que acaba de recibir uno de los dos («−45», en oro si es critico); null antes del primero. */
  readonly hit: { readonly half: BattleHalf; readonly damage: number; readonly critical: CriticalKind | null; readonly id: number } | null;
}

/** La interfaz de la escena: la enseña (o la quita, con null) cada vez que cambia algo. */
export interface BattleHud {
  show(state: BattleHudState | null): void;
}

/** Lo que suena en la escena: los sonidos que ya trae el guion (y el arma), por su nombre. */
export interface BattleSounds {
  play(sound: SoundName): void;
}
