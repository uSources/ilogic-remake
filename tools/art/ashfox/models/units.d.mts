// Los tipos de units.mjs que usan los tests (solo lo que leen).

/** Una boca del arma de un modelo: el hueso del que cuelga y su punto (unidades del modelo). */
export interface Muzzle {
  bone: string;
  at: readonly number[];
}

/** Un modelo de unidad: las bocas de su arma, en orden, si ataca. */
export interface UnitModel {
  muzzles?: readonly Muzzle[];
}

/** Los modelos de las unidades, por nombre de fichero (`tank_blue`, `tank_red`...). */
export declare const MODELS: Readonly<Record<string, UnitModel>>;

/** El nombre del nodo de cada boca del arma en el GLB, en orden (`muzzle`, `muzzle_2`...). */
export declare function muzzleNodeName(index: number): string;
