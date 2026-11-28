import type { Anchor, BySide } from './common';

/** Menus: emergente de la partida (unidad, compra, carga, pausa) y pantallas del menu principal. */

export interface MenuItemVM {
  id: string;
  label: string;
  /** Texto a la derecha (precio, tecla...). */
  hint?: string;
  /** La tecla que hace lo mismo, pequeña junto al titulo (en lo que sale de una casilla, ademas de `hint`). */
  key?: string;
  /** Clave de imagen del juego (sprite de unidad, icono de la interfaz). */
  icon?: string | null;
  /** Apagada: se ve, pero no se elige; el porque va en su nota (`hint`) o, en la compra, en `buy`. */
  disabled?: boolean;
  danger?: boolean;
  /** Linea de detalle que se muestra al pie cuando esta seleccionado. */
  detail?: string;
  /** En la compra: lo que se dice de la unidad ademas de su nombre (`label`) y su precio (`hint`). */
  buy?: BuyFactsVM;
}

/** Lo que dice la compra de una unidad: debajo de su nombre y, señalada, de que va y con cuanto te quedas. */
export interface BuyFactsVM {
  /** Debajo del nombre, si hace falta: lo que falta («faltan 2000»), por que no cabe en el ejercito o que te deja a 0. */
  note: string | null;
  /** De que va, una linea por cosa: lo que mueve, alcance y vision; contra que es fuerte; contra que es debil. */
  about: string[];
  /** Con cuanto dinero te quedas si la compras («Te quedan 1000»); si no se puede, lo que falta o por que. */
  balance: string;
}

export interface MenuVM {
  /** `chips`: las fichas junto a lo elegido; `radial`: su rueda (clic derecho); `prompt`: elegir una casilla. */
  kind: 'chips' | 'radial' | 'prompt' | 'game' | 'buy';
  title?: string;
  subtitle?: string;
  /** Lineas extra (objetivo de la mision) en el panel de pausa. */
  info?: string[];
  /** En la pausa: «Cómo va» la partida. */
  standing?: StandingVM;
  items: MenuItemVM[];
  selected: number;
  /** La casilla del tablero de la que sale (la que lo vuelve a montar al cambiar) y su recuadro en pantalla. */
  at: { x: number; y: number };
  anchor: Anchor;
  /** Lo que el bocadillo no tapa si puede: los enemigos a tiro, con sitio encima para la cifra que sube. */
  avoid?: Anchor[];
}

/**
 * «Cómo va» (la pausa): lo de la alianza de quien mira y lo de sus enemigos. Las unidades enemigas,
 * null si la niebla no deja saber cuantas son.
 */
export interface StandingVM {
  units: readonly [own: number, rivals: number | null];
  buildings: BySide;
  /** Lo que pagan sus edificios cada dia. */
  income: BySide;
}

/** Fila de la pantalla de opciones: un grupo, un nombre y botones de segmento. */
export interface OptionRowVM {
  id: string;
  group: string;
  label: string;
  choices: string[];
  index: number;
}

/** Fila de Opciones con una tecla que el jugador puede cambiar. */
export interface KeyRowVM {
  kind: 'key';
  id: string;
  group: string;
  label: string;
  /** La tecla de ahora, como se lee ("E", "Retroceso"). */
  value: string;
  /** Esperando a que pulse la tecla nueva. */
  capturing: boolean;
  /** Por que no valio la ultima tecla que pulso (null si valio o no ha pulsado). */
  notice: string | null;
}

/** Fila de Opciones que es un boton suelto (volver a las teclas de serie). */
export interface ActionRowVM {
  kind: 'action';
  id: string;
  group: string;
  label: string;
  text: string;
}

/** Fila de Opciones con el volumen de un canal: su boton de silencio y un deslizador. */
export interface VolumeRowVM {
  kind: 'volume';
  id: string;
  group: string;
  label: string;
  /** De 0 a `max`. */
  level: number;
  max: number;
  /** Callado (sin perder `level`). */
  muted: boolean;
  /** Como se lee: «80 %», o que esta callado. */
  text: string;
}

/** Las filas de la pantalla de opciones: botones de segmento, una tecla, un boton o un volumen. */
export type OptionsRowVM = ({ kind: 'choices' } & OptionRowVM) | KeyRowVM | ActionRowVM | VolumeRowVM;

/** Una pestaña de la pantalla de opciones: su titulo y sus filas (cada una con su `group`). */
export interface OptionsTabVM {
  id: string;
  title: string;
  rows: OptionsRowVM[];
}

/** La pantalla de opciones: las pestañas, la abierta y la fila elegida dentro de ella. */
export interface OptionsVM {
  tabs: OptionsTabVM[];
  tab: number;
  focus: number;
}

export type MarkVM = 'done' | 'open' | 'locked';

/** Lo que dice Inicio de tus partidas en linea (la nota de «En línea»): si te toca en alguna y cuantas hay en marcha. */
export interface OnlineCardVM {
  /** «¡Te toca en 2!», o null si no te toca en ninguna. */
  yourTurn: string | null;
  /** «3 en marcha» o, sin ninguna, de que va. */
  status: string;
}

/** Una entrada de la lista de Inicio: su nombre y, debajo, lo que hay detras (el dia de la guardada, por donde va la campaña). */
export interface HomeEntryVM {
  id: string;
  title: string;
  note: string;
  /** Pide jugar aunque no este elegida (te toca en una partida en linea): la nota se resalta. */
  urgent: boolean;
}

export interface HomeVM {
  focus: string;
  entries: HomeEntryVM[];
  credits: boolean;
}

export interface PresetVM {
  id: string;
  label: string;
  note: string;
}

export interface SetupVM {
  focus: string;
  preset: string;
  presets: PresetVM[];
  /** Opciones de "Personalizada", con botones de segmento. */
  groups: { title: string; rows: OptionRowVM[] }[];
  /** Quien juega el otro equipo: la IA u otra persona en esta pantalla. */
  rival: OptionRowVM;
  code: string;
  codeError: boolean;
  /** Codigo del mapa que se ve en la vista previa. */
  mapCode: string;
  thumb: string;
  mapInfo: string;
}

export interface CampaignItemVM {
  id: string;
  title: string;
  status: MarkVM;
  thumb: string;
  kind: string;
  best: number | null;
  /** Debajo del nombre: su objetivo y como esta («Base · hecha en 9 días», «Capturar · la siguiente»). */
  note: string;
}

/** Un asiento de una sala por la red, como se ve en el vestibulo. */
export interface OnlineSeatVM {
  seat: number;
  /** «Ejército azul» (el tuyo), «Ejército rojo» (el rival, en un duelo) o «Equipo 3». */
  team: string;
  /** Quien lo juega: «Tú», «Rival», «Persona» o «La IA». */
  who: string;
  /** Es el asiento de quien mira: se pinta en azul (los demas, en rojo). */
  isYou: boolean;
  /** «dentro», «sin entrar» o, buscando rival, «por llegar»; la IA, nada. */
  status: string | null;
  /** Si la persona esta dentro, aun no ha entrado, o es la IA. */
  presence: 'in' | 'out' | 'ai';
  /** El foco del boton de darlo a la IA, o null si no se puede (solo quien creo la sala, a una persona que no ha entrado, mientras se espera). */
  handToAiId: string | null;
}

/** En que esta una sala para quien la mira: le toca, le toca a otro, esperan a que entren, acabada, ya no existe, o no se sabe. */
export type OnlineRoomState = 'yourTurn' | 'theirTurn' | 'waiting' | 'ended' | 'gone' | 'unknown';

/** Una sala apuntada en «Mis partidas en línea». */
export interface OnlineRoomVM {
  code: string;
  state: OnlineRoomState;
  /** «Te toca», «Turno del equipo 2», «Esperando jugadores»... */
  title: string;
  /** «Día 4 · quedan 3 h · 2 equipos». */
  detail: string;
  /** El boton para entrar («Jugar» si le toca, «Ver» si juega otro o acabo, «Entrar» si espera), o null si la sala ya no existe. */
  enter: string | null;
  /** El foco del boton de entrar (null si no lo hay). */
  enterId: string | null;
  /** El de quitarla de la lista: «Quitar», o «Cancelar» si es la propia busqueda de rival (la cierra en el servidor); null si se esta jugando. */
  forget: string | null;
  /** El foco de la × (null si no la hay). */
  forgetId: string | null;
}

/** El vestibulo de una sala: el codigo y el enlace para invitar, quien hay y la conexion. */
export interface OnlineLobbyVM {
  /** «Tu sala» (quien la creo) o «Sala». */
  title: string;
  code: string;
  /** El enlace de la sala (quien lo abre se queda con un asiento libre). */
  link: string;
  /** Se puede invitar (la sala aun espera a alguien). */
  canInvite: boolean;
  /** El sistema sabe compartir (movil): se ofrece ademas de copiar. */
  canShare: boolean;
  /** Si es la propia busqueda de rival, aun esperando: su ritmo («En vivo · 2 min por turno»); se puede cancelar. Si no, null. */
  searching: string | null;
  /** Desde cuando se busca rival (ms, `Date.now()`; aunque se haya salido y vuelto): el reloj de «Buscando rival…». */
  searchingSince: number | null;
  seats: OnlineSeatVM[];
  /** El boton de dar un asiento a la IA: «Sustituir por IA», o «Jugar contra la IA» si se busca rival. */
  handToAiLabel: string;
  note: string;
  /** «Conectado», «Conectando…», «Sin conexión: reconectando…»... */
  connection: string;
  /** Como esta la conexion (el color de su punto). */
  linkState: 'connecting' | 'online' | 'reconnecting' | 'closed';
}

/** «Buscar rival»: lo que se buscara con el ritmo elegido y el enlace para buscar con el otro. */
export interface OnlineSearchVM {
  pace: string;
  /** El foco de su entrada (`search-live`, `search-daily`): elegirla busca rival con ese ritmo. */
  id: string;
  /** «Buscar rival», «Por turnos». */
  title: string;
  /** «Reglas normales, mapa de 20×20 al azar y 2 min por turno. Los dos conectados a la vez.» */
  note: string;
}

/** La pantalla de «Jugar en línea»: el menu (buscar rival, crear, entrar con el codigo y mis partidas), crear una partida o el vestibulo. */
export interface OnlineVM {
  mode: 'menu' | 'create' | 'lobby';
  focus: string;
  /** Buscar rival, una entrada por ritmo: en vivo y por turnos. */
  searches: OnlineSearchVM[];
  rooms: OnlineRoomVM[];
  /** El cuadro del codigo (o el enlace) de una sala, y por que no vale lo escrito. */
  code: { text: string; error: string | null };
  /** Crear partida: quien juega cada asiento, las reglas (ajustes y, en «Personalizada», sus opciones), los relojes y el mapa. */
  create: {
    seats: OptionRowVM[];
    /** Las reglas, como una fila mas: Normal, Rápida o Personalizada. */
    rules: OptionRowVM;
    /** Lo que da el ajuste elegido («Mapa 32×32, sin límite de días»). */
    presetNote: string;
    options: OptionRowVM[];
    timers: OptionRowVM[];
    thumb: string;
    mapInfo: string;
  };
  lobby: OnlineLobbyVM | null;
  /** Algo que ha fallado (se enseña arriba). */
  error: string | null;
  /** Esperando al servidor (crear, entrar). */
  busy: boolean;
  /** Si el servidor contesta (lo dice la ultima vuelta de «Mis partidas»), o null si aun no se sabe. */
  server: 'online' | 'offline' | null;
}

/** La conexion de una partida por la red, en la partida. */
export interface NetVM {
  status: 'online' | 'reconnecting' | 'offline';
  /** "Esperando al equipo 2…" mientras juega otro (null en el turno propio). */
  waiting: string | null;
}
