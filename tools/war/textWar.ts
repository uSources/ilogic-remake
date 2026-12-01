/**
 * La guerra de la Conquista por texto (fase 0 de docs/PLAN-CONQUISTA.md): las reglas de la guerra sin
 * graficos, para probarlas en segundos (la usan los agentes de IA y los tests). Cada orden es una
 * linea; la respuesta, texto. Juega el bando de la persona (el primero `human` de wars.json); los
 * demas, la IA, al terminar las ordenes. Mientras no hay batallas de verdad (fase 1), se resuelven a
 * los dados. Todo se manda con `dispatchWar`, como la pantalla.
 */
import { defaultWarContent } from '@core/content/default';
import {
  advanceWar,
  budgetOf,
  dispatchWar,
  findTeam,
  incomeOf,
  knownTerritories,
  newWar,
  nextWarAction,
  ownerOf,
  readWarSave,
  serializeWar,
  starsOf,
  strengthShareOf,
  teamKindOf,
  teamsOf,
  territoriesOf,
  territoryIds,
  territoryOf,
  turnsTo,
  upkeepOf,
  warView,
  worldOf,
  type FactionId,
  type Intel,
  type TerritoryId,
  type WarAction,
  type WarEvent,
  type WarState,
  type WarTeam,
} from '@core/war';

export interface TextWarOptions {
  seed?: number;
  /** Id del mundo de wars.json (si no, el primero). */
  world?: string;
  /** Guerra guardada (JSON, de `state`) en vez de una nueva. */
  state?: string;
}

/** Una orden mal escrita o que no vale: se cuenta como `error: ...` y la guerra sigue. */
class UsageError extends Error {}

interface TextCommand {
  names: readonly string[];
  run(war: TextWar, words: readonly string[]): string;
}

const PERCENT = 100;

export class TextWar {
  readonly war: WarState;
  /** El bando que se juega con las ordenes. */
  readonly me: FactionId;
  /** Lo que se le cuenta a la persona de lo que pasa (sin las ordenes ni los movimientos de los demas). */
  private readonly told: EventFilter;

  constructor(options: TextWarOptions = {}) {
    const content = defaultWarContent();
    this.war = options.state
      ? loadedWar(options.state)
      : newWar({ content, world: options.world ?? firstWorld(), seed: options.seed ?? 1 });
    this.me = this.war.factions.find((faction) => faction.controller === 'human')?.id ?? firstFaction(this.war);
    this.told = new EventFilter(this.war, this.me);
    advanceWar(this.war);
  }

  /** Una linea: su respuesta, o `error: ...` si no vale. */
  run(line: string): string {
    const [name = '', ...words] = line.trim().split(/\s+/);
    const command = COMMANDS.find((candidate) => candidate.names.includes(name.toLowerCase()));
    if (!command) return `error: no conozco «${name}» (help para la lista)`;
    try {
      return command.run(this, words);
    } catch (error) {
      if (error instanceof UsageError) return `error: ${error.message}`;
      throw error;
    }
  }

  /** Manda una accion del bando de la persona; si no vale, `problem` y la razon del nucleo. */
  perform(action: WarAction, problem: string): WarEvent[] {
    const result = dispatchWar(this.war, this.me, action);
    if (!result.ok) throw new UsageError(`${problem} (${result.reason})`);
    return result.events;
  }

  status(): string {
    const war = this.war;
    const head = war.phase === 'over' ? `guerra acabada: gana ${war.winner ?? 'nadie'}` : `turno ${war.turn} (${war.phase})`;
    return [
      `${worldOf(war).title.es}: ${head}`,
      ...war.factions.map((faction) => {
        const mine = faction.id === this.me ? ' (tu)' : '';
        const money =
          faction.id === this.me
            ? `, dinero ${budgetOf(war, faction.id)} (+${incomeOf(war, faction.id)} -${upkeepOf(war, faction.id)})`
            : '';
        return `${faction.id}${mine}: ${territoriesOf(war, faction.id).length} territorios${money}`;
      }),
    ].join('\n');
  }

  /** Cada territorio: de quien es, lo que da, con quien linda y lo que sabes de lo que hay. */
  map(): string {
    const known = knownTerritories(this.war, this.me);
    return territoryIds(this.war)
      .map((id) => {
        const territory = territoryOf(this.war, id);
        const owner = ownerOf(this.war, id) ?? 'neutral';
        const here = [
          ...teamsOf(this.war, this.me)
            .filter((team) => team.at === id)
            .map((team) => `tu ${team.id}`),
          ownerOf(this.war, id) === this.me && known[id]?.teams.length === 0 ? '' : intelText(known[id]),
        ];
        return `${id.padEnd(10)} ${owner.padEnd(7)} +${String(territory.income).padEnd(5)} -> ${territory.neighbours.join(', ').padEnd(40)} ${here.filter(Boolean).join('; ')}`;
      })
      .join('\n');
  }

  teams(): string {
    const own = teamsOf(this.war, this.me);
    if (own.length === 0) return '(ninguno)';
    return own.map((team) => teamLine(this.war, team)).join('\n');
  }

  /** La persona da sus ordenes por terminadas: juega la IA y, si hay, se resuelven las batallas. */
  end(): string {
    this.told.remember();
    const events = [...this.perform({ kind: 'endOrders' }, 'no puedes terminar ahora'), ...advanceWar(this.war)];
    return [...describeAll(this.war, this.told.seen(events)), this.status()].join('\n');
  }

  /** La IA da las ordenes de tu bando (las mismas que daria para el suyo) y terminas. */
  aiTurn(): string {
    if (this.war.phase === 'over') throw new UsageError('la guerra ya se ha acabado');
    const told: WarEvent[] = [];
    for (let action = this.nextAiAction(); action.kind !== 'endOrders'; action = this.nextAiAction()) {
      told.push(...this.perform(action, 'la IA ha propuesto algo que no vale'));
    }
    return [...describeAll(this.war, told), this.end()].join('\n');
  }

  private nextAiAction(): WarAction {
    return nextWarAction(warView(this.war, this.me));
  }

  ownTeam(word: string | undefined): WarTeam {
    const id = Number(word);
    const team = findTeam(this.war, id);
    if (!Number.isInteger(id) || !team || team.faction !== this.me)
      throw new UsageError(`«${word ?? ''}» no es un equipo tuyo (teams para verlos)`);
    return team;
  }

  territory(word: string | undefined): TerritoryId {
    const id = (word ?? '').toLowerCase();
    if (!territoryIds(this.war).includes(id))
      throw new UsageError(`«${word ?? ''}» no es un territorio (${territoryIds(this.war).join(', ')})`);
    return id;
  }
}

/**
 * Lo que sabe la persona de lo que pasa: lo de su bando, las batallas en las que esta, de quien es
 * cada territorio (se ve siempre) y como va el turno. [fase 0] La pantalla (fase 2) lo pedira al nucleo.
 */
class EventFilter {
  /** Sus equipos, tambien los que pierda por el camino. */
  private readonly ownTeams = new Set<number>();
  private readonly ownBattles = new Set<TerritoryId>();

  constructor(
    private readonly war: WarState,
    private readonly me: FactionId,
  ) {}

  remember(): void {
    for (const team of teamsOf(this.war, this.me)) this.ownTeams.add(team.id);
  }

  seen(events: readonly WarEvent[]): WarEvent[] {
    for (const event of events) {
      if (event.kind === 'recruited' && event.faction === this.me) this.ownTeams.add(event.team);
      if (event.kind === 'battleStarted' && event.teams.some((team) => this.ownTeams.has(team))) this.ownBattles.add(event.territory);
    }
    return events.filter((event) => this.tells(event));
  }

  private tells(event: WarEvent): boolean {
    switch (event.kind) {
      case 'recruited':
      case 'resupplied':
      case 'ordered':
      case 'orderCancelled':
      case 'scouted':
      case 'paid':
        return event.faction === this.me;
      case 'moved':
      case 'retreated':
      case 'teamLost':
        return this.ownTeams.has(event.team);
      case 'battleStarted':
      case 'battleSettled':
        return this.ownBattles.has(event.territory);
      case 'ready':
      case 'territoryTaken':
      case 'turnStarted':
      case 'warWon':
        return true;
      default:
        return event satisfies never;
    }
  }
}

function teamLine(war: WarState, team: WarTeam): string {
  const kind = team.kind === null ? 'guarnicion' : teamKindOf(war, team.kind).name.es;
  const units = team.units.map((unit) => `${unit.type} ${unit.life}`).join(', ');
  const strength = Math.round(strengthShareOf(war, team) * PERCENT);
  const stars = '*'.repeat(starsOf(war, team));
  const order = team.order === null ? 'sin orden' : `va a ${team.order} (llega en ${turnsText(turnsTo(war, team, team.order))})`;
  return `${String(team.id).padStart(3)} ${kind.padEnd(14)} en ${team.at.padEnd(10)} ${strength}% ${stars} ${order} [${units}]`;
}

const turnsText = (turns: number | null): string => (turns === null ? '? turnos' : turns === 1 ? '1 turno' : `${turns} turnos`);

function intelText(intel: Intel | undefined): string {
  if (!intel) return '';
  if (intel.teams.length === 0) return `nadie (${intel.level}, turno ${intel.turn})`;
  const teams = intel.teams.map((team) => `${team.faction ?? 'neutral'} ${team.kind ?? 'guarnicion'} x${team.size}`);
  return `${teams.join(', ')} (${intel.level}, turno ${intel.turn})`;
}

/** Un suceso en una linea. */
function describe(war: WarState, event: WarEvent): string {
  switch (event.kind) {
    case 'recruited':
      return `${event.faction} recluta ${event.teamKind} (equipo ${event.team}) en ${event.at} por ${event.price}`;
    case 'resupplied':
      return `${event.faction} reabastece el equipo ${event.team} por ${event.price}`;
    case 'ordered':
      return `${event.faction}: el equipo ${event.team} va a ${event.to}`;
    case 'orderCancelled':
      return `${event.faction}: el equipo ${event.team} se queda`;
    case 'scouted':
      return `${event.faction} mira ${event.territory} (${event.level}) por ${event.price}`;
    case 'ready':
      return `${event.faction} ha terminado sus ordenes`;
    case 'moved':
      return `equipo ${event.team}: ${event.from} -> ${event.to}${event.byTrain ? ' (tren)' : ''}`;
    case 'battleStarted':
      return `batalla en ${event.territory} (equipos ${event.teams.join(', ')})`;
    case 'battleSettled':
      return `batalla en ${event.territory}: gana ${event.winner ?? 'neutral'}`;
    case 'teamLost':
      return `equipo ${event.team} perdido`;
    case 'retreated':
      return `equipo ${event.team} se retira de ${event.from} a ${event.to}`;
    case 'territoryTaken':
      return `${territoryOf(war, event.territory).name.es}: de ${event.from ?? 'neutral'} a ${event.to ?? 'neutral'}`;
    case 'paid':
      return `${event.faction} cobra ${event.income} y paga ${event.upkeep}`;
    case 'turnStarted':
      return `--- turno ${event.turn} ---`;
    case 'warWon':
      return `¡${event.faction} gana la guerra!`;
    default:
      return event satisfies never;
  }
}

const describeAll = (war: WarState, events: readonly WarEvent[]): string[] => events.map((event) => describe(war, event));

function loadedWar(json: string): WarState {
  const read = readWarSave(json, defaultWarContent());
  if (!read.ok) throw new Error(`Guerra guardada no valida (${read.error})`);
  return read.war;
}

const firstWorld = (): string => defaultWarContent().worlds.list[0]?.id ?? '';

function firstFaction(war: WarState): FactionId {
  const first = war.factions[0];
  if (!first) throw new Error('La guerra no tiene bandos');
  return first.id;
}

function recruit(war: TextWar, kind: string | undefined): string {
  const kinds = war.war.content.teamKinds.list;
  if (kind === undefined)
    return kinds.map((entry) => `${entry.id.padEnd(15)} ${entry.price} (+${entry.upkeep}/turno): ${entry.units.join(', ')}`).join('\n');
  const [event] = war.perform({ kind: 'recruit', teamKind: kind.toLowerCase() }, `no puedes reclutar «${kind}»`);
  return event ? describe(war.war, event) : 'ok';
}

function order(war: TextWar, words: readonly string[]): string {
  const team = war.ownTeam(words[0]);
  const to = war.territory(words[1]);
  war.perform({ kind: 'order', team: team.id, to }, `el equipo ${team.id} no puede ir a ${to}`);
  return `el equipo ${team.id} va a ${to}: llega en ${turnsText(turnsTo(war.war, team, to))}`;
}

const COMMANDS: readonly TextCommand[] = [
  { names: ['', '#'], run: () => '' },
  { names: ['help', 'ayuda'], run: () => HELP },
  { names: ['status', 'estado'], run: (war) => war.status() },
  { names: ['map', 'mapa'], run: (war) => war.map() },
  { names: ['teams', 'equipos'], run: (war) => war.teams() },
  { names: ['recruit', 'reclutar'], run: (war, words) => recruit(war, words[0]) },
  { names: ['order', 'ordenar', 'move', 'mover'], run: order },
  {
    names: ['cancel', 'cancelar'],
    run: (war, words) =>
      describeAll(war.war, war.perform({ kind: 'cancelOrder', team: war.ownTeam(words[0]).id }, 'no tiene orden')).join('\n'),
  },
  {
    names: ['resupply', 'reabastecer'],
    run: (war, words) =>
      describeAll(war.war, war.perform({ kind: 'resupply', team: war.ownTeam(words[0]).id }, 'no se puede reabastecer')).join('\n'),
  },
  {
    names: ['scout', 'reconocer'],
    run: (war, words) =>
      describeAll(war.war, war.perform({ kind: 'scout', territory: war.territory(words[0]) }, 'no se puede reconocer')).join('\n'),
  },
  {
    names: ['spy', 'espiar'],
    run: (war, words) =>
      describeAll(war.war, war.perform({ kind: 'spy', territory: war.territory(words[0]) }, 'no se puede espiar')).join('\n'),
  },
  { names: ['end', 'fin'], run: (war) => war.end() },
  { names: ['ai', 'ia'], run: (war) => war.aiTurn() },
  { names: ['state'], run: (war) => serializeWar(war.war) },
];

const HELP = `Ordenes (los territorios por su id: puerto, valle...; los equipos por su numero):
  status                   turno, territorios y tu dinero
  map                      territorios: de quien son, lo que dan, con quien lindan y lo que sabes de ellos
  teams                    tus equipos: donde estan, su fuerza, sus estrellas y su orden
  recruit [tipo]           reclutar en tu capital (sin tipo, la lista con precios)
  order <equipo> <terr.>   mandar un equipo a un territorio (moverse o atacar)
  cancel <equipo>          quitarle la orden
  resupply <equipo>        reabastecerlo (en lo unido a tu capital)
  scout <territorio>       reconocerlo (pagando): todas sus unidades
  spy <territorio>         espiarlo (pagando): ademas, su veterania y adonde van
  end                      terminar tus ordenes: juega la IA, todo se mueve y se resuelven las batallas (a los dados, hasta la fase 1)
  ai                       la IA da tus ordenes y terminas
  state                    la guerra en JSON (para guardarla y seguir con --load)
Tambien en español: estado, mapa, equipos, reclutar, ordenar (o mover), cancelar, reabastecer, reconocer, espiar, fin, ia.`;
