import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const CORE = join(__dirname, '../src/core');

/** El fichero al que lleva un import relativo (con .ts o su index.ts). */
function resolveImport(from: string, spec: string): string | null {
  const base = join(dirname(from), spec);
  for (const candidate of [`${base}.ts`, join(base, 'index.ts'), base])
    if (existsSync(candidate) && candidate.endsWith('.ts')) return candidate;
  return null;
}

/** Todos los ficheros del nucleo que carga `entry`, siguiendo sus imports (los de tipos no cargan nada). */
function loadedBy(entry: string): Set<string> {
  const seen = new Set<string>();
  const pending = [join(CORE, entry)];
  while (pending.length) {
    const file = pending.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+'(\.[^']+)'/gm)) {
      const target = resolveImport(file, match[1]!);
      if (target) pending.push(target);
    }
  }
  return new Set([...seen].map((file) => relative(CORE, file)));
}

const isAi = (file: string) => /^(ai\/|ai\.ts$|controllers\/|controllers\.ts$)/.test(file);

/** Una partida se juega, se repite o se lleva en un servidor sin cargar la IA (docs/ARQUITECTURA.md, capas). */
describe('capas: la IA es un jugador mas', () => {
  it.each(['session.ts', 'actions.ts', 'autopilot.ts', 'rules.ts'])('%s no carga nada de la IA', (entry) => {
    expect([...loadedBy(entry)].filter(isAi)).toEqual([]);
  });

  it('core/controllers.ts si la carga (para comprobar que la prueba mira de verdad)', () => {
    expect([...loadedBy('controllers.ts')].some(isAi)).toBe(true);
    expect(loadedBy('controllers.ts').has('ai.ts')).toBe(true);
  });
});

const sendsActions = (file: string) => /^(actions\/dispatch\.ts|session\.ts|session\/)/.test(file);

/** I1: quien decide solo propone; ni la IA ni autopilot/ cargan dispatch ni la sesion (ni de lejos). */
describe('capas: quien decide no manda', () => {
  it.each(['ai.ts', 'autopilot.ts', 'playerView.ts'])('%s no carga dispatch ni la sesion', (entry) => {
    expect([...loadedBy(entry)].filter(sendsActions)).toEqual([]);
  });

  it('core/controllers.ts si (es quien la hace jugar por la sesion)', () => {
    expect([...loadedBy('controllers.ts')].some(sendsActions)).toBe(true);
  });
});

const isNet = (file: string) => /^(net\/|net\.ts$)/.test(file);

/** La red (core/net) esta encima de todo: nada del nucleo la carga; ella si carga la sesion y la IA (los asientos de la IA juegan en el servidor). */
describe('capas: la red esta encima del nucleo', () => {
  it.each(['session.ts', 'actions.ts', 'autopilot.ts', 'rules.ts', 'ai.ts', 'controllers.ts', 'playerView.ts', 'save.ts'])(
    '%s no carga nada de la red',
    (entry) => {
      expect([...loadedBy(entry)].filter(isNet)).toEqual([]);
    },
  );

  it('core/net.ts carga la sesion y la IA (para comprobar que la prueba mira de verdad), y no cambia la partida a mano', () => {
    const loaded = loadedBy('net.ts');
    expect(loaded.has('session/gameSession.ts')).toBe(true);
    expect(loaded.has('ai.ts') || loaded.has('ai/turn.ts')).toBe(true);
    expect(loaded.has('actions/dispatch.ts')).toBe(true);
  });
});

const isWarAi = (file: string) => /^war\/(ai\/|runner\.ts$)/.test(file);
const changesTheWar = (file: string) => /^war\/(actions\/|steps\.ts$|state\.ts$|save\.ts$|runner\.ts$)/.test(file);

/** La guerra de la Conquista, igual que la partida: sus reglas no cargan su IA, y su IA solo propone (no manda ni cambia nada). */
describe('capas: la guerra', () => {
  it.each(['war/actions/dispatch.ts', 'war/state.ts', 'war/save.ts', 'war/view.ts'])('%s no carga la IA de la guerra', (entry) => {
    expect([...loadedBy(entry)].filter(isWarAi)).toEqual([]);
  });

  it('la IA de la guerra no carga nada que la cambie', () => {
    expect([...loadedBy('war/ai/plan.ts')].filter(changesTheWar)).toEqual([]);
  });

  it('quien juega por la IA si la carga, y manda con dispatchWar (para comprobar que la prueba mira de verdad)', () => {
    const loaded = loadedBy('war/runner.ts');
    expect(loaded.has('war/ai/plan.ts')).toBe(true);
    expect(loaded.has('war/actions/dispatch.ts')).toBe(true);
  });

  it('nada de la partida carga la guerra', () => {
    const isWar = (file: string) => /^(war\/|war\.ts$)/.test(file);
    for (const entry of ['session.ts', 'actions.ts', 'rules.ts', 'ai.ts', 'net.ts']) expect([...loadedBy(entry)].filter(isWar)).toEqual([]);
  });
});
