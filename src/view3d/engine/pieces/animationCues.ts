/**
 * Las señales de las animaciones de los modelos GLB: puntos con nombre de la vuelta de un clip (en tanto
 * por uno) en los que pasa algo que se puede seguir (el balancin del pozo que llega arriba). La copia
 * animada cuenta cuales cruza en cada fotograma (glbModels.ts) y el tablero las reenvia por su puerto
 * (ports/animationCues.ts). Cada copia empieza su reposo en otro momento y lo lleva a su ritmo, asi que
 * se cuentan al pasar la animacion por ahi, nunca con un reloj aparte: si no, lo que suena y lo que se ve
 * se separan. Una señal nueva es una entrada aqui (y lo que haga, en su sistema).
 */

/** Una señal de un clip: su nombre y en que punto de la vuelta esta (0-1). */
export interface CueMark {
  readonly cue: string;
  readonly at: number;
}

/** Las señales de cada clip de un modelo. */
export type ClipCues = Readonly<Record<string, readonly CueMark[]>>;

/**
 * Las señales de cada modelo (el tipo de su pieza: id de units.json o de buildings.json). El pozo de
 * petroleo (tools/art/ashfox/buildings/oil_<lado>/rig.ashfox, `idle` de 2,4 s): las llaves del balancin
 * lo dejan arriba a 0,6 s y abajo a 1,8 s.
 */
const ANIMATION_CUES: Readonly<Record<string, ClipCues>> = {
  Oil: {
    idle: [
      { cue: 'stroke_top', at: 0.25 },
      { cue: 'stroke_bottom', at: 0.75 },
    ],
  },
};

const NO_CUES: ClipCues = {};

export const cuesOf = (model: string): ClipCues => ANIMATION_CUES[model] ?? NO_CUES;

/** Si al ir de la fase `from` a la `to` (0-1; al dar la vuelta, `to` es menor) se pasa por `at`. */
function passes(from: number, to: number, at: number): boolean {
  return from <= to ? from < at && at <= to : at > from || at <= to;
}

/** Las señales de `marks` por las que se pasa al ir de la fase `from` a la `to`. */
export const crossedCues = (from: number, to: number, marks: readonly CueMark[]): string[] =>
  marks.filter((mark) => passes(from, to, mark.at)).map((mark) => mark.cue);
