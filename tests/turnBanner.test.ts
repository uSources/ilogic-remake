import { describe, expect, it } from 'vitest';
import { endBanner, turnBanner } from '../src/ui/hudModels';

describe('el cartel del cambio de turno', () => {
  it('en tu turno: el dia, «Tu turno» en azul y nada debajo; el clima, si se le da', () => {
    expect(turnBanner('own', 4, 'rain')).toEqual({ eyebrow: 'Día 4', title: 'Tu turno', note: null, tone: 'blue', weather: 'rain' });
  });

  it('en el turno enemigo: «Turno enemigo» en rojo y que esta pensando', () => {
    expect(turnBanner('enemy', 4)).toEqual({
      eyebrow: 'Día 4',
      title: 'Turno enemigo',
      note: 'El enemigo está pensando…',
      tone: 'red',
      weather: null,
    });
  });

  it('en el de un aliado: en azul, como lo propio', () => {
    const banner = turnBanner('ally', 2);
    expect([banner.title, banner.note, banner.tone]).toEqual(['Turno aliado', 'Tu aliado está pensando…', 'blue']);
  });

  it('al final: ganar va en azul y perder en rojo', () => {
    expect(endBanner(true, 9)).toMatchObject({ eyebrow: 'Día 9', title: '¡Victoria!', tone: 'blue' });
    expect(endBanner(false, 9)).toMatchObject({ title: 'Derrota', tone: 'red' });
  });
});
