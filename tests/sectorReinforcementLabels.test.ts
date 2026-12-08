import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { newGameState } from '@core/gameState';
import { GAME_MODES } from '@core/modes';
import { blankMap } from '@core/mapGrid';
import { settingsWith } from '@core/matchSettings';
import type { GameState, TeamId } from '@core/model';
import { sectorUnitOf } from '@core/rules';
import { removeUnit } from '@core/rules/lifecycle';
import { endRound } from '@core/rules/round';
import { duel } from '@core/teams';
import { nameOf } from '../src/settings';
import { boardScene } from '../src/view3d/systems/board/boardScene';
import { BLANK_SEEDS } from './helpers';

/**
 * [CAMBIO] Lo que da cada sector, escrito encima de su corazon: en los de quien mira, cuando; en los
 * demas, solo cual. El mapa es el de tests/sectorReinforcements.test.ts: la salida del equipo 0 a la
 * izquierda, un Puesto del 1 en medio y otro del 0 a la derecha, cortado por el de en medio.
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

/** Lo que se lee encima del edificio de esa casilla, para `viewer`. */
const labelAt = (s: GameState, viewer: TeamId, x: number, y: number) =>
  boardScene(s, viewer).buildings.find((look) => look.pos.x === x && look.pos.y === y)?.reinforcement ?? null;

/** El nombre de la unidad que da el Puesto (el sector de en medio). */
const outpostUnit = (s: GameState): string => nameOf(s.content.units.byId[sectorUnitOf(s, s.complexes![1]!)!.unit]!);

describe('lo que da cada sector, encima de su corazon', () => {
  it('el de salida no da unidades; uno ajeno dice solo cual da; uno propio cortado, que no da nada', () => {
    const s = threeSectors();
    const unit = outpostUnit(s);
    expect(labelAt(s, 0, 1, 4)).toBeNull();
    expect(labelAt(s, 0, 4, 4)).toBe(unit);
    expect(labelAt(s, 0, 7, 4)).toContain(unit);
    expect(labelAt(s, 0, 7, 4)).toContain('cortado');
  });

  it('en uno propio: la que dio sigue en juego y, si cae, en cuantos dias llega otra', () => {
    const s = threeSectors();
    endRound(s);
    const given = s.complexes![1]!.reinforcement!;
    expect(labelAt(s, 1, 4, 4)).toContain('en juego');
    removeUnit(s, given.uid);
    expect(labelAt(s, 1, 4, 4)).toMatch(/en \d+ d$/);
  });
});
