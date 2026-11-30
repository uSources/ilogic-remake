/** Forma de la ayuda ("Cómo se juega") y piezas para escribir sus frases en cada idioma. */
import type { BuildingType, MovementType, TerrainType, UnitType } from '../core/content';
import type { MatchSettings } from '../core/model';
import type { RuleModuleId } from '../core/rules';
import type { KeyLabels } from '../controls/keyNames';

export type { KeyLabels };

/** Un color del mapa y lo que quiere decir. */
export type MapColor = readonly [color: string, meaning: string];

/** Una fila de la tabla de controles. */
export type ControlRow = readonly [action: string, keyboard: string, pointerOrTouch: string];

/**
 * Las reglas que cuenta la ayuda, como datos (van en el estado de la interfaz): los ajustes (las
 * cifras) y los modulos de reglas que van (que frases salen). En una partida, los que lleva (con los
 * de su modo); en el menu, los del juego que van con esos ajustes. Y su contenido: las unidades que
 * enseña Aprender, y los terrenos, edificios y tipos de movimiento que nombra la ficha de cada una.
 */
export interface HelpRules {
  readonly settings: Readonly<MatchSettings>;
  readonly modules: readonly RuleModuleId[];
  readonly units: readonly UnitType[];
  readonly terrain: readonly TerrainType[];
  readonly buildings: readonly BuildingType[];
  readonly movements: readonly MovementType[];
}

/** Lo del contenido que cuenta la ayuda (GameContent, o lo que lleva una partida). */
export interface HelpCatalog {
  readonly units: { readonly list: readonly UnitType[] };
  readonly terrain: { readonly list: readonly TerrainType[] };
  readonly buildings: { readonly list: readonly BuildingType[] };
  readonly movements: { readonly list: readonly MovementType[] };
}

/** Lo que reciben las frases de la ayuda: los ajustes y si un modulo va (sale de HelpRules). */
export interface RuleFacts {
  readonly settings: Readonly<MatchSettings>;
  readonly on: (module: RuleModuleId) => boolean;
}

export interface HelpTexts {
  title: string;
  goalTitle: string;
  /** El objetivo sale asi: esta frase, luego las de `ruleLines` y al final `goalBasics`. */
  goalIntro: string;
  /** Frases que dependen de las reglas de la partida; "" si ese modulo no esta puesto (no sale). */
  ruleLines: (facts: RuleFacts) => string[];
  goalBasics: (keys: KeyLabels) => string[];
  colorsTitle: string;
  colors: (keys: KeyLabels) => MapColor[];
  controlsTitle: string;
  head: ControlRow;
  /** La tabla de controles con las teclas del jugador (`keys`: lo que pone en la tecla de cada orden). */
  controls: (keys: KeyLabels) => ControlRow[];
  unitsTitle: string;
  /** Debajo del nombre de cada tema de Aprender, lo que hay en el (en el orden de HELP_TOPICS). */
  topicNotes: Readonly<Record<HelpTopic, string>>;
  close: string;
}

/** Los temas de Aprender, en el orden de la lista. */
export const HELP_TOPICS = ['goal', 'colors', 'controls', 'units'] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];

/** 0.05 → 5 (las reglas guardan los porcentajes como fraccion). */
export const percent = (fraction: number): number => Math.round(fraction * 100);

/** Junta las frases que salen (las vacias son reglas que no estan activas). */
export const joinSentences = (...sentences: string[]): string => sentences.filter(Boolean).join(' ');
