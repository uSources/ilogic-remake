/**
 * Datos que enseña la interfaz HTML durante la partida (fichas, prevision de combate, minimapa),
 * calculados a partir del estado. Sin efectos: la partida 3D los publica en el store (view3d/systems/hud/hudBridge.ts).
 *
 * Van por panel en ui/models/ (con los tipos de hud/vm/ del mismo nombre) y se reexportan aqui:
 * las escenas y los tests los siguen importando de '../ui/hudModels'.
 */

export { standingOrderLabel } from './models/army';
export { forecastVM } from './models/combat';
export { buyBlockedText, dayInfoVM, economyVM } from './models/economy';
export { armyChartVM, endScoreVM, endStatsVM } from './models/end';
export { hitOn, strongAgainst, weakAgainst } from './models/matchups';
export { minimapVM } from './models/minimap';
export { buildingShare, standingVM } from './models/standing';
export { abilitiesVM, abilityVM, captureHintText, chosenUnitVM, tileVM, unitStatChips, unitStatsText } from './models/tile';
export { purchasableUnits, unitCatalog } from './models/unitCatalog';
export { unitSheet } from './models/unitSheet';
export { endBanner, turnBanner } from './models/turnBanner';
export { clockText, HURRY_SECONDS, secondsLeftOf, turnClockVM, type ClockedTurn } from './models/turnClock';
export { weatherEffectsText, weatherVM } from './models/weather';
