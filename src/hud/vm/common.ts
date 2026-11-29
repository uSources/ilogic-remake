/** Tipos de la interfaz que usan varias partes (bocadillos junto a una casilla, datos con icono). */

export interface Anchor {
  /** Rectangulo de la casilla en pixeles CSS de la ventana. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Un dato con icono: clave de imagen, valor y texto al pasar el raton. */
export interface StatChipVM {
  icon: string;
  text: string;
  title: string;
}

/** Un tipo de unidad en Aprender: su retrato, nombre, precio y sus datos con icono. */
export interface UnitCardVM {
  id: string;
  icon: string;
  name: string;
  cost: string;
  stats: StatChipVM[];
  /** Su apodo («El Chulo») y quien es, en broma; null si no tiene. */
  lore: { nickname: string; text: string } | null;
}

/** Otra unidad nombrada en una ficha (contra quien es fuerte o debil): su retrato y su nombre. */
export interface UnitRefVM {
  id: string;
  icon: string;
  name: string;
}

/** Una cosa que sabe hacer: su nombre y, si hace falta, lo que hace. */
export interface UnitSkillVM {
  name: string;
  desc: string | null;
}

/**
 * La ficha de una unidad en Aprender: quien es (su apodo y su historia), sus datos, como ataca y se
 * mueve, lo que sabe hacer y contra quien es fuerte y debil. Cada lista, ya en frases.
 */
export interface UnitSheetVM extends UnitCardVM {
  /** Su tipo de movimiento: «Infantería», «Vehículos», «Aviones»... */
  kind: string;
  /** Si ataca (si no, no se dice contra quien es fuerte). */
  canAttack: boolean;
  attack: string[];
  moves: string[];
  skills: UnitSkillVM[];
  strong: UnitRefVM[];
  weak: UnitRefVM[];
}

/**
 * De que lado esta algo para quien mira la pantalla: lo suyo, de un aliado o de un enemigo (la
 * interfaz no sabe de numeros de equipo). Se pinta en azul lo suyo y lo aliado, en rojo lo enemigo.
 */
export type Side = 'own' | 'ally' | 'enemy';
/** El lado del dueño de algo que puede no tener dueño (un edificio). */
export type OwnerSide = Side | 'neutral';

/**
 * Un dato de los dos lados de una partida para quien mira: el suyo (su alianza) y el de sus rivales
 * (sus enemigos). Se lee con OWN y RIVALS, no con 0 y 1.
 */
export type BySide = readonly [own: number, rivals: number];
export const OWN = 0;
export const RIVALS = 1;
/** El puesto de un lado en un BySide. */
export type SideIndex = typeof OWN | typeof RIVALS;
