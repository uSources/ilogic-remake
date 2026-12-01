# Plan: la Conquista (la guerra por el mapamundi)

## Estado (30-11-2026)

**Fase 0 hecha**: la guerra está en el núcleo (`src/core/war/`, fachada `core/war.ts`; ver
`docs/ARQUITECTURA.md`, "La guerra de la Conquista") y se juega por texto (`npm run guerra`), con la
IA, guardada y con las batallas resueltas a los dados. Lo siguiente es la fase 1. Recoge la idea 35
de `docs/IDEAS.md` (lo decidido y lo que falta por decidir) y la vuelta entera dibujada en el lienzo
de diseño «Ilogic · Rediseño de Jugar en línea», página «Conquista». Cada fase es una PR o dos, y al
acabar cada una hay algo que se puede jugar o mirar.

## Qué es

Una guerra entera en vez de misiones sueltas. El mundo es una isla partida en territorios, cada uno
de un bando o neutral. Cada territorio es un mapa de batalla hecho a mano, y lo que se gana o se
pierde se pinta en la isla. Se gana tomando la capital enemiga.

Lo decidido con el usuario (idea 35):

- **Equipos, no unidades sueltas.** Se reclutan grupos con nombre y composición fija (Infantería: 4
  soldados y 2 bazucas; Blindados: 2 tanques y 1 tanque ligero; Artillería; Reconocimiento), con
  veteranía que sube ganando y mantenimiento por turno. Se reclutan en el **cuartel general**.
- **Presupuesto por territorio**; las capitales dan mucho más.
- **Líneas de suministro**: lo que no está unido a tu capital por territorios tuyos queda aislado y no
  se reabastece. **El tren** va por ellas (3 territorios por turno); fuera, a pie (1).
- **Moverse cuesta turnos de guerra**; los equipos nuevos salen en la capital.
- **La IA también ataca**, e **inteligencia por niveles**: patrulla gratis, reconocer y espiar.
- **El mapamundi es un tablero 3D** (30-11-2026): la isla en el mar, como el tablero de la partida,
  que se elige y se ordena igual que en ella (las cuatro esquinas, el bocadillo con tallo, las mismas
  teclas).
- **Mapas hechos a mano**, y **en línea, más adelante**.

## Lo que se respeta (de `docs/ARQUITECTURA.md`)

- **La guerra es del núcleo**: TypeScript puro en `src/core`, sin three.js ni DOM, con sus tests y
  jugable por texto. Se guarda aparte de la partida.
- **La guerra solo cambia con acciones**, como la partida: datos que se validan con lo que hay
  (`validate`), se aplican (`apply`) y devuelven sucesos. Así sirven para la pantalla, la IA, el texto
  y, algún día, la red.
- **La IA es un jugador más**: el rojo decide con lo que sabe su bando (su vista, con niebla) y solo
  propone acciones. Las reglas de la guerra no importan su IA.
- **Cada batalla es una partida normal**, en su propia carga de página (`app/gameStart.ts`), creada
  desde una configuración que son datos (`MatchConfig`).
- **Vista 3D por sistemas**: los sistemas deciden sin three.js, el motor dibuja y se hablan por
  puertos (`ports/`). Reutiliza el terreno, el mar, el cielo y las piezas de la partida.
- **Interfaz en estilo C** (`docs/PLAN-ESTILO-C.md`) y la isla según `docs/ESTETICA.md`.
- **Guardado con versión y sin migraciones**, como las partidas (`saveVersion.ts`).

## La vuelta, tal como está dibujada

Los tableros de la página «Conquista», de la fila «Con la A»:

1. **Jugar**: la Conquista va la primera y detrás gira tu isla tal como la dejaste.
2. **Empieza el turno de guerra**: la isla entera; los avisos salen de los territorios en bocadillos.
3. **Un equipo elegido**: en azul, adónde llega en tren; con borde, lo que puede atacar a pie; el
   bocadillo del territorio de destino ofrece Atacar, Reconocer antes y Cancelar.
4. **Niebla**: nubes de voxels sobre lo que no ve ningún equipo tuyo; Reconocer o Espiar.
5. **Líneas de suministro** con L, como un plano de metro (propuesta).
6. **Cuartel general**: la cámara baja a tu capital; reclutar y reabastecer en una lista.
7. **Acabar el turno**: todo se mueve a la vez y salen las batallas.
8. **Antes de la batalla**: el territorio se levanta de la isla; con qué vas y qué te espera.
9. **Tras la batalla**: el territorio cambia de color, sube la veteranía y se ven las bajas.
10. **La guerra es tuya**: la cámara vuelve a donde estaba en el menú.

## Fase 0: la guerra en el núcleo, sin pantalla

Todo lo de la guerra, jugable por texto antes de dibujar nada.

- **Dónde**: `src/core/war/`, con su fachada `src/core/war.ts`, como `rules.ts` o `ai.ts`. ESLint,
  igual que con la partida: la vista y las herramientas importan de la fachada, y las reglas de la
  guerra no importan su IA.
- **El estado** (`war/model.ts`, `WarState`): el mundo, el turno de guerra, el presupuesto de cada
  bando, de quién es cada territorio, los equipos (tipo, nombre, veteranía, sus unidades con su vida,
  su reserva, dónde están y adónde van), lo que sabe cada bando de cada territorio (y de cuándo), las
  batallas pendientes, las semillas y quién ha ganado.
- **El contenido** (`content/wars.json`, uno solo con los tipos de equipo y los mundos, con su
  esquema, resuelto como el resto: `docs/CONTENIDO.md`, "Guerras"). Cada mundo: sus territorios (nombre, bioma, si es capital, lo que da,
  sus vecinos, sus casillas en la isla y su mapa de batalla, en el formato de las misiones), las
  capitales de cada bando, el presupuesto del principio y los equipos con los que empieza cada uno.
  Cada tipo de equipo: su composición, su precio, su mantenimiento y su velocidad a pie.
- **Las acciones** (`war/actions/`, `WarAction` y `dispatchWar`): reclutar, reabastecer, dar la orden
  de ir o atacar (y quitarla), reconocer, espiar y acabar el turno de guerra. Como `dispatch`: las
  comprobaciones comunes, el `validate` y el `apply` de cada una y las invariantes de la guerra
  después. `warActionProblem` pregunta lo mismo sin cambiar nada (de ahí salen los bocadillos).
- **Las reglas** (`war/rules/`), una por tema:
  - **suministro**: qué territorios están unidos a la capital (`suppliedTerritories`);
  - **movimiento**: adónde llega un equipo en un turno (tren por lo unido, a pie fuera) y cuánto
    tarda;
  - **el turno**: cobrar menos el mantenimiento, mover todo a la vez y sacar las batallas (donde
    coinciden equipos enemigos o alguien entra en territorio ajeno);
  - **inteligencia**: qué ve la patrulla, qué da reconocer y qué da espiar;
  - **veteranía** y **victoria** (tomar la capital enemiga).
- **La IA del rojo** (`war/ai/`): con su vista de la guerra (`WarView`, con niebla), propone
  acciones. Primero sencilla: defender lo amenazado, atacar al vecino más flojo y reclutar con lo que
  tenga. Sus números, en el contenido, como `ai.json`.
- **Guardar y leer** (`war/save.ts`): `readWarSave` como `readSave`, con su propia versión y sin
  migraciones.
- **Por texto**: `npm run guerra` (`tools/war/`), como `npm run play`: `status`, `map`, `teams`,
  `recruit`, `order`, `scout`, `end`, `ai`. Mientras no haya batallas de verdad (fase 1), se resuelven
  con una regla simple marcada como provisional.
- **Se comprueba**: tests de cada regla y de cada acción, el cazador de fallos con acciones al azar e
  invariantes de la guerra, y una guerra entera de la IA contra la IA por texto que acaba.

**Cómo quedó** (30-11-2026), lo que no estaba escrito arriba o cambió:

- Las casillas de cada territorio en la isla y sus mapas de batalla aún no están en `wars.json`:
  llegan con la fase 1 (los mapas) y la 2 (la isla).
- **Todos se mueven a la vez, paso a paso** (`war/rules/encounters.ts`). Dos equipos enemigos que se
  cruzan por la misma frontera se encuentran: el más fuerte empuja al otro y pelean en el territorio
  del que salía el más débil (a igualdad, empuja el más antiguo). Quien entra donde ya hay otro dueño
  se para allí, como al entrar en territorio ajeno. Sin esto, dos equipos que se atacaban a la vez se
  cambiaban de sitio sin pelear.
- Los territorios neutrales tienen **guarnición**: un equipo sin bando ni tipo que no se mueve.
- Quien pierde una batalla y sigue vivo **vuelve** por donde vino o a un territorio suyo de al lado;
  si no tiene adónde, se pierde.
- **La IA** (`war/ai/plan.ts`), en orden: reabastecer lo gastado, mirar lo de al lado de su capital,
  defenderla, reclutar el tipo del que menos tiene, reconocer la frontera y atacar lo que más da por
  turno de camino si le llega la fuerza (`attackRatio`). Deja equipos en su capital (`capitalGuard`).
  Sus pesos, en `wars.json` (`ai`).
- Las batallas, a los dados mientras tanto (`provisionalOutcome`, marcado como provisional): gana un
  lado con más probabilidad cuanta más fuerza tiene, y cada uno pierde vida según la del otro.
- La guerra del Cobre es corta: la IA contra sí misma acaba en 5 a 9 turnos. Se equilibra en la fase 4.

## Fase 1: las batallas de la guerra

El puente entre la guerra y la partida de siempre.

- **Un modo nuevo**, `warBattle` (`GameModeIds`, `GAME_MODES` y `MATCH_SETUPS`, como dice
  «Modos y partidas nuevas»). Se gana como una misión: tomar la Base, o quedarse solo. Con su límite
  de días (15, propuesta): si la Base no ha caído, el ataque fracasa y los equipos vuelven.
- **Su configuración** (`WarBattleConfig`): el mapa del territorio, las unidades de cada equipo que
  entra (dónde entran según de qué vecino vienen), las del defensor y la semilla. Son datos sueltos:
  no lee la guerra al prepararse. La saca `battleConfigOf(guerra, batalla)`.
- **Lo que sale**: `battleResultOf(partida)` dice quién ganó, qué queda de cada equipo y cuántos días
  duró, y una acción de la guerra lo aplica (dueño del territorio, bajas, veteranía).
- **Los refuerzos en la batalla**: según se decida (ver «Decisiones abiertas»). Si la fábrica saca de
  la reserva, va por el puerto `production` del modo (`rules/production.ts`), con lo que pide la
  idea de IDEAS.md sobre `ProductionShortage` (el motivo de que no se pueda, que hoy siempre es el
  dinero).
- **Resolver sin jugarla** (propuesta): la IA juega los dos bandos sin pantalla, con la semilla de la
  batalla, como la herramienta de equilibrio. Sustituye la regla provisional de la fase 0.
- **En la pantalla**, aún sin isla: «Jugar la batalla» empieza la partida con `startGame` y, al
  acabar, la pantalla final ofrece «Volver a la guerra», que guarda el resultado en la guerra.
- **Se comprueba**: tests de ida y vuelta (configuración → partida → resultado → guerra), una
  batalla de cada territorio jugada por la IA, y una por la pantalla.

## Fase 2: la isla 3D

La isla dibujada con el motor de la partida, sin interfaz todavía.

- **El motor** (`engine/war/`): la isla con las casillas grandes de cada territorio, con el terreno y
  el decorado de su bioma (`engine/terrain/pieces.ts`); el mar por franjas y los bajíos
  (`surroundings.ts`, `sea.ts`); el cielo y las nubes de bloques (`sky.ts`); los bordes entre
  territorios y el del elegido (como `tileOutline.ts`); los tintes del alcance; las nubes de la
  niebla; levantar un territorio; las piezas de los equipos (los GLB de las unidades, una por equipo,
  con sus estrellas); las flechas (como `intentArrows.ts`) y la capa de líneas.
- **Los puertos** (`ports/war.ts`): pintar la isla tal como se ve (`IsleLook`, datos), las marcas
  (alcance, bordes, elegido) y dónde cae un territorio en la pantalla (para el tallo del bocadillo).
- **Los sistemas** (`systems/war/`): la isla vista por quien mira (`isleScene`: dueños, niebla,
  elegido, alcance, equipos a la vista), la cámara (`StrategyCamera` con los límites de la isla, y
  las tomas de cada pantalla: el cuartel en la capital, la batalla en su territorio), y la entrada
  (clic en un territorio o un equipo, Q y E para girar, L, C, Enter, Esc).
- **La raíz** (`app/war3d.ts`) los junta, y `gameStart` aprende a empezar la guerra.
  `?war=cobre` la empieza directa, como `?seed=` la escaramuza.
- **Se comprueba**: tests de los sistemas sin navegador (como `boardScene` y `strategyCamera`), y la
  isla en el navegador comparada con los tableros del lienzo. Depuración en `window.ilogic3d.war`.

## Fase 3: la vuelta entera en la pantalla

- **La interfaz** (`hud/war/`, en estilo C):
  - las cuatro esquinas: el turno y el presupuesto, el enemigo, el equipo elegido, y «Acabar turno de
    guerra» con el cuartel (C);
  - el bocadillo con tallo en los territorios (el `TileMenu.tsx` de la partida), con lo que diga
    `warActionProblem`;
  - el cuartel general como la lista de la compra (`BuyList.tsx` y su teclado);
  - los avisos al empezar el turno; la niebla con Reconocer y Espiar; la capa L.
- **Acabar el turno**: los movimientos se animan como los sucesos de la partida (una línea de
  tiempo de pasos, `systems/events/`), y después la cola de batallas.
- **Antes de la batalla**: el territorio se levanta, la ficha dice con qué vas y qué te espera, y
  al jugar la cámara baja hasta él antes de recargar con la partida. Al volver, la isla enseña el
  resultado (el color que cambia, lo que se gana, la veteranía, las bajas).
- **El final**: la guerra es tuya (o la pierdes), y la cámara vuelve a la pose del menú.
- **Los sonidos** de la guerra (skill `sonidos`): el turno, el tren, el aviso de batalla.
- **Se comprueba**: la vuelta entera en el navegador, tablero a tablero contra el lienzo.

## Fase 4: el menú y la primera guerra

- **Jugar**: la Conquista la primera, con «Continuar la guerra» si hay una; detrás del menú, tu isla
  en vez de la partida de muestra (tablero 1). La Campaña de 6 misiones se queda para aprender.
- **«La guerra del Cobre»**: el mundo del lienzo, con sus 11 territorios, el mapa de batalla de cada
  uno (skill `nueva-mision`) y los equipos con los que empieza cada bando.
- **Equilibrio** (skill `equilibrar`): guerras enteras de la IA contra la IA, con las batallas
  resueltas sin jugarlas, para medir cuánto duran, quién gana y cómo va el presupuesto; se ajustan
  precios, ingresos y mantenimiento.
- **Notas de parche** y la entrada en «Aprender».

## Lo que no se hace (y por qué)

- **En línea**: decidido para más adelante; es mucho más complejo y antes tiene que estar la de una
  persona. Las acciones como datos y las configuraciones de batalla sueltas lo dejan preparado.
- **Mundos o mapas generados**: decidido a mano, como las misiones.
- **Unidades sueltas en la guerra**: decidido que son equipos.
- **Las otras formas del mapamundi** (plano con lista de frentes, plano de metro): descartadas el
  30-11-2026 (IDEAS.md, «Descartado»). Lo bueno del plano de metro queda en la capa L.

## Orden y tamaño

| Fase | Qué deja | Tamaño |
|---|---|---|
| 0 | La guerra jugable por texto, con la IA y guardada | Grande: 2 o 3 PRs |
| 1 | Batallas de verdad, por texto y por la pantalla | Mediana: 1 o 2 PRs |
| 2 | La isla 3D en el navegador (`?war=cobre`) | Grande: 2 PRs |
| 3 | La vuelta entera en la pantalla | Grande: 2 o 3 PRs |
| 4 | En el menú, con la guerra del Cobre equilibrada | Mediana: 1 o 2 PRs, mucho contenido |

La 0 y la 1 no tocan la pantalla de la partida y se pueden hacer mientras sigue el estilo C. La 2
puede empezar en cuanto la 0 tenga el estado y el contenido del mundo.

## Decisiones abiertas

Tomadas al empezar la fase 0 (las propuestas; se pueden cambiar):

- **Todas las batallas** que salgan en un turno, una detrás de otra.
- **Las velocidades** de la idea 35: Reconocimiento 2 a pie, el resto 1, y el tren 3 (en `wars.json`).
- **Los que se cruzan se encuentran y empuja el más fuerte** (ver «Cómo quedó», en la fase 0).

Antes de la fase 1:

- **¿La fábrica como entrada de refuerzos?** (la propuesta de la idea 35: en la batalla no se compra
  con dinero, se saca de la reserva de tus equipos). Si no, en la batalla se compra como siempre.
- **¿Se puede resolver una batalla sin jugarla?** Y si se puede, ¿también las defensas?
- **El tamaño de los mapas de batalla**: los bocetos dicen 24×24; la escaramuza usa 32.
- **El límite de días de un ataque** (15 en los bocetos).

Antes de la fase 4:

- **¿Cuánto dura una guerra?** (en turnos de guerra y en horas de juego).
- **¿Se puede cambiar alguna unidad de un equipo?**
- **El nombre**: «Conquista» en el lienzo, y que vaya la primera en Jugar.

## Cómo se comprueba (cada fase)

- `npm run check`, siempre.
- El núcleo: sus tests, `npm run guerra` y el cazador de fallos con las invariantes de la guerra.
- La pantalla: `npm run dev` con `?war=cobre`, mirándolo en el navegador contra los tableros del
  lienzo (página «Conquista»), y `window.ilogic3d` para depurar (`docs/AGENTES.md`).
- Lo que se haga sale de la idea 35 de `docs/IDEAS.md` y va a las notas de parche.
