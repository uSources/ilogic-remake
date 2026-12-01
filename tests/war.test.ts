import { describe, expect, it } from 'vitest';
import { readWarFile, validateWars, warUnitsContextOf, type WarsFile } from '@core/content';
import { defaultContent, defaultWarContent } from '@core/content/default';
import {
  advanceWar,
  battleAt,
  budgetOf,
  dispatchWar,
  findTeam,
  knownTerritories,
  newWar,
  nextWarAction,
  readWarSave,
  serializeWar,
  stepsThisTurn,
  suppliedTerritories,
  territoryIds,
  turnsTo,
  warActionProblem,
  warView,
  type FactionId,
  type WarAction,
  type WarState,
  type WarTeam,
} from '@core/war';
import type { Rng } from '@core/model';
import { pick, randomInt, seededRng } from '@core/util/random';
import { TextWar } from '../tools/war/textWar';

/**
 * La guerra del Cobre (wars.json) al empezar: azul (capital puerto; llanura, bosque, colinas) con
 * los equipos 1 Infanteria en puerto, 2 Blindados y 3 Reconocimiento en colinas; rojo (capital
 * fortaleza; pantano, meseta, dunas, costa) con 4 Infanteria en fortaleza, 5 Blindados en pantano y
 * 6 Artilleria en meseta; las guarniciones neutrales 7 en valle y 8 en paso. Los dos bandos los
 * juega «una persona» (los tests), salvo que se diga: asi `advanceWar` solo resuelve las batallas.
 */
function cobre(seed = 1, controllers: Record<FactionId, 'human' | 'ai'> = { azul: 'human', rojo: 'human' }): WarState {
  return newWar({ content: defaultWarContent(), world: 'cobre', seed, controllers });
}

function teamOf(war: WarState, id: number): WarTeam {
  const team = findTeam(war, id);
  if (!team) throw new Error(`no hay equipo ${id}`);
  return team;
}

function act(war: WarState, faction: FactionId, action: WarAction) {
  const result = dispatchWar(war, faction, action);
  if (!result.ok) throw new Error(`${action.kind} de ${faction}: ${result.reason}`);
  return result.events;
}

/** Los dos bandos dan sus ordenes por terminadas (el turno se resuelve). */
function endTurn(war: WarState) {
  return [...act(war, 'azul', { kind: 'endOrders' }), ...act(war, 'rojo', { kind: 'endOrders' })];
}

/** Lo que tiene que cumplir cualquier guerra despues de cualquier accion. */
function expectInvariants(war: WarState) {
  const ids = war.teams.map((team) => team.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.every((id) => id < war.nextTeamId)).toBe(true);
  expect(war.teams.every((team) => team.units.length > 0)).toBe(true);
  expect(war.teams.every((team) => team.order !== team.at)).toBe(true);
  expect(war.teams.every((team) => territoryIds(war).includes(team.at))).toBe(true);
  expect(Object.keys(war.owners).sort()).toEqual(territoryIds(war).sort());
  expect(war.phase === 'battles').toBe(war.battles.length > 0);
}

describe('guerra: contenido', () => {
  const units = warUnitsContextOf(defaultContent());
  const fileWith = (change: (file: WarsFile) => void): WarsFile => {
    const file = structuredClone(readWarFile());
    change(file);
    return file;
  };

  it('el de wars.json vale', () => {
    expect(validateWars(readWarFile(), units)).toEqual([]);
    expect(defaultWarContent().worlds.list.map((world) => world.id)).toContain('cobre');
  });

  it('explica lo que esta mal', () => {
    const errors = validateWars(
      fileWith((file) => {
        const [world] = file.worlds;
        if (!world) throw new Error('sin mundos');
        world.territories[0]?.neighbours.push('fortaleza');
        if (world.factions[0]) world.factions[0].capital = 'fortaleza';
        file.teamKinds[0]?.units.push('Dragon');
      }),
      units,
    );
    expect(errors.join('\n')).toMatch(/fortaleza/);
    expect(errors.join('\n')).toMatch(/Dragon/);
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
});

describe('guerra: suministro y movimiento', () => {
  it('lo unido a la capital, y nada sin ella', () => {
    const war = cobre();
    expect([...suppliedTerritories(war, 'azul')].sort()).toEqual(['bosque', 'colinas', 'llanura', 'puerto']);
    war.owners.puerto = 'rojo';
    expect(suppliedTerritories(war, 'azul').size).toBe(0);
  });

  it('en tren por lo suyo, a pie fuera, y se para al entrar en lo ajeno', () => {
    const war = cobre();
    act(war, 'azul', { kind: 'order', team: 1, to: 'valle' });
    expect(stepsThisTurn(war, teamOf(war, 1))).toEqual([
      { to: 'colinas', byTrain: true },
      { to: 'valle', byTrain: false },
    ]);
    expect(turnsTo(war, teamOf(war, 1), 'valle')).toBe(1);
    expect(turnsTo(war, teamOf(war, 1), 'fortaleza')).toBe(3);
  });

  it('dos enemigos que se cruzan se encuentran: el mas fuerte empuja', () => {
    const war = cobre();
    teamOf(war, 5).units.pop();
    act(war, 'azul', { kind: 'order', team: 2, to: 'pantano' });
    act(war, 'rojo', { kind: 'order', team: 5, to: 'colinas' });
    endTurn(war);
    expect(teamOf(war, 2).at).toBe('pantano');
    expect(teamOf(war, 5).at).toBe('pantano');
    expect(battleAt(war, 'pantano')?.teams.sort()).toEqual([2, 5]);
    expect(war.phase).toBe('battles');
  });

  it('quien entra donde hay un enemigo se para alli', () => {
    const war = cobre();
    teamOf(war, 5).at = 'colinas';
    act(war, 'azul', { kind: 'order', team: 1, to: 'valle' });
    endTurn(war);
    expect(teamOf(war, 1).at).toBe('colinas');
    expect(battleAt(war, 'colinas')?.teams).toContain(1);
  });

  it('lo ajeno sin nadie se toma, y se cobra al acabar el turno', () => {
    const war = cobre();
    war.teams = war.teams.filter((team) => team.id !== 7);
    act(war, 'azul', { kind: 'order', team: 2, to: 'valle' });
    const events = endTurn(war);
    expect(war.owners.valle).toBe('azul');
    expect(events).toContainEqual({ kind: 'territoryTaken', territory: 'valle', from: null, to: 'azul' });
    expect(war.turn).toBe(2);
    expect(budgetOf(war, 'azul')).toBe(10000 + 5000 + 3 * 2000 + 2500 - (800 + 1400 + 700));
  });
});

describe('guerra: acciones', () => {
  it('reclutar en la capital, con dinero', () => {
    const war = cobre();
    const [event] = act(war, 'azul', { kind: 'recruit', teamKind: 'reconocimiento' });
    expect(event).toMatchObject({ kind: 'recruited', at: 'puerto', price: 8000 });
    expect(budgetOf(war, 'azul')).toBe(2000);
    expect(warActionProblem(war, 'azul', { kind: 'recruit', teamKind: 'infanteria' })).toBe('noMoney');
    expect(warActionProblem(war, 'azul', { kind: 'recruit', teamKind: 'dragones' })).toBe('unknownTeamKind');
  });

  it('dice por que no vale', () => {
    const war = cobre();
    expect(warActionProblem(war, 'azul', JSON.parse('{"kind":"fly"}') as WarAction)).toBe('badAction');
    expect(warActionProblem(war, 'verde', { kind: 'endOrders' })).toBe('notAFaction');
    expect(warActionProblem(war, 'azul', { kind: 'order', team: 1, to: 'puerto' })).toBe('alreadyThere');
    expect(warActionProblem(war, 'azul', { kind: 'order', team: 4, to: 'colinas' })).toBe('notYourTeam');
    expect(warActionProblem(war, 'azul', { kind: 'order', team: 99, to: 'colinas' })).toBe('unknownTeam');
    expect(warActionProblem(war, 'azul', { kind: 'order', team: 1, to: 'atlantida' })).toBe('unknownTerritory');
    expect(warActionProblem(war, 'azul', { kind: 'cancelOrder', team: 1 })).toBe('noOrder');
    expect(warActionProblem(war, 'azul', { kind: 'resupply', team: 1 })).toBe('fullStrength');
    expect(warActionProblem(war, 'azul', { kind: 'scout', territory: 'puerto' })).toBe('yourTerritory');
    const outcome = { winner: 'azul', survivors: {} };
    expect(warActionProblem(war, 'azul', { kind: 'settleBattle', territory: 'valle', outcome })).toBe('notBattlesPhase');
    act(war, 'azul', { kind: 'endOrders' });
    expect(warActionProblem(war, 'azul', { kind: 'endOrders' })).toBe('alreadyReady');
  });

  it('reconocer cuesta y deja ver las unidades; la vista no ve mas', () => {
    const war = cobre();
    act(war, 'azul', { kind: 'scout', territory: 'meseta' });
    expect(budgetOf(war, 'azul')).toBe(10000 - war.content.rules.scoutPrice);
    expect(knownTerritories(war, 'azul').meseta?.teams[0]?.units).toHaveLength(3);
    expect(knownTerritories(war, 'azul').fortaleza).toBeUndefined();
    const view = warView(war, 'azul');
    expect(view.state.teams.every((team) => team.faction === 'azul')).toBe(true);
    expect(budgetOf(view.state, 'rojo')).toBe(0);
  });

  it('reabastecer deja el equipo entero, pagando lo que le falta', () => {
    const war = cobre();
    teamOf(war, 1).units = teamOf(war, 1).units.map((unit) => ({ ...unit, life: 50 }));
    act(war, 'azul', { kind: 'resupply', team: 1 });
    expect(teamOf(war, 1).units.every((unit) => unit.life === 100)).toBe(true);
    expect(budgetOf(war, 'azul')).toBe(10000 - 9000 / 2);
  });

  it('cerrar una batalla: lo que queda, quien se la queda y adonde se retira quien pierde', () => {
    const war = cobre();
    teamOf(war, 5).units.pop();
    act(war, 'azul', { kind: 'order', team: 2, to: 'pantano' });
    act(war, 'rojo', { kind: 'order', team: 5, to: 'colinas' });
    endTurn(war);
    const badOutcome = { winner: 'azul', survivors: { 2: [{ type: 'Artillery', life: 50 }] } };
    expect(warActionProblem(war, 'azul', { kind: 'settleBattle', territory: 'pantano', outcome: badOutcome })).toBe('badOutcome');
    const outcome = { winner: 'azul', survivors: { 2: [{ type: 'Tank', life: 60 }], 5: [{ type: 'Tank', life: 20 }] } };
    act(war, 'azul', { kind: 'settleBattle', territory: 'pantano', outcome });
    expect(war.owners.pantano).toBe('azul');
    expect(teamOf(war, 2)).toMatchObject({ at: 'pantano', wins: 1, units: [{ type: 'Tank', life: 60 }] });
    expect(teamOf(war, 5).at).toBe('meseta');
    expect(war.phase).toBe('orders');
    expect(war.turn).toBe(2);
    expectInvariants(war);
  });
});

/** Las ordenes de la IA de un bando en un turno, comprobando antes de mandarla que cada una vale. */
function playCheckedAiOrders(war: WarState, faction: FactionId) {
  for (let proposed = 0; proposed < 40; proposed++) {
    const action = nextWarAction(warView(war, faction));
    expect(warActionProblem(war, faction, action), `${faction} turno ${war.turn}: ${action.kind}`).toBeNull();
    act(war, faction, action);
    if (action.kind === 'endOrders') return;
  }
  throw new Error(`la IA de ${faction} no termina sus ordenes`);
}

describe('guerra: la IA', () => {
  it('una guerra de la IA contra si misma acaba', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const war = cobre(seed, { azul: 'ai', rojo: 'ai' });
      advanceWar(war, 40);
      expect(war.phase, `semilla ${seed}`).toBe('over');
      expect(war.winner).not.toBeNull();
    }
  });

  it('solo propone lo que vale, mirando su vista', () => {
    const war = cobre(3);
    for (let turn = 1; turn <= 40 && war.phase !== 'over'; turn++) {
      for (const faction of ['azul', 'rojo']) if (war.phase === 'orders') playCheckedAiOrders(war, faction);
      advanceWar(war);
      expectInvariants(war);
    }
    expect(war.phase).toBe('over');
  });

  it('con la misma vista, la misma orden', () => {
    const war = cobre(5);
    expect(nextWarAction(warView(war, 'rojo'))).toEqual(nextWarAction(warView(war, 'rojo')));
  });
});

describe('guerra: guardar', () => {
  it('lo guardado se lee igual y sigue igual', () => {
    const war = cobre(2, { azul: 'ai', rojo: 'ai' });
    advanceWar(war, 3);
    const json = serializeWar(war);
    const read = readWarSave(json, defaultWarContent());
    if (!read.ok) throw new Error(read.error);
    expect(serializeWar(read.war)).toBe(json);
    advanceWar(war, 6);
    advanceWar(read.war, 6);
    expect(serializeWar(read.war)).toBe(serializeWar(war));
  });

  it('dice por que no se puede leer', () => {
    const content = defaultWarContent();
    const saved = JSON.parse(serializeWar(cobre())) as Record<string, unknown>;
    const withChange = (change: Record<string, unknown>) => JSON.stringify({ ...saved, ...change });
    expect(readWarSave('{', content)).toEqual({ ok: false, error: 'notJson' });
    expect(readWarSave(withChange({ version: 0 }), content)).toEqual({ ok: false, error: 'badVersion' });
    expect(readWarSave(withChange({ world: 'marte' }), content)).toEqual({ ok: false, error: 'unknownWorld' });
    expect(readWarSave(withChange({ teams: [{ ...cobre().teams[0], at: 'atlantida' }] }), content)).toEqual({
      ok: false,
      error: 'badShape',
    });
    expect(readWarSave(withChange({ nextTeamId: 2 }), content)).toEqual({ ok: false, error: 'badShape' });
    const prototypeUnit = { ...cobre().teams[0], units: [{ type: 'constructor', life: 100 }] };
    expect(readWarSave(withChange({ teams: [prototypeUnit] }), content)).toEqual({ ok: false, error: 'badShape' });
  });
});

/** Una accion al azar (la manda un bando al azar): casi todas no valdran, y da igual (es lo que se prueba). */
function randomAction(war: WarState, rng: Rng): WarAction {
  const team = pick(war.teams, rng)?.id ?? 1;
  const territory = pick(territoryIds(war), rng) ?? 'puerto';
  const actions: WarAction[] = [
    { kind: 'recruit', teamKind: pick(war.content.teamKinds.list, rng)?.id ?? '' },
    { kind: 'order', team, to: territory },
    { kind: 'order', team, to: territory },
    { kind: 'cancelOrder', team },
    { kind: 'resupply', team },
    { kind: 'scout', territory },
    { kind: 'spy', territory },
    { kind: 'endOrders' },
  ];
  return actions[randomInt(rng, 0, actions.length - 1)] ?? { kind: 'endOrders' };
}

describe('guerra: invariantes', () => {
  it('con acciones al azar, la guerra sigue en orden', () => {
    const rng = seededRng(2013);
    const war = cobre(11);
    for (let step = 0; step < 1500 && war.phase !== 'over'; step++) {
      const faction = pick(['azul', 'rojo'], rng) ?? 'azul';
      dispatchWar(war, faction, randomAction(war, rng));
      advanceWar(war);
      expectInvariants(war);
    }
    expect(war.turn).toBeGreaterThan(5);
  });
});

describe('guerra por texto', () => {
  it('ordenes basicas y sin ver lo que hacen los demas', () => {
    const text = new TextWar({ seed: 1 });
    expect(text.run('status')).toMatch(/turno 1/);
    expect(text.run('map').split('\n')).toHaveLength(11);
    expect(text.run('teams')).toMatch(/Blindados/);
    expect(text.run('order 2 valle')).toMatch(/llega en 1 turno/);
    expect(text.run('order 4 valle')).toMatch(/^error: .*no es un equipo tuyo/);
    expect(text.run('recruit dragones')).toMatch(/^error: /);
    expect(text.run('nada')).toMatch(/^error: no conozco/);
    const end = text.run('end');
    expect(end).toMatch(/turno 2/);
    expect(end).not.toMatch(/rojo: el equipo/);
    expect(text.run('ai')).toMatch(/turno 3|gana/);
  });

  it('lo guardado con state se sigue con --load', () => {
    const text = new TextWar({ seed: 4 });
    text.run('ai');
    const again = new TextWar({ state: text.run('state') });
    expect(again.run('status')).toBe(text.run('status'));
  });
});
