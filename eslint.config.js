// Reglas de calidad del codigo (npm run lint). El formato lo pone Prettier (npm run format).
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

/** El nucleo no depende de la vista 3D (three.js), ni del DOM, ni de la interfaz. */
const CORE_IS_PURE = [
  { group: ['three', 'three/*', 'preact', 'preact/*'], message: 'src/core no puede depender de la vista 3D ni de la interfaz.' },
  {
    group: ['../view3d/*', '../ui/*', '../hud/*', '../menu/*', '../audio/*', '../settings', '../storage'],
    message: 'src/core no puede depender de la vista, el sonido ni la interfaz.',
  },
];
/** El contenido del juego solo lo eligen estos dos: el resto del nucleo usa el de la partida. */
const DEFAULT_CONTENT_FILES = ['src/core/defaultGames.ts', 'src/core/content/default.ts'];
const NO_DEFAULT_CONTENT = {
  group: [
    './defaultGames',
    '../defaultGames',
    '../../defaultGames',
    './content/default',
    '../content/default',
    '../../content/default',
    './default',
  ],
  message: 'El nucleo usa el contenido de la partida (tablesOf(s)); el del juego solo lo eligen defaultGames.ts y quien crea la partida.',
};

/**
 * Fuera del nucleo la partida solo cambia con acciones (core/actions.ts, `dispatch`), y el nucleo se
 * usa por sus fachadas: los modulos de dentro (rules/, squads/, actions/, ai/) tienen lo que cambia la
 * partida sin comprobarlo.
 */
const CORE_FACADES_ONLY = [
  {
    group: [
      '**/core/rules/*',
      '**/core/squads/*',
      '**/core/actions/*',
      '**/core/ai/*',
      '**/core/autopilot/*',
      '**/core/controllers/*',
      '**/core/net/*',
      '**/core/war/*',
      '@core/rules/*',
      '@core/squads/*',
      '@core/actions/*',
      '@core/ai/*',
      '@core/autopilot/*',
      '@core/controllers/*',
      '@core/net/*',
      '@core/war/*',
    ],
    message:
      "Fuera del nucleo se usan sus fachadas ('core/rules', 'core/squads', 'core/actions', 'core/ai', 'core/autopilot', 'core/controllers', 'core/net', 'core/war'); la partida cambia con dispatch y la guerra con dispatchWar.",
  },
];

/**
 * La capa del motor de la vista 3D: los unicos ficheros que pueden importar three.js. Es la carpeta
 * src/view3d/engine/ y el playground de modelos (una herramienta, usa el motor directamente). No añadir
 * ficheros a mano: uno nuevo que dibuje va al motor; uno que decida, a su sistema (systems/), sin
 * three.js; lo que se piden entre los dos, a un puerto (ports/).
 */
const ENGINE_FILES = ['src/view3d/engine/**/*.ts', 'src/view3d/playground/main.ts', 'src/view3d/playground/stage.ts'];
/** Los sistemas de la vista 3D (y los puertos) no conocen el motor: le piden por un puerto (ports/), que el motor implementa. */
const SYSTEMS_ASK_BY_PORTS = {
  group: ['**/engine', '**/engine/*', '**/engine/**'],
  message:
    'Un sistema de la vista 3D no importa el motor (src/view3d/engine/): pide lo que necesita por un puerto de src/view3d/ports/ que el motor implementa, y la raiz de composicion (app/) los junta (docs/ARQUITECTURA.md, "Vista 3D").',
};
/** Fuera del motor, la vista decide sin three.js y le pide lo que quiere por interfaces (puertos). */
const ONLY_THE_ENGINE_DRAWS = {
  group: ['three', 'three/*'],
  message:
    'Solo el motor de la vista 3D importa three.js (ENGINE_FILES): un sistema decide sin el y le pide lo que necesita por una interfaz (docs/ARQUITECTURA.md, "Vista 3D").',
};

/**
 * Medir sin comprobar (core/measure.ts: el combate suelto, poner unidades) es de las herramientas y los
 * tests, no del juego: ningun fichero de src/ lo importa, con la ruta que sea (con o sin `.ts`, por alias).
 */
const MEASURING_IS_NOT_THE_GAME = {
  regex: '(^|/)measure(\\.ts)?$',
  message: 'core/measure.ts no comprueba nada: es para tools/ y tests/. El juego cambia la partida con dispatch.',
};
/** El combate sin comprobar (`resolveAttack`) solo lo usan la accion 'attack' (su propio modulo) y measure.ts. */
const UNCHECKED_ATTACK_ONLY_IN_MEASURE = {
  regex: '(^|/)actions/combat(\\.ts)?$|^\\./combat(\\.ts)?$',
  importNames: ['resolveAttack'],
  message: "resolveAttack no comprueba nada: el juego ataca con la accion 'attack' (dispatch); fuera de una partida, core/measure.ts.",
};
/**
 * Las reglas, las acciones, las ordenes permanentes y la sesion no dependen de la IA (ai/, ai.ts,
 * ni los controladores que la usan): una partida se juega, se repite o se lleva en un
 * servidor sin cargarla. La IA es un jugador mas: reutiliza autopilot/, no al reves.
 */
const NOT_THE_AI_FILES = [
  'src/core/actions/**/*.ts',
  'src/core/actions.ts',
  'src/core/rules/**/*.ts',
  'src/core/rules.ts',
  'src/core/squads/**/*.ts',
  'src/core/squads.ts',
  'src/core/autopilot/**/*.ts',
  'src/core/autopilot.ts',
  'src/core/session/**/*.ts',
  'src/core/session.ts',
  'src/core/war/rules/**/*.ts',
  'src/core/war/actions/**/*.ts',
  'src/core/war/steps.ts',
  'src/core/war/state.ts',
  'src/core/war/view.ts',
  'src/core/war/save.ts',
];
const NO_AI = {
  regex: '(^|/)(ai|controllers)(\\.ts)?(/.*)?$',
  message: 'Las reglas, las acciones, las ordenes y la sesion no importan la IA (ai/, ai.ts, controllers/): la IA reutiliza autopilot/.',
};
/**
 * La red (net/: el protocolo, la sala, la niebla de los sucesos) esta encima de todo el nucleo: lee la
 * partida y manda por la sesion. Nada de debajo la conoce (ni la IA, ni las ordenes, ni las reglas, ni
 * la sesion, ni la vista): una partida se juega igual con red que sin ella.
 */
export const NO_NET = {
  regex: '(^|/)net(\\.ts)?(/.*)?$',
  message: 'La red (core/net) esta encima del nucleo: nada del nucleo la importa (ni la IA, ni las ordenes, ni la sesion).',
};
/**
 * La red no manda acciones a la partida a mano: todo lo que llega de un cliente pasa por la sesion
 * (`GameSession.act`), con las mismas comprobaciones que lo de cualquiera. Lo prueba tests/lintImports.test.ts.
 */
export const NO_DIRECT_DISPATCH = {
  regex: '(^|/)(actions/dispatch|actions)(\\.ts)?$',
  importNames: ['dispatch'],
  message: 'La red no manda acciones con dispatch: pasan por la sesion (GameSession.act), como las de cualquiera.',
};
/**
 * I1/I2: quien decide por un equipo (la IA: ai/ y ai.ts; y los pasos de autopilot/)
 * solo propone acciones (`ActionPlan`) y solo lee la vista de su equipo (`PlayerView`): no manda
 * nada (ni dispatch ni la sesion), no se hace su propia vista de la partida de verdad y no tira de
 * los dados de la partida. Lo prueba tests/lintImports.test.ts.
 */
export const DECIDERS_ONLY_PROPOSE = [
  {
    regex: '(^|/)(actions/dispatch|actions)(\\.ts)?$|(^|/)session(\\.ts)?(/.*)?$',
    message: 'Quien decide (la IA, autopilot/) no manda acciones: las propone (ActionPlan) y las manda quien cumple el plan.',
  },
  {
    regex: '(^|/)playerView(\\.ts)?$',
    importNames: ['playerView'],
    message: 'Quien decide recibe la vista de su equipo (PlayerView): no se la hace de la partida de verdad.',
  },
  {
    regex: '(^|/)(dice|turnSeeds)(\\.ts)?$',
    message:
      'Los dados son de las reglas y la semilla de cada turno se lee de la partida de verdad: quien decide usa el azar de su vista (decisionRngOf).',
  },
];
/**
 * Los pasos que cambian la partida y viven con las reglas (`rules/`, `squads/`, el clima, las
 * estadisticas): solo los llaman el
 * `apply` de las acciones (actions/), los pasos de ronda y de turno, las INVARIANTS y lo que prepara
 * una partida. Quien decide (la IA, autopilot/), la sesion, los controladores, la vista y lo que
 * traza (trail) solo preguntan: no los importan. Fuera del nucleo ya no se ven (las
 * fachadas no los dan: tests/layers.test.ts). Lo prueba tests/lintImports.test.ts, que ademas busca en
 * todo el nucleo las funciones que cambian la partida: una que no este aqui (ni sea de las que crean
 * o cargan una partida) hace fallar el test, asi la lista no se queda atras.
 */
const STEPS_BY_MODULE = {
  'rules/capture': ['dropStaleCaptures', 'advanceCapture'],
  'rules/transport': ['mergeInto', 'boardTransport', 'dropPassenger'],
  'rules/traverse': ['traverse', 'moveAlong'],
  'rules/lifecycle': ['newUnit', 'removeUnit', 'removeDead', 'removeWithCargo'],
  'rules/unitTurn': ['markMoved', 'spendUnit', 'readyUnit'],
  'rules/funds': ['earn', 'pay', 'capFunds'],
  'rules/travel': ['endGotoByHand', 'finishGoto'],
  'rules/economy': ['buildUnit'],
  'rules/supply': ['repairNeighbours'],
  'rules/round': ['endRound'],
  'rules/invariants': ['restoreInvariants'],
  'rules/undo': ['forgetUndoableMoves', 'rememberMove', 'dropLastUndoableMove', 'dropStaleUndoableMoves'],
  'rules/falls': ['recordFalls'],
  'squads/standingOrderSteps': ['giveStandingOrder', 'cancelStandingOrder', 'finishStandingOrder', 'keepCapturing', 'liftStandingOrder'],
  'squads/membership': ['pruneSquads', 'formSquad', 'setGroup', 'addToGroup', 'leaveSquad', 'renameSquad', 'disbandSquad'],
  weather: ['advanceWeather', 'ensureWeather'],
  stats: ['recordEvents', 'recordEvent', 'sampleArmy'],
  gameState: ['changeSettings'],
};
/** Los pasos por modulo (para tests/lintImports.test.ts: que cada funcion que cambia la partida este en el suyo). */
export const APPLY_STEPS_BY_MODULE = STEPS_BY_MODULE;
/** El nombre de cada paso, para quien los busca (las fachadas no pueden darlos). */
export const APPLY_STEP_NAMES = Object.values(STEPS_BY_MODULE).flat();
/** El patron de los pasos de un modulo: su ruta desde cualquier sitio (`../rules/funds`, `./funds`, `@core/weather`, con o sin extension). */
function stepPattern([module, importNames]) {
  const [file, folder] = module.split('/').reverse();
  return {
    regex: `(^|/)${folder ? `(${folder}/)?` : ''}${file}(\\.[jt]s)?$`,
    importNames,
    message: `${importNames.join(', ')} cambian la partida: solo los llaman las acciones, los pasos de ronda y de turno y las INVARIANTS. Quien decide propone una accion.`,
  };
}
export const APPLY_STEPS = Object.entries(STEPS_BY_MODULE).map(stepPattern);
/**
 * Los pasos que viven en la raiz del nucleo (el clima, las estadisticas, los ajustes):
 * no tienen fachada que los esconda, asi que fuera del nucleo (src/ y tools/) se prohiben aqui.
 */
const ROOT_STEPS = Object.entries(STEPS_BY_MODULE)
  .filter(([module]) => !module.includes('/'))
  .map(stepPattern);
const READER_FILES = ['src/core/controllers/**/*.ts', 'src/core/controllers.ts', 'src/core/playerView.ts', 'src/core/trail.ts'];
const SESSION_FILES = ['src/core/session/**/*.ts', 'src/core/session.ts'];
const AI_FILES = ['src/core/ai/**/*.ts', 'src/core/ai.ts'];
const AUTOPILOT_FILES = ['src/core/autopilot/**/*.ts', 'src/core/autopilot.ts'];
/**
 * La IA de la guerra (war/ai/), como la de la partida, solo propone (`nextWarAction`) y solo lee la
 * vista de su bando: no manda acciones, no cambia la guerra a mano, no tira de sus dados, no se hace
 * su propia vista ni crea, lee o juega guerras. Lo prueba tests/layers.test.ts.
 */
const WAR_AI_FILES = ['src/core/war/ai/**/*.ts'];
export const WAR_DECIDERS_ONLY_PROPOSE = [
  {
    regex: '(^|/)(actions|steps|state|save|runner)(\\.ts)?(/.*)?$',
    message: 'La IA de la guerra no manda ni cambia nada: propone la siguiente accion y la manda quien juega por ella (war/runner.ts).',
  },
  {
    regex: '(^|/)view(\\.ts)?$',
    importNames: ['warView'],
    message: 'La IA de la guerra recibe la vista de su bando (WarView): no se la hace de la guerra de verdad.',
  },
];

/**
 * L7: las reglas y las acciones no importan las piezas que se enchufan (el clima, las habilidades) ni los modulos de reglas concretos o su lista: preguntan a la partida por lo
 * que aportan (ruleModules/ruleset.ts) y los tipos de lo que se puede aportar (ruleModules/hooks.ts).
 * Vale con cualquier forma de la ruta: la pieza es el ultimo trozo y lo de antes sube o es el nucleo
 * (`../`, `./../`, `../util/../`, `../../core/`, `@core/`), con o sin extension (`.ts`, `.js`). Lo del
 * contenido (`content/abilities`, `model/weather`) no es una pieza y si se puede.
 * Tambien las fachadas (`../rules`, `../actions`, `@core/rules`...), que las reexportan. Lo prueba
 * tests/lintImports.test.ts (los patrones y que la configuracion de verdad los pone).
 */
const PIECE_PATH = '(^|/)(\\.\\.?|@?core)/';
const EXTENSION = '(\\.[jt]s)?$';
const pluggedPieces = (pieces) => ({
  regex: `${PIECE_PATH}(${pieces})${EXTENSION}|${PIECE_PATH}ruleModules/(?!(hooks|ruleset)${EXTENSION})`,
  message:
    'Las reglas y las acciones no importan clima, habilidades ni modulos concretos: lo que aportan llega por GameState.ruleset (hooksOf, ruleModules/ruleset.ts).',
});
/** Las fachadas (rules.ts, actions.ts, un index) reexportan las piezas: por ahi tambien se saltaria L7. */
const FACADES = 'rules|actions|index';
export const ONLY_THROUGH_RULE_MODULES = pluggedPieces(`weather|abilities|${FACADES}`);

/** Lo que se prohibe en todo el nucleo, tambien en la red. */
const PURE_LIMITS = [...CORE_IS_PURE, MEASURING_IS_NOT_THE_GAME, UNCHECKED_ATTACK_ONLY_IN_MEASURE];
/** Lo que se prohibe en todo el nucleo menos en la red (cada bloque de src/core lo repite, porque cada uno pone su lista entera). */
const CORE_LIMITS = [...PURE_LIMITS, NO_NET];
const NET_FILES = ['src/core/net/**/*.ts', 'src/core/net.ts'];

export default tseslint.config(
  {
    // Los worktrees de otras sesiones de Claude (copias enteras del proyecto) agotan la memoria.
    ignores: [
      'dist/',
      'dist-single/',
      'node_modules/',
      '.claude/worktrees/',
      'src/assetList.ts',
      'src/atlasPages.ts',
      'src/ui/*Sets.ts',
      'src/ui/sheets.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
      // Un import por modulo (los tipos van dentro, con `type`).
      'no-duplicate-imports': 'error',
      curly: ['error', 'multi-line'],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Promesas sin esperar ni marcar con void: suelen ser errores que se pierden.
      '@typescript-eslint/no-floating-promises': 'error',
      // Nada obsoleto (lo marcado @deprecated en los tipos de three.js, Preact, el DOM...). Si hace
      // falta a proposito (un apaño para un navegador viejo), eslint-disable en su linea con el porque.
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }],
      // Una funcion, una idea (docs/ESTILO.md, regla 2): lo orientativo son 2 niveles; mas de 3 no pasa.
      'max-depth': ['error', 3],
    },
  },
  {
    // La logica del juego es TypeScript puro: sin three.js, sin DOM, sin interfaz. Y no elige contenido:
    // lo recibe con la partida (solo defaultGames.ts y content/default.ts conocen el del juego).
    files: ['src/core/**/*.ts'],
    ignores: DEFAULT_CONTENT_FILES,
    rules: {
      'no-restricted-imports': ['error', { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT] }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
  {
    files: DEFAULT_CONTENT_FILES,
    rules: {
      'no-restricted-imports': ['error', { patterns: CORE_LIMITS }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
  {
    // Sin la IA debajo de las reglas (NO_AI): la ultima de las de todo el nucleo para estos ficheros.
    files: NOT_THE_AI_FILES,
    rules: { 'no-restricted-imports': ['error', { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT, NO_AI] }] },
  },
  {
    // La IA solo propone y solo lee su vista (DECIDERS_ONLY_PROPOSE).
    files: AI_FILES,
    rules: {
      'no-restricted-imports': ['error', { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT, ...DECIDERS_ONLY_PROPOSE, ...APPLY_STEPS] }],
    },
  },
  {
    // La IA de la guerra solo propone y solo lee la vista de su bando (WAR_DECIDERS_ONLY_PROPOSE).
    files: WAR_AI_FILES,
    rules: { 'no-restricted-imports': ['error', { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT, ...WAR_DECIDERS_ONLY_PROPOSE] }] },
  },
  {
    // Y autopilot/, ademas, sin la IA (NO_AI).
    files: AUTOPILOT_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT, NO_AI, ...DECIDERS_ONLY_PROPOSE, ...APPLY_STEPS] },
      ],
    },
  },
  {
    // La sesion lleva los turnos mandando acciones: no cambia la partida a mano (APPLY_STEPS) ni carga la IA.
    files: SESSION_FILES,
    rules: { 'no-restricted-imports': ['error', { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT, NO_AI, ...APPLY_STEPS] }] },
  },
  {
    // La red lee la partida y manda por la sesion: ni la cambia a mano (APPLY_STEPS) ni manda con dispatch (NO_DIRECT_DISPATCH).
    files: NET_FILES,
    rules: { 'no-restricted-imports': ['error', { patterns: [...PURE_LIMITS, NO_DEFAULT_CONTENT, ...APPLY_STEPS, NO_DIRECT_DISPATCH] }] },
  },
  {
    // Los controladores, la vista y lo que apunta la escena solo preguntan (APPLY_STEPS).
    files: READER_FILES,
    rules: { 'no-restricted-imports': ['error', { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT, ...APPLY_STEPS] }] },
  },
  {
    // Y las reglas y las acciones, ademas, sin las piezas que se enchufan (ONLY_THROUGH_RULE_MODULES).
    files: ['src/core/rules/**/*.ts', 'src/core/actions/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [...CORE_LIMITS, NO_DEFAULT_CONTENT, NO_AI, ONLY_THROUGH_RULE_MODULES] }] },
  },
  {
    // El modelo es la capa de abajo del nucleo: solo tipos, sin depender de nada (ni del contenido).
    files: ['src/core/model/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          // Nada de fuera de model/: ni otras carpetas (../), ni alias (@core/...), ni paquetes.
          patterns: [{ regex: '^(?!\\./)', message: 'src/core/model no depende de nada: solo tipos de partida (importa solo de ./).' }],
        },
      ],
      // Solo tipos: las constantes y funciones van fuera del modelo (p. ej. CONTROLLER_KINDS en teams.ts).
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExportNamedDeclaration > :matches(VariableDeclaration, FunctionDeclaration, ClassDeclaration)',
          message: 'src/core/model solo tiene tipos.',
        },
        { selector: 'TSEnumDeclaration', message: 'src/core/model solo tiene tipos (sin enum).' },
      ],
    },
  },
  {
    // Leer partidas no depende del catalogo de misiones: lo da quien lee (SaveContext).
    files: ['src/core/save.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...CORE_LIMITS,
            NO_DEFAULT_CONTENT,
            { group: ['./missions'], message: 'save.ts recibe las reglas de las misiones en SaveContext.' },
          ],
        },
      ],
    },
  },
  {
    // Medir sin comprobar es el unico sitio del nucleo que usa el combate sin comprobar.
    files: ['src/core/measure.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [...CORE_IS_PURE, NO_DEFAULT_CONTENT] }] },
  },
  {
    files: ['**/*.js', '**/*.mjs', 'tools/**/*.ts', 'tests/**/*.ts'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    // Solo el motor dibuja: fuera de la capa del motor de la vista 3D no se importa three.js
    // (docs/ARQUITECTURA.md, "Vista 3D").
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: ['src/core/**', ...ENGINE_FILES],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...CORE_FACADES_ONLY, ...ROOT_STEPS, MEASURING_IS_NOT_THE_GAME, ONLY_THE_ENGINE_DRAWS] },
      ],
    },
  },
  {
    // Sistemas y puertos de la vista 3D: sin three.js y sin el motor (solo por puertos).
    files: ['src/view3d/systems/**/*.ts', 'src/view3d/ports/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...CORE_FACADES_ONLY, ...ROOT_STEPS, MEASURING_IS_NOT_THE_GAME, ONLY_THE_ENGINE_DRAWS, SYSTEMS_ASK_BY_PORTS] },
      ],
    },
  },
  {
    files: ENGINE_FILES,
    rules: { 'no-restricted-imports': ['error', { patterns: [...CORE_FACADES_ONLY, ...ROOT_STEPS, MEASURING_IS_NOT_THE_GAME] }] },
  },
  {
    // Las herramientas solo usan el nucleo, y por su alias: asi se podrian separar en su propio paquete
    // sin tocar nada (ver docs/ARQUITECTURA.md, "Herramientas").
    files: ['tools/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/src', '**/src/**'],
              message: "tools/ solo puede usar el nucleo del juego, importandolo como '@core/...' (nada de vista, interfaz ni ajustes).",
            },
            { group: ['three', 'three/*', 'preact', 'preact/*'], message: 'tools/ no puede depender de la vista 3D ni de la interfaz.' },
            ...CORE_FACADES_ONLY,
            ...ROOT_STEPS,
          ],
        },
      ],
    },
  },
  {
    // Los tests pueden probar la interfaz (../src/ui...), pero el nucleo se importa por su alias.
    files: ['tests/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/src/core', '**/src/core/**'], message: "Importa el nucleo como '@core/...'." }] },
      ],
    },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
  {
    // Lo que va dentro de page.evaluate() se ejecuta en el navegador; el resto, en Node (que tambien tiene fetch y temporizadores).
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        window: 'readonly',
        localStorage: 'readonly',
        document: 'readonly',
        fetch: 'readonly',
        setTimeout: 'readonly',
        AbortSignal: 'readonly',
      },
    },
  },
  {
    // El service worker de la PWA se ejecuta en el navegador, fuera de la pagina.
    files: ['public/sw.js'],
    languageOptions: {
      globals: { self: 'readonly', caches: 'readonly', fetch: 'readonly', Promise: 'readonly', URL: 'readonly' },
    },
  },
  prettier,
);
