/**
 * [CAMBIO] El suministro de la escaramuza de frente (docs/PLAN-FRENTE.md): en un sector cortado (uno
 * que no es tuyo o al que no se llega desde tu complejo de salida por sectores tuyos: `isCutOff`,
 * rules/sectors.ts) tus edificios no curan ni sacan unidades. Cortar el frente del rival es una
 * jugada en si. Lo lleva el modo `front` (MODE_RULE_MODULES, registry.ts).
 */
import type { Building, GameState, Unit } from '../model';
import { buildingAt } from '../rules/queries';
import { isCutOff } from '../rules/sectors';
import type { RuleModule } from './hooks';

declare module './hooks' {
  interface RuleModuleIds {
    sectorSupply: true;
  }
}

declare module '../model/actions' {
  interface ProductionBlocks {
    /** El edificio esta en un sector cortado. */
    cutOff: true;
  }
}

/** El edificio es de alguien y esta, para su dueño, en un sector cortado. */
const isBuildingCutOff = (s: GameState, building: Building): boolean => building.owner !== null && isCutOff(s, building.owner, building);

/** La unidad esta sobre un edificio suyo de un sector cortado: ese edificio no la cura. */
function onCutOffBuilding(s: GameState, unit: Unit): boolean {
  const building = buildingAt(s, unit);
  return building?.owner === unit.team && isBuildingCutOff(s, building);
}

export const SECTOR_SUPPLY: RuleModule = {
  id: 'sectorSupply',
  isOn: () => true,
  hooks: {
    healingBlocks: [{ id: 'sectorSupply', blocks: onCutOffBuilding }],
    productionBlocks: [{ id: 'cutOff', blocks: isBuildingCutOff }],
  },
};
