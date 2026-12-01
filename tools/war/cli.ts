/**
 * npm run guerra -- [--seed 7] [--world cobre] [--load guerra.json]
 *                   [--script ordenes.txt | -e "order 2 valle; end; map"]  (-e es --inline)
 * La guerra de la Conquista por texto (tools/war/textWar.ts). Sin --script ni -e: modo interactivo
 * (una orden por linea; help para la lista). Con ordenes por stdin tambien: echo "map" | npm run guerra --silent
 */
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { commandLine } from '../cliArgs';
import { TextWar } from './textWar';

const args = commandLine(import.meta.url, {
  seed: 'number',
  world: 'text',
  load: 'text',
  script: 'text',
  inline: { kind: 'text', short: 'e' },
});
const saved = args.text('load');
const session = new TextWar({
  seed: args.number('seed'),
  world: args.text('world'),
  state: saved ? readFileSync(saved, 'utf8') : undefined,
});

const inline = args.text('inline');
const script = args.text('script');
const lines = inline ? inline.split(';') : script ? readFileSync(script, 'utf8').split(/\r?\n/) : null;

let failed = false;
const exec = (line: string) => {
  const out = session.run(line);
  if (out) console.log(out);
  if (out.startsWith('error:')) failed = true;
};

if (lines) {
  for (const line of lines.filter((candidate) => candidate.trim())) {
    console.log(`> ${line.trim()}`);
    exec(line);
  }
  process.exit(failed ? 1 : 0);
} else {
  if (process.stdin.isTTY) console.log(`${session.run('status')}\n(help para ver las ordenes, Ctrl+D para salir)`);
  const reader = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
  if (process.stdin.isTTY) reader.setPrompt('> ');
  reader.prompt();
  reader.on('line', (line) => {
    if (/^(quit|exit|salir)$/i.test(line.trim())) return reader.close();
    exec(line);
    reader.prompt();
  });
}
