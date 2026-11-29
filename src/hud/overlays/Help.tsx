import { HELP_TOPICS, type HelpRules, type HelpTopic } from '../../i18n/help';
import { t } from '../../settings';
import type { ComponentChildren } from 'preact';
import { purchasableUnits, unitCatalog, unitSheet } from '../../ui/hudModels';
import { Btn } from '../common/buttons';
import { Icon } from '../common/Icon';
import { helpText } from '../helpText';
import { MenuPage } from '../menus/MenuPage';
import { ui, type UnitCardVM, type UnitRefVM, type UnitSheetVM } from '../store';

type HelpContent = ReturnType<typeof helpText>;

interface HelpProps {
  rules: HelpRules;
  topic: HelpTopic;
  /** En «Unidades», la unidad cuya ficha se ve (null: la primera) y si las flechas mueven su lista. */
  unit: string | null;
  unitsFocused: boolean;
}

/** Columna de las teclas: va en letra de teclado. */
const KEYBOARD_COLUMN = 1;

/** El titulo de cada tema en la lista y encima de lo que cuenta. */
const topicTitle = (help: HelpContent, topic: HelpTopic): string =>
  ({ goal: help.goalTitle, colors: help.colorsTitle, controls: help.controlsTitle, units: help.unitsTitle })[topic];

/** Un tema de la lista: su numero, su nombre y lo que hay en el; el elegido, con borde azul. */
function TopicEntry({ help, topic, index, isCurrent }: { help: HelpContent; topic: HelpTopic; index: number; isCurrent: boolean }) {
  return (
    <Btn cls="help-topic" sel={isCurrent} onPick={() => ui.actions.helpTopic(topic)}>
      <span class="help-topic-number">{index + 1}</span>
      <span class="help-topic-text">
        <span class="help-topic-title">{topicTitle(help, topic)}</span>
        <span class="help-topic-note">{help.topicNotes[topic]}</span>
      </span>
      <span class="help-topic-arrow" aria-hidden="true">
        ▸
      </span>
    </Btn>
  );
}

function GoalTopic({ help }: { help: HelpContent }) {
  return (
    <>
      {help.goal.map((sentence) => (
        <p>{sentence}</p>
      ))}
    </>
  );
}

function ColorsTopic({ help }: { help: HelpContent }) {
  return (
    <ul class="legend">
      {help.colors.map(([color, meaning]) => (
        <li>
          <i style={{ background: color }} />
          {meaning}
        </li>
      ))}
    </ul>
  );
}

function ControlsTopic({ help }: { help: HelpContent }) {
  return (
    <table>
      <thead>
        <tr>
          {help.head.map((heading) => (
            <th>{heading}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {help.controls.map((row) => (
          <tr>{row.map((cell, column) => (column === KEYBOARD_COLUMN ? <td class="kbd">{cell}</td> : <td>{cell}</td>))}</tr>
        ))}
      </tbody>
    </table>
  );
}

/** Una unidad de la lista: su retrato, su nombre y su apodo; la de la ficha, señalada. */
function UnitEntry({ unit, isShown, focused }: { unit: UnitCardVM; isShown: boolean; focused: boolean }) {
  return (
    <Btn cls={`help-unit-entry ${isShown && focused ? 'focused' : ''}`} sel={isShown} onPick={() => ui.actions.helpUnit(unit.id)}>
      <span class="help-unit-portrait small">
        <Icon k={unit.icon} cls="px-icon" />
      </span>
      <span class="help-unit-entry-text">
        <span class="help-unit-name">{unit.name}</span>
        {unit.lore && <span class="help-unit-nickname">{unit.lore.nickname}</span>}
      </span>
    </Btn>
  );
}

/** Unas unidades nombradas en la ficha (contra quien es fuerte o debil), con su retrato; o «Nadie en especial». */
function UnitRefs({ units }: { units: readonly UnitRefVM[] }) {
  if (!units.length) return <p class="help-sheet-none">{t('sheetNobody')}</p>;
  return (
    <ul class="help-sheet-refs">
      {units.map((unit) => (
        <li key={unit.id}>
          <span class="help-unit-portrait small">
            <Icon k={unit.icon} cls="px-icon" />
          </span>
          {unit.name}
        </li>
      ))}
    </ul>
  );
}

/** Un apartado de la ficha: su titulo pequeño y lo que cuenta. */
function SheetPart({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="help-sheet-part">
      <h3 class="help-sheet-title">{title}</h3>
      {children}
    </section>
  );
}

const Lines = ({ lines }: { lines: readonly string[] }) => (
  <ul class="help-sheet-lines">
    {lines.map((line) => (
      <li key={line}>{line}</li>
    ))}
  </ul>
);

/** Arriba de la ficha: el retrato grande, el nombre, el apodo, el precio, su tipo y sus datos. */
function SheetHead({ sheet }: { sheet: UnitSheetVM }) {
  return (
    <header class="help-sheet-head">
      <span class="help-unit-portrait big">
        <Icon k={sheet.icon} cls="px-icon" />
      </span>
      <span class="help-sheet-who">
        {sheet.lore && <span class="help-unit-nickname">{sheet.lore.nickname}</span>}
        <span class="help-sheet-name">{sheet.name}</span>
        <span class="help-sheet-kind">
          <b class="help-unit-cost">{sheet.cost}</b> · {sheet.kind}
        </span>
        <span class="help-unit-stats">
          {sheet.stats.map((stat) => (
            <span class="help-unit-stat" title={stat.title} key={stat.title}>
              <Icon k={stat.icon} cls="px-icon" />
              {stat.text}
            </span>
          ))}
        </span>
      </span>
    </header>
  );
}

/** La ficha de una unidad: quien es, como ataca y se mueve, lo que sabe hacer y contra quien es fuerte y debil. */
function UnitSheet({ sheet }: { sheet: UnitSheetVM }) {
  return (
    <div class="help-sheet" aria-live="polite">
      <SheetHead sheet={sheet} />
      {sheet.lore && <p class="help-sheet-lore">{sheet.lore.text}</p>}
      <div class="help-sheet-parts">
        <SheetPart title={t('sheetAttack')}>
          <Lines lines={sheet.attack} />
        </SheetPart>
        <SheetPart title={t('sheetMoves')}>
          <Lines lines={sheet.moves} />
        </SheetPart>
        {sheet.canAttack && (
          <SheetPart title={t('sheetStrong')}>
            <UnitRefs units={sheet.strong} />
          </SheetPart>
        )}
        <SheetPart title={t('sheetWeak')}>
          <UnitRefs units={sheet.weak} />
        </SheetPart>
        <SheetPart title={t('sheetSkills')}>
          <ul class="help-sheet-lines">
            {sheet.skills.map((skill) => (
              <li key={skill.name}>
                <b>{skill.name}</b>
                {skill.desc && `: ${skill.desc}`}
              </li>
            ))}
          </ul>
        </SheetPart>
      </div>
    </div>
  );
}

/** Las unidades que se compran: la lista a la izquierda y, a la derecha, la ficha de la señalada. */
function UnitsTopic({ rules, unit, focused, title }: { rules: HelpRules; unit: string | null; focused: boolean; title: string }) {
  const units = purchasableUnits(rules.units);
  const shown = units.find((unitType) => unitType.id === unit) ?? units[0];
  if (!shown) return null;
  return (
    <div class="help-units">
      <nav class="help-unit-list" aria-label={title}>
        {unitCatalog(units).map((entry) => (
          <UnitEntry key={entry.id} unit={entry} isShown={entry.id === shown.id} focused={focused} />
        ))}
      </nav>
      <UnitSheet sheet={unitSheet(rules, shown)} />
    </div>
  );
}

/** Lo que cuenta el tema elegido. */
function TopicBody({ help, rules, topic, unit, unitsFocused }: HelpProps & { help: HelpContent }) {
  switch (topic) {
    case 'goal':
      return <GoalTopic help={help} />;
    case 'colors':
      return <ColorsTopic help={help} />;
    case 'controls':
      return <ControlsTopic help={help} />;
    case 'units':
      return <UnitsTopic rules={rules} unit={unit} focused={unitsFocused} title={help.unitsTitle} />;
    default:
      return topic satisfies never;
  }
}

/**
 * Aprender («Cómo se juega»): a la izquierda los temas (el objetivo y las reglas, los colores del mapa,
 * los controles y las unidades) y a la derecha lo que cuenta el elegido. Textos en src/i18n/<idioma>/help.ts.
 */
export function Help(props: HelpProps) {
  const { rules, topic } = props;
  const help = helpText(rules);
  const close = () => ui.actions.closeHelp();
  return (
    <MenuPage tab="help" title={help.title} onClose={close} cls="help-page">
      <div class="page-body help-body">
        <nav class="page-card help-topics" aria-label={help.title}>
          <span class="page-eyebrow">{help.title}</span>
          {HELP_TOPICS.map((entry, index) => (
            <TopicEntry key={entry} help={help} topic={entry} index={index} isCurrent={entry === topic} />
          ))}
          <span class="page-hint">{topic === 'units' ? t('helpUnitsHint') : t('helpHint')}</span>
        </nav>
        <article class={`page-card help-text topic-${topic}`}>
          <span class="page-eyebrow">{topicTitle(help, topic)}</span>
          <TopicBody {...props} help={help} />
        </article>
      </div>
    </MenuPage>
  );
}
