---
name: ilogic-code
description: Use when writing, refactoring or reviewing TypeScript in Ilogic (game rules, AI, 3D view, HUD, menus, sound, tests). Project architecture, layering rules, conventions and the checks every change must pass.
---

# Codigo de Ilogic

Juego de estrategia por turnos en 3D: TypeScript estricto + three.js (vista) + Preact (interfaz HTML).
Para los modelos 3D, ademas, la skill `ashfox`. Del juego 2D de antes solo quedan las imagenes.

## Capas (de dentro afuera)

| Carpeta | Que va | Puede importar |
|---|---|---|
| `src/core/` | Reglas, IA, mapas, misiones, guardado, estadisticas. **TypeScript puro.** | solo `src/core` |
| `src/ui/` | Datos puros para el HUD (`hudModels` → `models/<panel>.ts`), claves de imagen (`sprites`), lados (`sides`) | core, settings, atlas |
| `src/hud/` | Componentes Preact (`game/`, `menus/`, `overlays/`, piezas en `common/`), `store` (estado; tipos en `state.ts`, `actions.ts`, `vm/`) y estilos (`styles/`) | settings, assets, patchNotes, tipos de core |
| `src/view3d/` | El juego en 3D, en cuatro carpetas: `app/` (arranque `main.ts`, menu `menuFlow.ts`, `gameStart.ts` y la partida `match3d.ts`, que junta sistemas y motor), `systems/` (deciden sin three.js: `turn/`, `events/`, `board/`, `camera/`, `input/`, `hud/`, `sound/`, `weather/`), `engine/` (dibuja con three.js: `matchScene.ts`, `core/`, `terrain/`, `life/`, `pieces/`, `fx/`, `camera/`) y `ports/` (lo que los sistemas piden al motor). Mas el playground de modelos (`playground/`) | `app/`: todo; `systems/` y `ports/`: todo menos three.js y `engine/`; `engine/`: lo de fuera y `ports/` |
| `src/audio/` | Musica y sonido (con el audio del navegador) | settings, assets |
| `src/menu/`, `src/patchNotes/` | Pantallas del menu (inicio, partida nueva, campaña, opciones), notas de parche | core, ui, hud |
| `src/controls/` | Ordenes del jugador (`InputCommand` en el mapa, `MenuCommand` en los menus) y adaptadores de cada mando (teclado...): funciones puras | menu (teclas compartidas) |
| `src/controls/pointer.ts` | Gestos de raton y dedos (`PointerGestures`): de eventos de bajo nivel a gestos (toque, arrastre, recuadro, pulsacion larga, pellizco, rueda). Puro; la vista 3D aun usa su propio `view3d/systems/input/pointerInput.ts` | quien implemente `PointerTarget` |
| `tools/` | Equilibrio, partida por texto, contenido (Node) | solo core, como `'@core/...'` |
| `tests/` | Vitest | todo; core como `'@core/...'` |

- `src/core/rules.ts` y `src/core/ai.ts` son fachadas: el codigo esta en `src/core/rules/` y
  `src/core/ai/`, un modulo por tema (mapa en `docs/ARQUITECTURA.md`, "El nucleo por dentro").
  La partida por la red es `src/core/net.ts` (fachada de `net/`: protocolo, sala, niebla de los
  sucesos; ver "Red"): esta encima de todo el nucleo, nada de debajo la importa (ESLint, `NO_NET`),
  y manda por la sesion (`GameSession.act`), nunca con `dispatch`.
  La guerra de la Conquista es `src/core/war.ts` (fachada de `war/`): como la partida, cambia solo
  con `dispatchWar`, sus reglas no importan su IA y su IA solo propone (`nextWarAction`, de la vista
  de su bando); se prueba con `npm run guerra` (`docs/ARQUITECTURA.md`, "La guerra de la Conquista").
  Fuera de core se importa de la fachada; dentro, del modulo concreto, sin crear ciclos. Un import
  por modulo, con los tipos dentro (`import { a, type B }`; lo vigila ESLint).
- `src/core` **no** importa three.js, Preact, DOM, `localStorage` ni `settings` (lo impide ESLint).
  Si una regla se escribe dentro de la vista, no se puede probar: va a core (ver `core/trail.ts`).
- **La vista 3D: sistemas agnosticos al motor; solo el motor dibuja.** three.js solo se importa en
  `src/view3d/engine/` (y el playground: `ENGINE_FILES` de `eslint.config.js`). Los sistemas
  (`systems/`: turno, entrada, que se anima con cada suceso, que se ve en el tablero, la camara,
  interfaz, menus) deciden sin three.js y sin importar `engine/` (`SYSTEMS_ASK_BY_PORTS`): devuelven
  datos (los pasos de un suceso, la pose de la camara, el tablero visto por quien mira) o piden al
  motor por interfaces pequeñas de `ports/`, que el motor implementa; los junta `app/match3d.ts`. Asi
  se prueban sin navegador (puertos falsos o comparando datos: `tests/turnControls.test.ts`,
  `eventSteps`, `boardScene`, `strategyCamera`) y el motor se podria cambiar sin tocarlos. SOLID: una
  responsabilidad por modulo, depender de interfaces, lo que crece como datos. Algo nuevo de la vista:
  su sistema en `systems/`, su dibujo en `engine/` y su puerto en `ports/` (`docs/ARQUITECTURA.md`,
  "Vista 3D").
- La vista no lee teclas a mano: un adaptador de `src/controls` las traduce a `InputCommand` (mapa)
  o `MenuCommand` (menus) y la partida o el menu las cumplen (`view3d/systems/input/keyInput.ts`, `app/menuFlow.ts`).
  Un mando nuevo es un adaptador nuevo (`docs/ARQUITECTURA.md`, "Mandos").
- La vista no calcula lo que enseña la interfaz a mano: usa funciones puras de `ui/hudModels.ts`
  y publican con `ui.set(...)`. Los componentes solo pintan lo que hay en el store. Como se añade un
  panel y que pieza usar (`Button`, `Callout`, `Veil`...): `docs/ARQUITECTURA.md`, "Interfaz HTML".
- **La partida solo cambia con acciones**: quien juega un equipo manda una `GameAction` (datos: uids y
  casillas) con `dispatch(s, team, action)` (`core/actions.ts`), que la comprueba (`validate`, desde
  la partida; solo el equipo al que le toca: `GameState.turn`), la hace y devuelve sus sucesos (o por
  que no vale). Cada equipo lo juega un controlador dentro de una `GameSession` (`core/session.ts`):
  la vista manda las de la persona con `session.act(...)` (`view3d/systems/turn/turnControls.ts`); la IA y las ordenes permanentes **solo proponen**: son planes (`ActionPlan`, un
  generador que da cada `GameAction` y recibe su `ActionResult`; `act`/`doMove`/`finish` en
  `autopilot/context.ts`) que cumple la sesion (`proposing`) o, fuera de ella, `carryOut`. Quien
  decide lee la vista de su equipo (`PlayerView`, `core/playerView.ts`: sin lo que no ve, al dia con
  `seeing`), nunca la partida de verdad; ESLint lo vigila (`DECIDERS_ONLY_PROPOSE`). Las herramientas y los tests juegan partidas enteras con `runMatch`; nada de bucles de
  turnos a mano. Las fachadas (`core/rules`, `core/squads`) solo preguntan; ESLint no deja usar sus
  modulos de dentro fuera del nucleo, y los pasos que cambian la partida de `rules/` y `squads/`
  (`earn`, `advanceCapture`, `giveStandingOrder`...) solo los llaman las acciones, las fases y las
  `INVARIANTS` (`APPLY_STEPS`). Para preparar una partida a mano (herramientas, tests), `newUnit` de
  `core/measure.ts`. Ver `docs/ARQUITECTURA.md`, "Acciones" y "Sucesos".
- El azar: los dados de las reglas son de la partida (`GameState.dice`, `diceOf(s)`) y el de las
  decisiones de la IA tambien, aparte (`GameState.decisionSeed`; el de cada turno, `turnSeedOf(s,
  equipo)`, y quien decide lo lee de su vista: `decisionRngOf(vista)`); el generador de mapas lleva su `Rng` (`seededRng`); elegir al azar, `pick`/`weightedPick`/`randomInt`/`shuffleInPlace`
  (`core/util/random.ts`); nada de `Math.random` en core. La IA y los mapas son deterministas con la
  misma partida.

## Estilo: que se lea a la primera

Todo codigo nuevo o tocado sigue `docs/ESTILO.md` (con un ejemplo de antes y despues). En corto:
nombres completos (`unit`, `distanceToGoal`; no `u`, `d`, `c`), una funcion por idea (unas 25
lineas, 2 niveles de anidacion), salir pronto con `return`, nada de numeros ni condiciones magicas,
recorrer y elegir con las piezas comunes (`Grid<T>` de `core/util/grid.ts` con `at`/`set`/`forEach`/`cells`, `minBy`/`maxBy`
de `core/util/pick.ts`, `reachableTilesWithCost`, `distanceMap`, `stepToward`) en vez de bucles a mano,
lo que crece como lista de datos y no como `switch`, cada modulo pide solo lo que usa, y comentarios
del porque. Reescribir sin cambiar lo que hace: `npm run huella` tiene que dar lo mismo antes y despues.

## Convenciones

- **Datos, no numeros sueltos**: unidades, edificios, terreno, temas, generador de mapas, reglas por
  defecto y pesos de la IA en `core/content/*.json` (ver `docs/CONTENIDO.md`). El contenido va con
  cada partida, ya resuelto en tipos con nombre: `unitTypeOf(s, unit).cost`, `buildingTypeOf(s, b)`,
  `terrainAt(s, pos)`, `themeOf(s)`, `weatherTypeOf(s, id)`, los pesos de la IA en su perfil
  (`AiProfile.weights`, `defaultAiProfile(contenido)`; las ordenes, `autopilotProfileOf`) y
  `s.content` (core/gameContent.ts), nunca de una constante de modulo; fuera de una partida (menus,
  etiquetas), `defaultContent()`. Un tipo se busca por su id en su catalogo (`entryOf(content.units,
  id, 'unidad')`). El codigo no compara nombres de unidades (`'Tank'`) ni de temas: si necesita saber
  algo de uno, es un campo del JSON.
- **Tipos con nombre, no indices sueltos**: los tipos de movimiento son contenido (`movements.json`,
  `content.movements`; `MoveType` es su id, como `'foot'`, y lo que el codigo necesita saber de uno es
  un campo: `motion`, `crossesEverything`), `movementOf(s, unit)`,
  `canMoveOn(moveType, terrain)`; como se mueve una unidad en esta partida (por donde, lo que cuesta,
  lo que puede gastar) es su `movementProfile(s, unit)`; las partidas guardan ids
  (`unit.type = 'Tank'`, `s.theme = 'Plains'`), nunca el puesto en el fichero.
- **Equipos, no bandos**: ningun numero de equipo es especial (ni `team === 0` ni `team = 0` por
  defecto). Enemigo es `isHostile(s, a, b)` (otra alianza); lo de cada equipo, `teamState(s, team)`
  (dinero, estadisticas); quien lo juega, su `controller`. Lo que actua por un equipo lo
  recibe (`playerView(s, team)`, `formSquad(s, team, units)`); como acaba la partida es
  igual para todos (`matchResult(s)`: quien gana, nada de 'won'/'lost' de un equipo). En la vista, el
  equipo que mira es `viewer` y la interfaz pinta por lado (`ui/sides.ts`). Ver `docs/ARQUITECTURA.md`, "Equipos".
- **SOLID en pequeño**: un modulo por responsabilidad (`core/content/units.ts` valida y construye solo
  unidades; `index.ts` solo compone). Funciones puras que reciben lo que necesitan (`ContentContext`) en
  vez de leer globales; las herramientas separan la logica (pura, con test) de la linea de comandos. Colores de la interfaz en `hud/hud.css` (y los de lienzos, `ui/palette.ts`, iguales); los del 3D, en su modulo del motor (`view3d/engine/`; los de cada lado, `engine/pieces/sidePaint.ts`). Textos de pantalla en `src/i18n/es/` y `en/`, un fichero por tema (se leen con `t('clave')`, de `settings.ts`).
- **La partida es la unica fuente**: reglas en `s.settings`, tamaño del mapa en `s.map` (`mapGrid(s)`),
  tipos de la partida en `core/model/` (sin dependencias). Nada de variables de modulo con la partida
  en curso; para probar otras reglas, una partida con otras reglas (`blankState(settingChanges)` en los tests,
  `createMatch(skirmishConfig({ seed, teams, settingChanges }))`). Reglas con cambios: `settingsWith(contenido, { fog: false })` (nunca
  `{ ...ajustes, ... }` a mano). Partida nueva: `newGameState({ map, settings, content, mode, teams, seeds })`, el unico sitio
  que escribe su forma (`teams: duel('human', 'ai')` o una lista de `TeamSetup`); el contenido es el campo `s.content` (no se guarda). Leer una guardada:
  `loadGame(json)`, o `readSave(json, contenido)` para saber que falla (`deserialize` da
  null). Solo se lee el formato de ahora: mientras el juego no ha salido, un cambio en lo que se guarda
  sube `SAVE_VERSION` (core/saveVersion.ts, y el tipo de `GameState.version`) y las partidas de antes se
  descartan (`badVersion`). Sin migraciones ni valores por defecto para campos que antes faltaban.
- **Casillas como `Pos`**: firmas con `pos: Pos`, no `(x, y)`; copiar la casilla de una unidad o
  edificio con `posOf(unit)`; los bordes, con `mapGrid(s).contains(pos)`, `isOnBoard(s, pos)` o
  `grid.atClamped(pos)` (no hay `isInside` fuera de util/grid.ts).
- **Una sola forma por cosa**: eventos con `moveEvent`/`captureEvent` (con su `actor`), el turno de
  una unidad con `rules/unitTurn.ts` (`canStillAct`, `canStillMove`, `canStillFire`, `spendUnit`), el
  dinero con `earn`/`pay` (`rules/funds.ts`), las reglas validas con `SETTINGS_SCHEMA`
  (`core/settingsSchema.ts`), lo que viene de fuera con `util/validation.ts`, proteccion con
  `tileProtection`, casillas alcanzables con `reachableTiles`, si se puede dar un paso con
  `stepAllowed`, recorrer un camino con `traverse`/`moveAlong`, distancias con `distanceMap` (y lo
  que corta el paso, `Blockers`), acercarse con `stepToward` y un `Approach`, desde donde se dispara
  con `fireOrigins`, si hace dano con `canDamage`, a distancia con `isRanged` y si se mueve y
  dispara con `firesAfterMove`, un combate hipotetico con `engagement(...)` (nunca copias de
  unidades), el daño con `damageModelOf`, numeros con `fmtNum`; en
  3D, casillas con `view3d/engine/core/space.ts`, efectos de un momento con `engine/fx/fx.ts`, texto pintado en un lienzo con `newCanvas` y `whenFontLoads` (`engine/core/canvasText.ts`: si no, sale con la letra de reserva), humo y polvo con
  `ParticleSystem` (una clase mas en `PUFFS`) y un suceso animado con su entrada en `EVENT_STEPS`
  (`view3d/systems/events/eventSteps.ts`: sus pasos como datos; un paso nuevo, en `steps.ts` y `STEP_RUNNERS`).
- **Extender sin abrir funciones grandes**: accion nueva = su forma en `GameAction` y en
  `ACTION_SHAPES` (`core/actions/shape.ts`, campo a campo), su suceso en `GameEvent` y su entrada en
  `ACTIONS` (`core/actions/`; y en `UNIT_MENU` si sale en el menu de la unidad, en `SELECTION_MENU`
  si se manda a unas elegidas, y en `EVENT_STEPS` de la vista 3D); lo que se limpia tras cualquier
  accion y cada ronda = entrada en `INVARIANTS` (`core/rules/invariants.ts`); lo que se mira antes
  de cualquiera = entrada en `ACTION_GUARDS`; una pieza de reglas que depende de un ajuste = un
  modulo de reglas (`core/ruleModules/`, entrada en `RULE_MODULES`) que aporta a las listas
  (`RuleHooks`): acierto nuevo = `hitModifiers` de su modulo; paso por ronda = `roundPhases` (con su
  momento; los de siempre en `ROUND_PHASES`); algo que pasa en cada ataque = `combatSteps` (los de
  siempre en `COMBAT_RESOLUTION`, `core/actions/combat.ts`) y lo que apunta en el ataque = su campo en `AttackRecordParts` (`declare module`); quien contraataca = `counterRules`; por
  donde se pasa = `passRules`/`stopRules`; lo que corta un camino = `pathInterruptions` (su nombre
  ampliando `InterruptionKinds`; animacion propia opcional en `INTERRUPTION_ANIMATIONS`); parte del
  resumen de ronda = `roundReportParts` (su forma ampliando `RoundReportParts`); nombre de un modulo
  = `RuleModuleIds` (un modo lo amplia con `declare module`); reparto del daño = entrada en `DAMAGE_MODELS` (ajuste `damageModel`); un modo
  puede traer sus propios modulos (`GameMode.ruleModules`: se resuelven con la partida, `s.ruleset`); las reglas no preguntan por un ajuste (`if (!s.settings.x)`); paso al empezar o acabar cada turno =
  entrada en `TURN_START_PHASES`/`TURN_END_PHASES` (`core/actions/turn.ts`); forma de acabar la
  partida = entrada en `VICTORY_RULES` (`core/rules/victory.ts`) y en la lista de su modo; modo de
  juego = su nombre en `GameModeIds` (model), su entrada en `GAME_MODES` (`core/modes.ts`; la partida
  lo resuelve al crearse, `s.ruleset.mode`, y uno de prueba va en un registro propio que se da a
  `newGameState({ modes })`, sin `vi.mock`), su configuracion en `MatchConfig` y su
  preparacion en `MATCH_SETUPS` (`core/match.ts`); quien juega un equipo = un `Controller`
  (`core/session`); habilidad de unidad nueva = su forma en `AbilityDef`, su validacion en
  `ABILITY_SHAPES` (`content/abilities.ts`), lo que aporta en `ABILITY_HOOKS` y su sitio
  en `ABILITY_ORDER` (`abilities.ts`; el compilador exige las dos);
  lo que cuenta un
  suceso en las estadisticas = entrada en `STAT_COUNTERS` (stats.ts) o `statCounters` de un modulo;
  un ingreso nuevo del fin de ronda = su nombre en `IncomeSources`.
  La IA no tiene variables globales: lo del turno va en `PlayCtx` (equipo, perfil, `paths`,
  `focusFire`); como juega, en su `AiProfile` (pesos, `scoreTerms`, `behaviours`, `turn`), que se le da al
  controlador; como pelea una unidad, un preset de `EngagementPolicy` (`HUNT`, `SHOOT_FROM_HERE`,
  `guardZone`, `fireOnTheWay`); lo que sabe de la partida, una consulta de las reglas
  (`projectedIncome`, `canRepair`, `isEnemyHq`...; los enemigos que conoce y lo que ve, de su vista:
  `knownFoes`, `sightIn`), nunca una copia; lo que un
  equipo no sabe, una entrada en `FOG` (`playerView.ts`); un tipo de orden permanente, su
  linea en `StandingOrderKinds` (model) y sus entradas en `STANDING_ORDER_TYPES` y `STANDING_ORDER_TURNS` («Ir alli» es
  la orden 'goto'). Antes de escribir un bucle o un
  literal, buscar si ya existe la ayuda.
- Tipos estrictos con `noUncheckedIndexedAccess`: para rejillas, `grid.at(pos)` en vez de
  `grid[x]![y]!`. El tamaño del mapa sale siempre del estado (`mapGrid(s)`, `createLayer(s, fill)`,
  `isOnBoard(s, pos)` de `core/mapGrid.ts`): no hay tamaño global; un `!` sobre algo que puede no existir (unidad por uid, seleccion) es un fallo
  esperando a pasar.
- `switch` sobre uniones: con todos los casos o con `default:` explicito (lo pide el lint).
- Nada obsoleto: lo marcado `@deprecated` en los tipos (three.js, Preact, DOM, Web Audio) no pasa el
  lint (`no-deprecated`); se usa lo nuevo. Un apaño a proposito para un navegador viejo va con
  `// eslint-disable-next-line @typescript-eslint/no-deprecated -- el porque`.
- Nunca claves, tokens ni contraseñas en el repo (es publico): lo vigilan gitleaks y la revision de
  Claude en cada PR (README, "Claude en GitHub").
- Las reglas cambiadas respecto al juego de 2013 llevan `[CAMBIO]` en un comentario con el porque.
- Comentarios y nombres de cara al jugador en español, sin tildes en el codigo (si en los textos).
- Vista 3D: cada partida va en su carga de pagina (`gameStart.ts`), asi que no hay que deshacer
  escenas a mano. Nada creado por fotograma en bucles calientes (geometrias, materiales); lo que se
  anima pide `world.animate`/`world.onFrame` en vez de su propio `requestAnimationFrame`.

## Tipos que trabajan por nosotros

El compilador es estricto (`strict`, `noUncheckedIndexedAccess`): que pille los fallos antes que una
partida. Pero un tipo tiene que leerse a la primera, como el codigo (`docs/ESTILO.md`, regla 9).

- **Lo que entra de fuera es `unknown`** (JSON de contenido, partidas guardadas, `localStorage`): se
  comprueba con guardas (`v is number`, `isNumberWithin` y `Checker` de `core/content/check.ts`; `hasGameShape`
  en `core/savedParts.ts`, `SavedGame` hasta que `readSave` la ha comprobado) y solo despues se usa. Nada de `as Tipo` para "convencer" al compilador ni de `any`.
- **Guardas en vez de `!` y de `as`**: para quitar huecos de una lista,
  `.filter((unit): unit is Unit => !!unit)`; si un valor tiene que existir, una funcion
  `asserts value is T` que falle con un mensaje claro es mejor que un `!` que falla lejos.
- **Uniones con discriminante** (`kind`, `type`, `mode`) para cosas que son una de varias, y `switch`
  con todos los casos y `default: return valor satisfies never` (como `view3d/systems/hud/matchMenus.ts`): un caso nuevo
  rompe la compilacion donde falta tratarlo.
- **`satisfies` para comprobar sin perder el tipo exacto**: `{ start: 'load' } satisfies GameStartData`,
  tablas `const X = {...} as const satisfies Record<Clave, Valor>`.
- **Tablas que no pueden quedarse cortas**: `Record<UnionDeClaves, T>` (como `STANDING_ORDER_TURNS`)
  obliga a tener una entrada por caso. Si la lista de claves es un dato, se escribe una vez
  (`const KINDS = [...] as const`) y la union sale de ahi (`type Kind = (typeof KINDS)[number]`).
- **`interface` para formas de objeto** (lo que usa el proyecto), `type` para uniones y tipos derivados.
  Imports de tipos con `type` dentro del mismo import (lo pide ESLint).
- **Genericos con restriccion** solo cuando quitan repeticion de verdad (`Grid<T>`, `minBy<T>`):
  `<T extends ...>` y que se infiera en la llamada, sin escribir `<T>` a mano.
- **Sin gimnasia de tipos**: nada de condicionales anidados, tipos recursivos profundos, builders con
  estados de tipo ni rutas `"a.b.c"` generadas. Si un tipo necesita un comentario largo para entenderse,
  es mejor un tipo mas simple y una comprobacion en el codigo. Ademas ralentizan `npm run check`.
- **Probar un tipo** cuando es una pieza comun: `expectTypeOf(...)` de Vitest en `tests/` (lo comprueba
  `tsc` dentro de `npm run check`), mejor que un `AssertEqual` hecho a mano.

## Antes de dar algo por terminado

```bash
npm run check        # tipos + ESLint + Prettier + tests (lo mismo que pasa GitHub antes de publicar)
npm run format       # si Prettier se queja
npm run dev          # y abrir http://localhost:5173/ (o /?seed=2013) para probarlo jugando
```

- Reescribir sin cambiar comportamiento (refactor): `npm run huella` antes y despues; la "huella
  total" tiene que ser la misma (24 partidas IA contra IA con varias reglas, tamaños y escuadras).
- Cambios de reglas o IA: `tests/aiGolden.test.ts` compara partidas IA contra IA con semilla fija.
  Si falla sin querer cambiar el comportamiento, es un fallo del refactor. Si el cambio es a
  proposito, actualizar con `npx vitest run -u tests/aiGolden.test.ts` y comprobar el equilibrio con
  `npm run balance`.
- Logica nueva en core o en `hudModels`: con su test en `tests/`.
- Graficos: nunca a mano en `public/assets/atlas`; se compilan con `npm run assets` (README, "Graficos").
- Nunca `vite preview`: el juego se prueba con `npm run dev` (docs/AGENTES.md).
