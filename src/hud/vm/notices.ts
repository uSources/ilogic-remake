/** Avisos que tapan la partida: «¡Rival encontrado!» y el cambio de persona en la misma pantalla. */

/**
 * «¡Rival encontrado!»: lo que enseña la carga de una partida que sale de «Buscar rival», en vez de la
 * barra sola (src/net/matchIntro.ts). Quien mira es siempre el azul; el rival, el rojo.
 */
export interface MatchIntroVM {
  /** Empieza quien mira (si no, el rival). */
  youStart: boolean;
  /** Lo que se juega, ya en texto: «20×20 · Desierto», «2 min por turno», «Niebla de guerra»… */
  chips: string[];
}

/**
 * Cambio de persona en la misma pantalla (varias personas por turnos): tapa la partida hasta que la
 * siguiente dice que esta lista, para que no vea lo de la anterior (view3d/systems/turn/hotSeat.ts).
 */
export interface HandoffVM {
  /** El equipo al que le toca, como se enseña (su numero contando desde 1). */
  team: number;
}

/**
 * El cartel que cruza la pantalla al cambiar el turno o acabar la partida (overlays/Notices.tsx,
 * `TurnBanner`; tablero 11 del lienzo «Todo en estilo C»).
 */
export interface TurnBannerVM {
  /** Lo pequeño de arriba, en oro: «Día 4». */
  eyebrow: string;
  /** Lo grande: «Tu turno», «Turno enemigo», «¡Victoria!». */
  title: string;
  /** Debajo, si lo hay: «El enemigo está pensando…». */
  note: string | null;
  /** El color de los bordes y del punto: azul (lo tuyo y lo aliado) o rojo (lo enemigo, la derrota). */
  tone: 'blue' | 'red';
  /** El clima de hoy, si ha cambiado: su icono, junto a lo grande. */
  weather: string | null;
}
