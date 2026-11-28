/**
 * El menu de «Jugar en línea»: buscar rival (en vivo o por turnos, una entrada cada uno), crear sala,
 * entrar con el codigo o el enlace de una sala y «Mis partidas» (las
 * salas en las que este navegador tiene asiento, `net/onlineRooms`), cada una con como esta segun el
 * servidor (te toca, le toca a otro, buscando rival...: roomLines.ts), que se pregunta al abrir y cada
 * poco mientras se mira la lista (`OnlineScreens.rooms`, roomWatch.ts). Buscar, abrir «Crear
 * partida» y entrar en una sala lo hace el conjunto (onlineScreen.ts: `searchRival`, `enterRoom`, `joinRoom`).
 */
import { isSearchPace, PACE_RULES, type SearchPace } from '../../core/net';
import type { OnlineSearchVM, OnlineVM } from '../../hud/store';
import { forgetRoom, parseRoomLink, readOnlineRooms, type OnlineRoomEntry } from '../../net/onlineRooms';
import { t, type TextKey } from '../../settings';
import { FORGET_PREFIX, isSearching, ROOM_PREFIX, roomLines } from './roomLines';
import { paceTurnText, type OnlineScreens } from './shared';
import { Visits } from './visits';

const SEARCH_PREFIX = 'search-';

/** El foco de buscar rival con ese ritmo. */
const searchId = (pace: SearchPace): string => `${SEARCH_PREFIX}${pace}`;

/** Lo que tiene el foco al abrir el menu: buscar rival en vivo, lo primero que se viene a hacer. */
const FIRST_FOCUS = searchId('live');

/** Los ritmos, en el orden de la lista: en vivo (lo que mas se busca) y por turnos. */
const MENU_PACES: readonly SearchPace[] = ['live', 'daily'];

/** Lo que dice la entrada de cada ritmo: su nombre y de que va. */
const PACE_TEXT: Record<SearchPace, { title: TextKey; note: TextKey }> = {
  live: { title: 'onlineSearch', note: 'onlineSearchNoteLive' },
  daily: { title: 'onlinePaceDaily', note: 'onlineSearchNoteDaily' },
};

/** Buscar rival con ese ritmo: su nombre y, debajo, sus reglas, su mapa y su reloj. */
function searchOf(pace: SearchPace): OnlineSearchVM {
  const text = PACE_TEXT[pace];
  const size = PACE_RULES[pace].mapSize;
  const note = t(text.note).replace('{size}', `${size}×${size}`).replace('{time}', paceTurnText(pace));
  return { pace, id: searchId(pace), title: t(text.title), note };
}

/** La clase del cuadro del codigo: mientras tiene el foco, las teclas son suyas (se esta escribiendo). */
const CODE_INPUT_CLASS = 'on-code-input';

/** El elemento con el foco es el cuadro del codigo de la sala: se esta escribiendo. */
export const isTypingRoomCode = () => (document.activeElement as HTMLElement | null)?.classList.contains(CODE_INPUT_CLASS) === true;

export class MenuScreen {
  private codeText = '';
  private codeError: string | null = null;
  /** Cada vez que se abre o cierra la lista: lo que acaba despues de salir (cancelar una busqueda) ya no la toca. */
  private readonly visits = new Visits();

  constructor(private readonly screens: OnlineScreens) {}

  /** Pasa a esta pantalla, con el cuadro vacio, y pregunta como estan las salas. */
  open(): void {
    this.close();
    this.codeText = '';
    this.codeError = null;
    this.screens.show('menu', FIRST_FOCUS);
    this.screens.rooms.start(() => this.screens.publish());
  }

  /** Se deja de mirar la lista (a crear, a una sala o fuera): nada queda preguntando. */
  close(): void {
    this.visits.next();
    this.screens.rooms.stop();
  }

  /** Buscar rival (una entrada por ritmo), las salas (con lo que pide hacer algo arriba), el cuadro del codigo y si el servidor contesta. */
  vm(): Pick<OnlineVM, 'searches' | 'rooms' | 'code' | 'server'> {
    const rooms = roomLines(readOnlineRooms(), (code) => this.screens.rooms.lookOf(code), Date.now());
    const code = { text: this.codeText, error: this.codeError };
    return { searches: MENU_PACES.map(searchOf), rooms, code, server: this.screens.rooms.serverReach() };
  }

  /**
   * Las filas del foco, de arriba abajo como la lista: buscar rival con cada ritmo, crear sala, el
   * codigo y «Entrar», «Atrás» y cada sala de «Mis partidas» (entrar, si aun existe, y quitarla).
   */
  rows(): string[][] {
    const { searches, rooms } = this.vm();
    const roomRows = rooms.map((room) => [room.enterId, room.forgetId].filter((id): id is string => id !== null));
    return [...searches.map((search) => [search.id]), ['create'], ['codeText', 'codeGo'], ['back'], ...roomRows];
  }

  /** Lo que se ha escrito en el cuadro del codigo. */
  setText(text: string): void {
    this.codeText = text;
    this.codeError = null;
    this.screens.publish();
  }

  /** Lo que se ha pulsado, si es de esta pantalla (buscar con un ritmo, el codigo, una sala, quitarla): true si se ha atendido. */
  pick(focus: string): boolean {
    if (focus.startsWith(SEARCH_PREFIX)) this.search(focus.slice(SEARCH_PREFIX.length));
    else if (focus === 'codeGo') this.enterFromText();
    else if (focus === 'codeText') document.querySelector<HTMLInputElement>(`.${CODE_INPUT_CLASS}`)?.focus();
    else if (focus.startsWith(ROOM_PREFIX)) this.rejoin(focus.slice(ROOM_PREFIX.length));
    else if (focus.startsWith(FORGET_PREFIX)) this.forget(focus.slice(FORGET_PREFIX.length));
    else return false;
    return true;
  }

  /** Entra en la sala de lo escrito: un enlace de asiento entra con su ficha; un codigo o el enlace de la sala, pidiendo asiento. */
  enterFromText(): void {
    const link = parseRoomLink(this.codeText);
    if (!link) {
      this.codeError = t('onlineBadCode');
      return this.screens.publish();
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (link.token) this.screens.joinRoom(link.code, link.token);
    else this.screens.enterRoom(link.code);
  }

  private rejoin(code: string): void {
    const room = readOnlineRooms().find((candidate) => candidate.code === code);
    if (room) this.screens.joinRoom(room.code, room.token);
  }

  private search(pace: string): void {
    if (isSearchPace(pace)) this.screens.searchRival(pace);
  }

  /** Quita la sala de la lista; si es la propia busqueda de rival, antes la cancela (si llego un rival justo, se queda). */
  private forget(code: string): void {
    const entry = readOnlineRooms().find((candidate) => candidate.code === code);
    if (entry && isSearching(entry, this.screens.rooms.lookOf(code))) return void this.cancelSearch(entry);
    forgetRoom(code);
    this.forgotten(code);
  }

  private async cancelSearch(entry: OnlineRoomEntry): Promise<void> {
    const visit = this.visits.current();
    const cancelled = await this.screens.cancelSearch(entry);
    if (!this.visits.isCurrent(visit)) return;
    if (cancelled) return this.forgotten(entry.code);
    // Ha llegado un rival: lo que diga ahora el servidor.
    this.screens.rooms.forget(entry.code);
    this.screens.rooms.restart();
  }

  private forgotten(code: string): void {
    this.screens.rooms.forget(code);
    this.screens.focus = FIRST_FOCUS;
    this.screens.publish();
  }
}
