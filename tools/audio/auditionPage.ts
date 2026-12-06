/**
 * La pagina para oir los candidatos y elegir (tools/audio/out/index.html): por sonido, sus textos (si
 * cambiaron entre tandas, cada uno con los suyos), un reproductor por candidato y la orden para pasar
 * los buenos al juego. Servida por `escuchar`, sus botones hacen lo mismo que `elegir` y `rehacer`
 * (`POST /accion/<orden>`, listeningServer.ts); abierta como fichero solo se lee.
 */
import type { Candidate } from './candidates';
import type { SoundSpec } from './catalog';
import { isEffect, isRemakeable, KINDS } from './soundKinds';

export interface AuditionSection {
  readonly spec: SoundSpec;
  readonly candidates: readonly Candidate[];
  /** Los que estan ahora en el juego (los ultimos elegidos). */
  readonly picked: readonly number[];
}

const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (text: string): string => text.replace(/[&<>"]/g, (character) => ESCAPES[character] ?? character);

/** Un boton de la pagina: la orden, el sonido y sus candidatos, que el script manda tal cual. */
const buttonHtml = (action: string, id: string, numbers: readonly number[], label: string): string =>
  `<button data-action="${action}" data-id="${id}" data-numbers="${numbers.join(',')}">${label}</button>`;

/** Los efectos se eligen marcando varios (un boton por sonido); lo demas, uno con su boton. */
function pickControlHtml(spec: SoundSpec, number: number): string {
  if (isEffect(spec)) return `<label><input type="checkbox" value="${number}"> elegir</label>`;
  return buttonHtml('elegir', spec.id, [number], 'Elegir');
}

/** Solo se rehace lo que salio de Stable Audio: rehacer lo ya rehecho lo aleja de la cancion. */
const canRemake = (spec: SoundSpec, candidate: Candidate): boolean => isRemakeable(spec) && candidate.remadeFrom === undefined;

function captionHtml(candidate: Candidate, isPicked: boolean): string {
  const denoise = candidate.remakeDenoise === undefined ? '' : ` (${candidate.remakeDenoise})`;
  const origin = candidate.remadeFrom === undefined ? '' : ` · ACE-Step, del ${candidate.remadeFrom}${denoise}`;
  const badge = isPicked ? ' <span class="picked">en el juego</span>' : '';
  return `<b>${candidate.number}</b> · ${candidate.seconds.toFixed(2)} s${origin}${badge}`;
}

function candidateHtml(section: AuditionSection, candidate: Candidate): string {
  const { spec, picked } = section;
  const isPicked = picked.includes(candidate.number);
  const remakeButton = canRemake(spec, candidate) ? buttonHtml('rehacer', spec.id, [candidate.number], 'Rehacer con ACE-Step') : '';
  return `<figure class="${isPicked ? 'is-picked' : ''}"><figcaption>${captionHtml(candidate, isPicked)}</figcaption>
<audio controls preload="none" src="${spec.id}/${candidate.number}.wav"></audio>
<div class="buttons">${pickControlHtml(spec, candidate.number)}${remakeButton}</div></figure>`;
}

/** Cuantos se eligen: los efectos y las voces, tantos como variantes; el resto, uno. */
const howManyToPick = (spec: SoundSpec): number => (isEffect(spec) ? (spec.variants ?? 1) : 1);

/**
 * Los candidatos juntos por el texto con que se hicieron, del primero al ultimo: si el texto o el estilo
 * cambian entre tandas (las voces de antes y las de ahora), se oye cual iba mejor.
 */
function byPrompt(candidates: readonly Candidate[]): [prompt: string, candidates: Candidate[]][] {
  const groups = new Map<string, Candidate[]>();
  for (const candidate of candidates) groups.set(candidate.prompt, [...(groups.get(candidate.prompt) ?? []), candidate]);
  return [...groups];
}

function promptGroupHtml(section: AuditionSection, [prompt, candidates]: [string, Candidate[]]): string {
  return `<p class="prompt">${escapeHtml(prompt)}</p>
<div class="candidates">${candidates.map((candidate) => candidateHtml(section, candidate)).join('\n')}</div>`;
}

/** Los efectos: el boton que pasa al juego los marcados de la seccion. */
const pickCheckedHtml = (spec: SoundSpec): string =>
  isEffect(spec) ? `<p>${buttonHtml('elegir', spec.id, [], `Elegir los marcados (${howManyToPick(spec)})`)}</p>` : '';

function sectionHtml(section: AuditionSection): string {
  const { spec, candidates } = section;
  return `<section id="${spec.id}">
<h2>${spec.id} <small>${spec.kind} · ${spec.seconds} s · elegir ${howManyToPick(spec)} · public/assets/${KINDS[spec.kind].folder}/</small></h2>
${byPrompt(candidates)
  .map((group) => promptGroupHtml(section, group))
  .join('\n')}
${pickCheckedHtml(spec)}<code>npm run sonidos -- elegir ${spec.id} 1${howManyToPick(spec) > 1 ? ',2,...' : ''}</code>
</section>`;
}

const STYLE = `
:root { color-scheme: light dark; --bg: #f6f4ef; --fg: #222; --card: #fff; --muted: #777; }
@media (prefers-color-scheme: dark) { :root { --bg: #1b1b1d; --fg: #eee; --card: #26262a; --muted: #999; } }
body { background: var(--bg); color: var(--fg); font: 15px/1.4 system-ui, sans-serif; margin: 0 auto; padding: 16px; max-width: 1100px; }
nav a { margin-right: 10px; }
section { background: var(--card); border-radius: 10px; padding: 12px 16px; margin: 16px 0; }
h2 { margin: 0; font-size: 18px; } small { color: var(--muted); font-weight: normal; }
.prompt { color: var(--muted); margin: 4px 0 10px; }
.candidates { display: flex; flex-wrap: wrap; gap: 10px; }
figure { margin: 0; padding: 6px; border-radius: 8px; border: 2px solid transparent; } figcaption { font-size: 13px; } audio { width: 250px; }
figure.is-picked { border-color: #27ae60; } .picked { background: #27ae60; color: #fff; border-radius: 4px; padding: 0 5px; }
.buttons { display: flex; gap: 6px; margin-top: 4px; font-size: 13px; } button { font: inherit; cursor: pointer; }
#status { position: sticky; top: 0; background: #2c3e50; color: #fff; padding: 8px 12px; border-radius: 8px; white-space: pre-wrap; }
code { display: block; margin-top: 10px; user-select: all; color: var(--muted); }
#warning { background: #c0392b; color: #fff; padding: 10px 14px; border-radius: 8px; }
#warning code { display: inline; margin: 0; }`;

/**
 * Abierta como fichero (doble clic, o desde la app de Claude) los audios no cargan y no suena nada. El
 * aviso se ve de entrada y solo lo quita el script cuando la sirve un servidor; si alli falla un audio,
 * vuelve. Asi sale tambien donde los scripts no corren.
 */
/**
 * Los botones: mandan la orden al servidor de `escuchar` y, al acabar, recargan la pagina (que el
 * servidor ya ha rehecho con lo nuevo). Sin servidor no hacen nada: se desactivan.
 */
const BUTTONS_SCRIPT = `<p id="status" hidden></p>
<script>
const status = document.getElementById('status');
const isServed = location.protocol.startsWith('http');
const buttons = [...document.querySelectorAll('button[data-action]')];
for (const button of buttons) button.disabled = !isServed;

function numbersOf(button) {
  if (button.dataset.numbers) return button.dataset.numbers.split(',').map(Number);
  const checked = button.closest('section').querySelectorAll('input[type=checkbox]:checked');
  return [...checked].map((box) => Number(box.value));
}

function show(text) {
  status.hidden = false;
  status.textContent = text;
}

async function run(button) {
  const { action, id } = button.dataset;
  for (const each of buttons) each.disabled = true;
  show(action === 'rehacer' ? id + ': rehaciendo con ACE-Step (unos segundos por pista)...' : id + ': pasandolo al juego...');
  const response = await fetch('/accion/' + action, { method: 'POST', body: JSON.stringify({ id, numbers: numbersOf(button) }) }).catch((error) => error);
  const text = response instanceof Response ? await response.text() : String(response);
  if (response instanceof Response && response.ok) {
    sessionStorage.setItem('ilogic-status', text);
    sessionStorage.setItem('ilogic-scroll', String(scrollY));
    location.reload();
    return;
  }
  show('No se pudo: ' + text);
  for (const each of buttons) each.disabled = false;
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (button) run(button);
});
const lastStatus = sessionStorage.getItem('ilogic-status');
if (lastStatus) show(lastStatus);
scrollTo(0, Number(sessionStorage.getItem('ilogic-scroll') ?? 0));
sessionStorage.removeItem('ilogic-status');
sessionStorage.removeItem('ilogic-scroll');
</script>`;

const WARNING = `<p id="warning">Asi no suenan: abre esta pagina con <code>npm run sonidos -- escuchar</code>, o oyelos en la terminal con <code>npm run sonidos -- oir &lt;sonido&gt;</code>.</p>
<script>
const warning = document.getElementById('warning');
warning.hidden = location.protocol.startsWith('http');
document.addEventListener('error', (event) => { if (event.target instanceof HTMLAudioElement) warning.hidden = false; }, true);
</script>`;

export function auditionPage(sections: readonly AuditionSection[]): string {
  const index = sections.map(({ spec }) => `<a href="#${spec.id}">${spec.id}</a>`).join(' ');
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sonidos de Ilogic</title><style>${STYLE}</style></head>
<body><h1>Candidatos</h1>${WARNING}<p>Escucha y pasa los buenos al juego con sus botones (o con la orden de cada sonido).</p>
<nav>${index}</nav>
${sections.map(sectionHtml).join('\n')}
${BUTTONS_SCRIPT}
</body></html>
`;
}
