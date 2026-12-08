import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { newGameState } from '@core/gameState';
import { GAME_MODES } from '@core/modes';
import { blankMap } from '@core/mapGrid';
import { settingsWith } from '@core/matchSettings';
import type { GameState, TeamId } from '@core/model';
import { isRuleOn } from '@core/rules';
import { removeUnit } from '@core/rules/lifecycle';
import { endRound } from '@core/rules/round';
import { duel } from '@core/teams';
import { BLANK_SEEDS } from './helpers';

/**
 * [CAMBIO] Los refuerzos de los sectores del modo frente: un sector conectado da su unidad en cuanto
 * se toma y luego cada `every` dias, si ya no vive la anterior.
 */

/**
 * Un mapa llano de 9x9 con tres sectores en fila: el de salida del equipo 0 a la izquierda, un Puesto
 * del equipo 1 en medio y otro Puesto del equipo 0 a la derecha, cortado por el de en medio. Debajo
 * del de en medio, el de salida del equipo 1 (que lo deja conectado).
 */
function threeSectors(): GameState {
  const content = defaultContent();
  const s = newGameState({
    map: blankMap(9, content.plainTerrain.id),
    settings: settingsWith(content, GAME_MODES.front.fixedSettings),
    content,
    mode: 'front',
    teams: duel('human', 'ai'),
    seeds: BLANK_SEEDS,
  });
  s.buildings.push(
    { type: content.hq.id, owner: 0, x: 1, y: 4 },
    { type: 'Stronghold', owner: 1, x: 4, y: 4 },
    { type: 'Stronghold', owner: 0, x: 7, y: 4 },
    { type: content.hq.id, owner: 1, x: 4, y: 8 },
  );
  s.complexes = [
    { type: content.homeComplex.id, heart: { x: 1, y: 4 } },
    { type: 'Outpost', heart: { x: 4, y: 4 } },
    { type: 'Outpost', heart: { x: 7, y: 4 } },
    { type: content.homeComplex.id, heart: { x: 4, y: 8 } },
  ];
  return s;
}

const OUTPOST = 'Outpost';
const unitOfOutpost = (s: GameState) => s.content.complexes.byId[OUTPOST]!.gives.find((effect) => effect.kind === 'unit')!;
const unitsOf = (s: GameState, team: TeamId) => s.units.filter((unit) => unit.team === team);
const middle = (s: GameState) => s.complexes![1]!;
/** Acaba rondas hasta que pasan `days` dias. */
const passDays = (s: GameState, days: number) => {
  for (let day = 0; day < days; day++) endRound(s);
};

describe('refuerzos de los sectores', () => {
  it('el modo lo lleva', () => {
    expect(isRuleOn(threeSectors(), 'sectorReinforcements')).toBe(true);
  });

  it('un sector conectado da su unidad en cuanto es tuyo, junto al corazon y defendiendolo', () => {
    const s = threeSectors();
    const events = endRound(s);
    const [given] = unitsOf(s, 1);
    expect(unitsOf(s, 1)).toHaveLength(1);
    expect(given!.type).toBe(unitOfOutpost(s).unit);
    expect(Math.abs(given!.x - 4) + Math.abs(given!.y - 4)).toBeLessThanOrEqual(1);
    expect(given!.standingOrder).toEqual({ kind: 'defend', at: { x: 4, y: 4 } });
    expect(events).toContainEqual(expect.objectContaining({ kind: 'reinforcement', team: 1, uid: given!.uid }));
  });

  it('un sector cortado y el de salida no dan nada', () => {
    const s = threeSectors();
    passDays(s, 5);
    expect(unitsOf(s, 0)).toHaveLength(0);
  });

  it('mientras vive la que dio, no da otra', () => {
    const s = threeSectors();
    passDays(s, unitOfOutpost(s).every * 3);
    expect(unitsOf(s, 1)).toHaveLength(1);
  });

  it('si muere, espera sus dias para dar la siguiente', () => {
    const s = threeSectors();
    endRound(s);
    removeUnit(s, unitsOf(s, 1)[0]!.uid);
    passDays(s, unitOfOutpost(s).every - 1);
    expect(unitsOf(s, 1)).toHaveLength(0);
    endRound(s);
    expect(unitsOf(s, 1)).toHaveLength(1);
  });

  it('quien lo toma la tiene al momento, aunque el otro la acabe de recibir', () => {
    const s = threeSectors();
    endRound(s);
    s.buildings.find((building) => building.x === 4 && building.y === 4)!.owner = 0;
    endRound(s);
    // La del Puesto de en medio y, ya conectado, la del de la derecha.
    expect(unitsOf(s, 0)).toHaveLength(2);
    expect(middle(s).reinforcement?.team).toBe(0);
  });
});
