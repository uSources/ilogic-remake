import { describe, expect, it } from 'vitest';
import { defaultContent } from '@core/content/default';
import { entryOf } from '@core/content';
import { settingsWith } from '@core/matchSettings';
import { helpRulesForSettingsOnly } from '../src/hud/helpText';
import { ui } from '../src/hud/store';
import { helpPanel } from '../src/menu/helpPanel';
import { purchasableUnits, unitSheet } from '../src/ui/hudModels';
import type { HelpRules } from '../src/i18n/help';

const content = defaultContent();
const rules = helpRulesForSettingsOnly(settingsWith(content), content);
const sheetOf = (id: string, given: HelpRules = rules) => unitSheet(given, entryOf(content.units, id, 'unidad'));
const without = (module: string): HelpRules => ({ ...rules, modules: rules.modules.filter((id) => id !== module) });

describe('la ficha de cada unidad (Aprender, «Unidades»)', () => {
  it('cuenta quien es: su apodo, su historia, su precio y su tipo de movimiento', () => {
    const jeep = sheetOf('Car');
    expect(jeep.lore?.nickname).toBe('El Chulo');
    expect(jeep.lore?.text).toMatch(/ligar/);
    expect(jeep.cost).toBe('4000');
    expect(jeep.kind).toBe('Vehículos');
  });

  it('los tipos de movimiento salen del contenido que cuenta la ayuda (el de la partida, con una mision que los cambie)', () => {
    const renamed = rules.movements.map((type) => (type.id === 'vehicle' ? { ...type, name: { es: 'Ruedas', en: 'Wheels' } } : type));
    expect(sheetOf('Car', { ...rules, movements: renamed }).kind).toBe('Ruedas');
  });

  it('como ataca: hasta donde, si puede moverse y disparar y a que tipos; o que no ataca', () => {
    expect(sheetOf('Artillery').attack).toEqual([
      'Dispara de 3 a 5 casillas',
      'Si se mueve, ese turno ya no dispara',
      expect.stringMatching(/^Puede atacar a: /),
    ]);
    expect(sheetOf('Soldier').attack[0]).toBe('Dispara a la casilla de al lado');
    expect(sheetOf('Antiair').attack[2]).toMatch(/Aviones/);
    expect(sheetOf('Transport').attack).toEqual(['No ataca']);
    expect(sheetOf('Transport').canAttack).toBe(false);
  });

  it('como se mueve: los terrenos que le cuestan mas solo con su regla, y el mando solo con la suya', () => {
    const tank = sheetOf('Tank');
    expect(tank.moves).toContain('Mueve 5 casillas por turno');
    expect(tank.moves.join('\n')).toMatch(/No pasa por: .*Agua/);
    expect(tank.moves.join('\n')).toMatch(/Le cuesta más: Bosque \(2\)/);
    expect(tank.moves.join('\n')).toMatch(/Puntos de mando que ocupa: 4/);
    expect(sheetOf('Tank', without('terrainCost')).moves.join('\n')).not.toMatch(/Le cuesta más/);
    expect(sheetOf('Tank', without('commandPoints')).moves.join('\n')).not.toMatch(/mando/);
    expect(sheetOf('Fighter').moves.join('\n')).not.toMatch(/No pasa por/);
  });

  it('lo que sabe hacer: capturar, llevar a otras, reparar y donde se compra y se cura', () => {
    const names = (id: string) => sheetOf(id).skills.map((skill) => skill.name);
    expect(names('Soldier')).toContain('Captura edificios');
    expect(names('Tank')).not.toContain('Captura edificios');
    expect(sheetOf('Transport').skills.find((skill) => skill.name.startsWith('Lleva a'))?.desc).toMatch(/Soldado/);
    expect(names('Supplier')).toContain('Repara a las de su lado');
    expect(sheetOf('Fighter').skills.find((skill) => skill.name === 'Se compra en')?.desc).toBe('Aeropuerto');
  });

  it('contra quien es fuerte y de quien se cuida, sin ella misma y como mucho tres', () => {
    const tank = sheetOf('Tank');
    for (const list of [tank.strong, tank.weak]) {
      expect(list.length).toBeLessThanOrEqual(3);
      expect(list.map((unit) => unit.id)).not.toContain('Tank');
    }
    expect(sheetOf('Antiair').strong.map((unit) => unit.id)).toEqual(expect.arrayContaining(['Fighter']));
  });
});

describe('las teclas de «Unidades» en Aprender', () => {
  const ids = purchasableUnits(content.units.list).map((unitType) => unitType.id);
  const press = (dx: -1 | 0 | 1, dy: -1 | 0 | 1) => helpPanel.command({ kind: 'move', dx, dy });

  it('→ entra en la lista, ↑ ↓ cambian de unidad (dando la vuelta) y ← vuelve a los temas', () => {
    ui.set({ help: true, helpRules: rules, helpTopic: 'goal', helpUnit: null, helpFocus: 'topics' });
    press(1, 0);
    expect(ui.get().helpFocus).toBe('topics');
    ui.set({ helpTopic: 'units' });
    press(1, 0);
    expect(ui.get()).toMatchObject({ helpFocus: 'units', helpUnit: ids[0] });
    press(0, 1);
    expect(ui.get().helpUnit).toBe(ids[1]);
    press(0, -1);
    press(0, -1);
    expect(ui.get().helpUnit).toBe(ids.at(-1));
    expect(ui.get().helpTopic).toBe('units');
    press(-1, 0);
    press(0, -1);
    expect(ui.get()).toMatchObject({ helpFocus: 'topics', helpTopic: 'controls' });
  });
});
