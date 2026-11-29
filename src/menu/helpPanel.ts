import { ui } from '../hud/store';
import type { MenuCommand, MenuContext } from '../controls/menu';
import { HELP_TOPICS } from '../i18n/help';
import { purchasableUnits } from '../ui/hudModels';

/** Las ordenes que la cierran: Esc, Retroceso, Enter, Espacio o H (MENU_BINDINGS.help). */
const CLOSING_COMMANDS: readonly MenuCommand['kind'][] = ['back', 'ok', 'help'];

/** El que esta `step` puestos mas abajo (o arriba) en `list`, dando la vuelta. */
function stepIn<T>(list: readonly T[], current: T, step: number): T | undefined {
  const index = Math.max(0, list.indexOf(current));
  return list[(index + step + list.length) % list.length];
}

/** Los ids de las unidades de la lista de «Unidades», en su orden. */
const unitIds = (): string[] => purchasableUnits(ui.get().helpRules?.units ?? []).map((unitType) => unitType.id);

/** La unidad cuya ficha se ve: la elegida o, si no hay, la primera. */
const shownUnit = (): string | undefined => ui.get().helpUnit ?? unitIds()[0];

/** Con la lista de unidades: ↑ ↓ cambian de unidad y ← vuelve a los temas. */
function unitsCommand(dx: number, dy: number): void {
  if (dx < 0) return ui.set({ helpFocus: 'topics' });
  const unit = shownUnit();
  if (dy && unit) ui.set({ helpUnit: stepIn(unitIds(), unit, dy) ?? unit });
}

/** Con los temas: ↑ ↓ cambian de tema y, en «Unidades», → pasa a la lista. */
function topicsCommand(dx: number, dy: number): void {
  const { helpTopic } = ui.get();
  if (dx > 0 && helpTopic === 'units') return ui.set({ helpFocus: 'units', helpUnit: shownUnit() ?? null });
  if (dy) ui.set({ helpTopic: stepIn(HELP_TOPICS, helpTopic, dy) ?? 'goal' });
}

/**
 * La ayuda (Aprender, «Cómo se juega»), la misma en el menu principal y en la partida. Se abre encima de
 * lo que haya; mientras esta abierta, la escena le pasa las teclas: arriba y abajo cambian de tema y, en
 * «Unidades», la flecha derecha pasa a la lista de unidades (arriba y abajo, otra ficha; izquierda, vuelve).
 */
export const helpPanel = {
  get isOpen(): boolean {
    return ui.get().help;
  },
  open(): void {
    ui.set({ help: true, helpFocus: 'topics' });
  },
  close(): void {
    ui.set({ help: false });
  },
  context: (): MenuContext => 'help',
  command(command: MenuCommand): void {
    if (CLOSING_COMMANDS.includes(command.kind)) return this.close();
    if (command.kind !== 'move') return;
    if (ui.get().helpFocus === 'units') unitsCommand(command.dx, command.dy);
    else topicsCommand(command.dx, command.dy);
  },
};
