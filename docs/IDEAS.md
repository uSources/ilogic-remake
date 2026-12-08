# Ideas pendientes

Lista viva de lo que se ha hablado para Ilogic y aún no está hecho (o se descartó, y por qué). Se
actualiza al terminar cada cosa: lo hecho sale de aquí y va a las notas de versión (`CHANGELOG.md`).

Estado a 26 de noviembre de 2026, con la versión 0.18.0 publicada: el juego en línea ya está
(«Jugar en línea» y «Buscar rival»; lo que le falta, en la idea 15). El foco sigue siendo que la
vista 3D tenga lo que tenía el 2D, con su forma por sistemas (`docs/ARQUITECTURA.md`, "Vista 3D"),
y un núcleo PvE bueno.

## En marcha

- **La partida por pulsos** (cada ronda es un pulso que pasa solo, play y pausa con E, pausa
  inteligente y órdenes con una rueda en la casilla; como Paradox o FTL): prototipo en
  `/?seed=2013&pulsos`, plan en `docs/PLAN-PULSOS.md`.

## Plan escrito, sin empezar

- **Una IA más humana** (planes que duran, mapas de influencia, memoria, personalidades y
  dificultad): plan por fases en `docs/PLAN-IA.md`, para revisar antes de tocar código. Recoge
  también las ideas 1 (partidas que acaben) y 3 (dificultad).
- **La escaramuza de frente:** sin dinero, con una reserva que casi no se repone, y el mapa
  hecho de sectores (complejos de edificios) que dan reserva, suministro y por dónde desplegar. Como
  la Conquista (35) en pequeño. Plan por fases en `docs/PLAN-FRENTE.md`.

## Vista 3D (lo que tenía el 2D y aún falta)

El juego pasó de 2D (Phaser) a 3D (three.js, `src/view3d/`). Las reglas, la IA y la interfaz HTML
son las mismas, pero la vista 3D aún no deja hacer todo. La ayuda de la partida solo cuenta lo que
ya hace la vista 3D: al portar cada cosa, añadir su fila (`src/i18n/*/help.ts`).

19. **Tutorial y paneles de misión.** Las piezas están (el panel, `hud/game/MissionPanel.tsx`, y
    los pasos del tutorial, `campaign.ts`), pero la partida 3D nunca rellena `mission` en la
    interfaz: hoy el objetivo solo sale en la pausa.
20. **Repetir el turno enemigo**: con el registro de la sesión (`replaySession`), como hacía el 2D.
21. **El dedo:** el pellizco está hecho (`controls/gestures/pinch.ts`, dentro de `PointerGestures`),
    pero la vista 3D usa su propio `pointerInput.ts` y no lo tiene (idea 33). Girar con dos dedos,
    aún no (`docs/PLAN-MOVIL.md`).
22. **Laboratorio de animaciones** (se quitó con el 2D; para los modelos está `units3d.html`).
24. **Edificios con explanada delante** (como en Advance Wars): rehacer los seis en Ashfox ocupando
    la mitad de atrás de la casilla, para que la unidad de encima quede delante sin tener que
    encogerlos ni moverlos a una esquina (ahora lo hace `sharedTile.ts`). Para cuando se retoquen los
    modelos; no corre prisa (`docs/ESTETICA.md`, «Tamaños en el tablero»).
37. **La boca del arma también en el tablero.** La escena de combate ya saca cada bala del nodo
    `muzzle` de su modelo (`engine/battle/bullets.ts`); en el tablero el disparo sigue saliendo de un
    punto fijo encima de la pieza (`muzzleOf` en `engine/fx/spots.ts`). Se dejó para luego porque en
    el tablero las piezas se ven pequeñas y no se nota, y con la escena de combate activada casi no se
    ve ese disparo; sería que `muzzleOf` buscara ese nodo en el modelo de la pieza.
38. **Las armas también en el tablero.** En la escena de combate cada unidad dispara con su arma: su
    pieza 3D, recta, en arco o cayendo, con estela o en ráfaga (`systems/battle/weapons.ts` y
    `bulletFlight.ts`); en el tablero el disparo sigue siendo un cubito que va recto o en arco
    (`projectile` en `engine/fx/fx.ts`). Se dejó para luego por lo mismo que la idea 37: en el
    tablero el disparo se ve pequeño y con la escena activada casi no se ve; sería que el paso
    `projectile` llevara el arma del que dispara y volara su pieza por sus tramos.
39. **Cómo cae cada clase de unidad en la escena de combate.** Hoy toda figura que cae explota igual
    (`FALL` en `engine/battle/figureMoves.ts`), también la infantería, y eso lo decide el motor.
    Sería un dato del sistema por forma de moverse (los soldados, polvo; los vehículos, la explosión;
    los aviones, humo al caer), como lo que se ve de cada disparo (`systems/battle/shotEffects.ts`).
    Se dejó al pasar los efectos de los disparos a datos porque cambia cómo se ve: falta decidirlo
    (`docs/ESTETICA.md`).

## Vida en los biomas

El pantano (luciérnagas, ranas), el bosque (hojas, ardillas, ciervos, pájaros), el desierto
(remolinos, lagartijas, bolas rodadoras, buitres), la nieve (copos que brillan, pingüinos, focas) y la
llanura (mariposas, conejos, peces, bandadas en V) ya tienen la suya y el sistema común está hecho
(`src/view3d/engine/life/`; cómo se ve, `docs/ESTETICA.md`, «Lo que vive en cada bioma»). Falta, cada
cosa en su PR:

29. **Pantano:** libélulas y burbujas en el agua turbia.
30. **Que reaccionen a la partida:** los pájaros salen volando cuando una unidad entra en el bosque,
    las ranas se tiran al agua si pasa un tanque y los pingüinos se deslizan al acercarse alguien.
    Los sucesos (`systems/events/`) avisan al motor por un puerto (algo como
    `life.disturb(casilla)`), sin que el motor sepa de reglas.

## Jugabilidad

1. **Que la IA remate.** El tope de mando por edificio y la derrota sin ejército bajaron las partidas
   IA contra IA sin ganador al día 60 del 88 % al 56 % (`balance/reports/frente-estancado.md`). En las
   que quedan, el que gana tiene 3-6 veces más ejército pero asedia la Base solo con aviones y
   vehículos, que no capturan, y sus soldados están lejos. Falta que la IA, con la guerra ganada, lleve
   soldados a la Base (en transporte si hace falta) y escolte el asalto. Ojo: prohibir que los que no
   capturan aparquen en edificios enemigos empeora, porque taponar las fábricas del rival le sirve.
2. **Ejércitos más pequeños.** El tope de mando ya no es fijo (10 más 3 por edificio); queda ver si
   conviene que cada unidad pese más (menos base o menos por edificio) para que haya menos que mover.
   Medir antes con `npm run balance`.
3. **Dificultad en «Nueva partida».** Fácil: la IA empieza con menos dinero y sin
   curarse. Normal: como ahora.
4. **Partidas aún más cortas.** «Rápida» ya es 20×20 con 20 días; queda un mapa pequeño (12×12),
   con menos dinero, para partidas de ~10 días.

## Campaña: la guerra por el mapamundi

35. **La campaña como una guerra entera, no misiones sueltas.** Idea del usuario (24-11-2026); los
    conceptos de pantalla están en el lienzo de diseño «Ilogic · Rediseño de Jugar en línea»,
    páginas «Conquista» (en estilo C) y «Campaña: mapamundi» (los primeros bocetos).
    - **El mapamundi**: el mundo partido en territorios (regiones), cada uno de un bando o neutral.
      Cada territorio es un mapa de batalla. Lo que se gana o se pierde se pinta en el mapamundi.
    - **El mapamundi es un tablero 3D** (decidido el 30-11-2026; la A de la página «Conquista»): una
      isla en el mar, como el tablero de la partida, siempre a la vista. Se elige y se ordena como en
      la partida: las cuatro esquinas, el bocadillo con tallo que sale de los territorios y las mismas
      teclas. En el lienzo está la vuelta entera dibujada así. Propuestas de esos bocetos: la cámara
      no sale de la isla (el cuartel general es la cámara en tu capital, y la batalla empieza con el
      territorio levantándose de la isla y la cámara bajando hasta él); la niebla son nubes de voxels
      sobre los territorios; las líneas de suministro se ven con la tecla L, como un plano de metro;
      el modo se llama «Conquista» y va el primero en Jugar; y si un ataque no toma la Base en 15
      días, los equipos vuelven.
    - **Turnos de guerra**: en cada uno se elige qué territorio atacar (uno vecino de los tuyos) o
      dónde defender, y se juega esa batalla con las reglas de siempre.
    - **Recursos**: cada territorio da presupuesto por turno de guerra; las **capitales** dan mucho
      más. El presupuesto se gasta en el **cuartel general** (decidido), al estilo de Heroes &
      Generals.
    - **Equipos, no unidades sueltas** (decidido): se compran grupos con nombre y composición fija
      (Infantería: 4 soldados y 2 bazucas; Blindados: 2 tanques y 1 tanque ligero; Artillería;
      Reconocimiento…) y se asignan a los frentes (atacar, defender, guarnición). En la batalla son
      sus unidades de siempre; el equipo solo existe en la capa de la guerra. La veteranía es del
      equipo, que sube de nivel ganando batallas, y cuesta mantenimiento por turno de guerra.
    - **La fábrica como entrada de refuerzos** (propuesta): cada equipo trae unidades en el campo y
      otras en reserva; en la batalla no se compra con dinero, la fábrica o la Base saca unidades de
      la reserva de tus equipos, hasta que se acaba. Al volver, las bajas se pagan con el presupuesto
      (reabastecer).
    - **Líneas de suministro** (decidido; al usuario le encanta): un territorio sin camino de
      territorios propios hasta tu capital queda aislado y no puede reabastecer a sus equipos.
      Cortar el frente enemigo por el medio es una jugada en sí, sin ir a por su capital; y lo mismo
      te lo puede hacer la IA.
    - **Moverse cuesta turnos de guerra** (decidido): un equipo avanza un territorio por turno y,
      mientras viaja, no combate; en el mapamundi se ve con su flecha y «llega en N turnos». Cada
      tipo tiene su velocidad (Reconocimiento e Infantería motorizada, 2; Infantería y Blindados, 1).
      Los equipos nuevos aparecen en la capital y tienen que llegar al frente: no se puede comprar
      defensa en el mismo territorio atacado, hay que preverlo. Propuesta de turno: los dos dan
      órdenes, todo se mueve a la vez y hay batalla donde coinciden equipos enemigos o alguien entra
      en territorio ajeno.
    - **El tren va por las líneas de suministro** (decidido): dentro de tu territorio conectado a la
      capital, los equipos van en tren, 3 territorios por turno; fuera, a pie. Cortarle el frente al
      rival también le frena los refuerzos, y un territorio recién conquistado aún no tiene vía.
    - **La IA también ataca** (decidido): el rojo mueve sus frentes, así que hay que repartir entre
      atacar y defender lo que ya es tuyo.
    - **Inteligencia** (decidido): saber qué hay en un territorio antes de atacarlo o qué trae quien
      te ataca. Por niveles: patrulla gratis si hay un equipo de Reconocimiento en un vecino
      (cuántos y de qué tipo, a grandes rasgos), reconocimiento pagado (todas las unidades) y espía (además, su
      veteranía y lo que piensa hacer). La IA también sabe de ti lo que haya visto.
    - **Se gana conquistando la capital enemiga.** Perder la propia es perder la guerra.
    - **Mapas hechos a mano**, el mapamundi y el de cada territorio (decidido): la guerra es
      contenido diseñado, como las misiones (skill `nueva-mision`).
    - **En línea, más adelante** (decidido): la misma guerra entre dos personas es mucho más
      compleja de hacer; primero la campaña de una persona.
    - **Qué reutiliza**: cada batalla es una partida normal (`createMatch` con su mapa, las
      unidades asignadas y su objetivo), así que lo nuevo es la capa de encima: el mapamundi, sus
      turnos, el cuartel general y la inteligencia, en `src/core` y guardada aparte de la partida.
    - **Preguntas abiertas**: ¿la fábrica como entrada de refuerzos? ¿se
      puede cambiar alguna unidad de un equipo? ¿cuántas batallas por turno de guerra? ¿se puede
      resolver una sin jugarla (la IA juega los dos bandos)? ¿cuánto dura una guerra? ¿la campaña de 6
      misiones de ahora se queda como tutorial antes de la guerra?

## Equilibrio

10. **Soldado 1500 → 2000.** `npm run balance` decía que el Soldado (1,6×) y el Caza ligero (2×)
    rendían demasiado para lo que cuestan, y el Jeep (0,4×) y el Motorizado (0,3×) muy poco. El Jeep
    (4000) y el Caza ligero (15000) ya tienen el precio que proponía; falta el Soldado y volver a
    medir, sobre todo el Motorizado.

## PvP (más adelante: primero un núcleo PvE bueno)

El juego por turnos le va bien al PvP asíncrono, y el núcleo ya ayuda: es determinista con semilla
(los dados van en la partida), la partida es JSON, se puede repetir un turno y todo lo que hace un
jugador es una acción (datos) que pasa por `dispatch`, con sucesos completos: lo que mandaría y
recibiría un cliente. Por fases, para no apostarlo todo de golpe:

15. **Lo que le falta al juego en línea.** Ya está entero: el núcleo habla por la red (`src/core/net`,
    `docs/ARQUITECTURA.md`, "Red"), el servidor (`server/`, en Cloudflare Workers o en Node), la
    pantalla («Jugar en línea», `src/net`; en la vista 3D, `OnlinePlay`) y «Buscar rival», por turnos
    o en vivo (`server/src/matchmaker.ts`). Decidido: el servidor manda (las acciones pasan por la
    sesión como las de cualquiera, la IA rival y los dados juegan allí) y un cliente nunca recibe
    más que la vista de su equipo (si no, se puede mirar a través de la niebla). Queda:
    - **Un tope para pedir asiento con el código** (`POST /rooms/:code/seat`, hoy sin tope por IP):
      quien sabe el código de una sala que espera puede gastar sus asientos libres, y el código es el
      único secreto. Las de la búsqueda no se reparten, pero su código sale en «Mis partidas» de los dos.
    - **Lo que queda del lienzo de diseño** «Ilogic · Rediseño de Jugar en línea»: en la sala, sus
      reglas en chapas y «Cambiar reglas» (el vestíbulo aún no las sabe: `LobbyInfo` no las trae); en
      «Mis partidas», la barra de lo que queda de turno, que pide saber cuánto dura.
    - **Avisos fuera de la pestaña**: hoy solo cambia el título (`view3d/systems/net/turnNotice.ts`).
      Notificaciones del navegador, más aún con «Buscar rival» por turnos, que empieza sin que estés.
    - **Que el final sepa las cuentas de todos**: cada uno solo ve las suyas (`withoutBooks`,
      `core/playerView.ts`), así que en la pantalla final las del rival salen a 0 y su gráfica del
      valor del ejército solo tiene el último día. Al acabar ya no hay nada que esconder y la sala
      podría mandar la partida entera.
17. **Clasificatorias** (emparejamiento, Elo, temporadas): solo si lo anterior consigue jugadores.

Para competir hará falta: equilibrio estricto, mapas simétricos o probados (los de azar
dan algo de ventaja a una salida) y quizá una opción "sin azar" en el daño. El PvE se queda: enseña a
jugar y es lo que hay cuando no hay rival.

## Monetización (si llega)

Sin pagar para ganar, sobre todo con PvP: nada que afecte a la partida se vende suelto.
- **Lo más limpio:** web gratis como demo (parte de la campaña y escaramuza) y pago
  único por la versión completa en itch.io, Steam (aplicación de escritorio) o Google Play (la app
  instalable envuelta). En la web es casi imposible cobrar: el juego es un fichero que se copia.
- **Después:** expansiones de campaña (misiones nuevas), y cosméticos (aspectos de unidades, colores,
  temas de mapa, el estilo 2013 como pack).
- **Nunca:** cajas de botín o gacha, monedas premium, energía, anuncios que cortan la partida.
- Antes de cobrar: derechos del Ilogic original, facturación e IVA.

## Sonido

- **Bucles de unidades paradas**: el rotor del helicoptero, el fuego de las muy dañadas, el radar del
  antiaereo (un emisor mas del ambiente, que se mueve con su pieza).
- **Musica**: `enemy_turn` mientras juega el rival y jingles de victoria y derrota en vez de los efectos
  (`MusicTrack`, `src/audio/music.ts`).
- **Mas momentos con sonido**: subir de rango, el botin, la torreta del aerodeslizador... (inventario en
  `docs/PLAN-SONIDO.md`).
- **Silencio tras un trueno cercano.** Con mal tiempo los animales ya bajan o se callan
  (`ANIMALS_IN_WEATHER`, `systems/sound/ambience.ts`); falta que un trueno cerca los deje en silencio
  de golpe unos segundos.

## Técnico

12. **Mando (gamepad).** Un adaptador más en `src/controls`; el hueco queda preparado en la PR #50
    (`docs/ARQUITECTURA.md`, «Mandos»).
31. **Migrar las partidas guardadas al publicar.** Hoy un cambio de formato sube `SAVE_VERSION` y las
    partidas de antes se descartan (`core/saveVersion.ts`): vale mientras el juego no ha salido. Con
    jugadores, perder su partida al actualizar es un fallo; antes de la 1.0, decidir si se migra
    (una función por versión, probada con `tests/fixtures/saves`) o se avisa.
32. **La partida 3D como clase.** `playMatch` (`view3d/app/match3d.ts`) aún tiene unas 270 líneas: lo
    que queda se conecta entre sí (publicar, la sesión, las órdenes, la pausa, la entrada). Una clase
    `Match3d` con un método por cosa lo partiría sin parámetros enormes; hay que probarla jugando.
33. **Un solo puntero.** `controls/pointer.ts` (`PointerGestures`, puro y con test) y
    `view3d/systems/input/pointerInput.ts` hacen lo mismo dos veces; pasar la vista 3D al primero
    (y con él, el pellizco de la idea 21).
34. **Funciones largas que quedan** (más de 40 líneas, sin contar `playMatch`): `Minimap`,
    `CreateRoom`, `FriendsCard` y `Searching` (`hud/menus/Online.tsx`), `RenameSquad`, `controls` de
    la ayuda (`i18n/*/help.ts`), `buildTerrain`, `installPointer` y el constructor de `MenuFlow`.
    Cuando se toquen, partirlas; luego se puede poner `max-lines-per-function` en ESLint como ya
    está `max-depth`.
36. **La segunda producción** (lo que la revisión de la PR #195 dejó para entonces). Cuando haya otra
    forma de sacar unidades que comprar (la fábrica que saca refuerzos de la reserva, idea 35):
    ampliar `ProductionShortage` (`rules/production.ts`) con su motivo y repasar los sitios que
    suponen que lo que falta es dinero, de los que el compilador no avisa: `buyBlockedText`
    (`ui/models/economy.ts`, cuyo `default` diría que el ejército está lleno), el «faltan N» y el «Te
    quedan N» de la lista de compra (`view3d/systems/turn/buyItems.ts`) y lo que la IA se plantea
    aunque aún no lo pueda pagar (`ai/production.ts`). Y renombrar `buyBlock` (`rules/economy.ts`), que ya pregunta a
    la producción de la partida y no solo a la compra (`productionBlock` o parecido).

## Descartado (y por qué)

- **La banderola de tela del cambio de turno** (interfaz 2, «caja de juguete»; quitada el
  28-11-2026). Caía de una barra de madera con el día y «Tu turno», en el color del bando. Era lo
  último de plástico y tela en la partida, con todo lo demás ya en estilo C. La sustituye la franja
  oscura del tablero 11, que además anuncia el turno del enemigo. Se comparó con capturas: la franja
  sola y la franja solo en el turno enemigo (con la banderola en el tuyo).
- **Una franja que se queda todo el turno del enemigo** (como dibuja el tablero 11, el mismo día).
  Tapa el centro del tablero, justo donde se ven sus movimientos y ataques. Entra y se va; lo que
  queda a la vista es «Turno enemigo» en la barra de arriba.
- **Corona de texto para lo que sale de una casilla** (B del lienzo «Lo que sale de las casillas»,
  26-11-2026). Las opciones saltaban en arco por encima de la casilla. Gustaba, pero con 5 o 6 opciones
  y textos largos («Orden: defender allí») el arco se abre mucho, y con el teclado moverse por un arco
  es raro. Se quedó el bocadillo con tallo (A). De la B se quedaron las cifras de la previsión, que
  suben de la casilla.
- **Cartel que se levanta de la casilla** (C, el mismo día). Va plantado en el tablero con su sombra,
  pero al girar la cámara el palito y la sombra no siguen la perspectiva, y levantarse con rebote
  cansa a la décima vez.
- **«Esperar» y «Cancelar» en el bocadillo de la unidad** (tablero 8 del lienzo «Todo en estilo C»,
  26-11-2026). Esperar ya es dejar la unidad (espera sola al soltarla) y está en la rueda; cancelar es
  Esc o tocar fuera. Con ellos, el bocadillo saldría siempre, también cuando no hay nada que decidir.
- **Munición y combustible en la ficha de la unidad elegida** (el mismo tablero): el juego no los
  tiene.
- **«Capturar» apagado en todas** (el mismo día). En las que no capturan (un tanque) no dice nada que
  no se sepa, y en un soldado sin nada más que hacer abriría el bocadillo solo para decir que no
  puede, cada vez que se mueve. Sale apagado en las que capturan y solo si el bocadillo ya sale.
- **La compra en abanico** (fichas crema con retrato, nombre y precio alrededor de la fábrica, y en el
  centro la chapa de la señalada; `BuyFan.tsx` y `fanAround`, de la interfaz 2, quitados el
  26-11-2026). Era lo último del diseño anterior en la partida. Con las diez unidades de la fábrica
  daba la vuelta entera, tapaba el tablero de alrededor y con las flechas no había un orden claro que
  seguir. La sustituye la lista de texto a la derecha del tablero 10 (`docs/ESTETICA.md`). Tampoco va
  en el bocadillo con tallo: con diez unidades no cabe encima ni debajo de la casilla, se aparta, la
  tapa y el tallo no se ve (se comparó con capturas).

- **Fábrica automática** (comprar sola al terminar el turno, con posturas, reserva y resumen): llenaba
  el mapa de unidades que luego había que mover y se gastaba el dinero. Saber qué comprar es parte
  del juego: si compras mal, lo pagas.
- **«Comprar otra vez»** (repetir la última compra a un toque): comprar no es un problema que haya que
  resolver.
- **Consejero** (botón «¿Qué hago?» que marca la mejor jugada): no gustó.
- **Puntos de control** (zonas de 3×3 que daban dinero cada ronda, PR #47; quitados el 25-11-2026):
  repetían lo que ya hacen las ciudades (pagaban lo mismo, 1000, y hay 8-11 ciudades neutrales por
  mapa), pero se tomaban sin capturar y con cualquier unidad, y se disputaban aparcando una unidad
  barata. No daban nada que un edificio no dé, así que no se leían en la partida aunque se marcaran.
- **Reloj por turno** (`?reloj=N`, probado el 6-12-2026): mete prisa a movimientos que no se pueden
  deshacer y no quita trabajo; lo que se buscaba son los pulsos (`docs/PLAN-PULSOS.md`).
- **Piloto automático** (la IA juega tu turno entero): sería ver a la IA jugar contra sí misma.
- **«Auto» sin destino y «defender aquí» suelto:** sustituidos por las órdenes con destino de #46;
  costaba entender qué hacían.
- **Curar cuesta dinero:** se entiende mal que te quiten dinero sin hacer nada; en su lugar, «bajo
  fuego» (quien recibe un ataque no se cura esa noche).
- **Rediseño del móvil V1-V5:** en un móvil real se veía peor que antes (márgenes negros, textos
  montados). Solo se quedaron dos arreglos (letra 5/8 y la ayuda cortada).
- **Interfaz «Bandeja de juguetes»** (dirección B del plan de la interfaz 2, al estilo Polytopia):
  mete una pieza más que sube y baja. Se eligió la «mesa de juego» (`docs/PLAN-INTERFAZ-2.md`).
- **Interfaz «Cuartel del general»** (dirección C, al estilo Advance Wars y Fire Emblem): vuelve a
  poner información fija en pantalla, justo lo que se quitó en la 0.12.0.
- **Línea de ayuda fija sobre el tablero** («Clic o Enter: elegir…», del tablero «Partida: tu turno»
  del lienzo del estilo C; descartada con el usuario el 26-11-2026). Nombra teclas que en el juego
  hacen otra cosa (Q es la orden de atacar, no girar la cámara) y vuelve a poner texto fijo en
  pantalla, lo que se quitó en la 0.12.0. Las teclas ya salen junto a lo que hacen (Esc en el botón
  de pausa, Tab en «N sin mover») y en «Cómo se juega».
- **Las fichas crema de la partida** (cambiadas en la fase 3 del estilo C, #217, el 26-11-2026). La
  barra de arriba, «Fin del turno» y el botón ☰ eran fichas crema que no casaban con el texto sobre
  el tablero de Inicio, la pausa y el final. La ficha de la casilla salía junto a ella al parar el
  ratón 400 ms: tapaba lo de al lado y hacía esperar. Ahora va fija abajo a la izquierda y sale al
  momento.
- **Generales** (un general por equipo, con una ventaja fija, una barra que se cargaba con el combate y
  poderes como el ataque aéreo o el reconocimiento): casi no se usaban y la IA apenas los aprovechaba.
  Se quitaron del juego; siguen en el historial de git si algún día vuelven.
- **Barra de vida en las unidades:** con las cifras nuevas de la letra del juego se lee bien; no hace
  falta.
- **Edificio semitransparente con una unidad encima:** se probó y quedaba un borrón; en su lugar,
  unidad y edificio a esquinas distintas de la casilla.
- **Infantería en pelotón** (2 o 3 soldaditos, como en Wargroove): se perdería el soldado chibi con
  detalle, que es el estilo del juego; con las unidades más pequeñas ya se lee bien.
- **Peana del color del equipo bajo cada unidad** (como una figurita, para que no se confunda con lo
  que tiene detrás de su color): se probó y no gustó.
- **Casillas más grandes:** en 3D es encoger todo lo de encima y acercar la cámara. Con la misma
  cámara las unidades quedaban demasiado pequeñas; acercándola cabía mucho menos mapa, y el relieve
  no cambia. Lo que sí daba claridad era que el decorado tapara menos (se encogió al 0,82) y empezar
  con la cámara algo más cerca (`docs/ESTETICA.md`).
- **Botón para abrir y cerrar el minimapa:** mejor siempre abierto (también en el móvil) y que crezca
  al pasar el ratón o al tocarlo; la tecla M lo sigue cerrando.
- **Sonido al crear la sala y al irse alguien** (`room_created`, `player_left`): crear la sala es tu
  propio clic, que ya suena; y en plena partida el servidor no dice que alguien se va (solo el final,
  con `abandoned`), así que solo sonaría en el vestíbulo, donde casi no pasa. Los demás de la partida
  en línea sí suenan (`docs/ARQUITECTURA.md`, «Lo que suena»).
- **Otras formas de Escaramuza en estilo C** (lienzo, página «Escaramuza y Campaña», 26-11-2026). Se
  eligió la A: todo en una lista, con el modo como una opción más (`docs/PLAN-ESTILO-C.md`, fase 2).
  - B, «los modos son la lista»: Normal, Rápida y Personalizada eran entradas, como en Inicio, y Enter
    en una empezaba ya. Personalizada abría otra lista con sus nueve ajustes y su «Empezar», así que
    había dos listas y dos «Volver».
  - C, «lista corta y las reglas a la vista»: las nueve reglas siempre en otra ficha, también las de
    Normal y Rápida. Eran dos fichas a la derecha, y para cambiar una regla había que entrar en ella.
- **Otras formas de Campaña en estilo C** (el mismo lienzo). Se eligió la C, el camino de misiones,
  que deja ver de un vistazo lo hecho, la siguiente y lo cerrado.
  - A, «lista y ficha de la elegida»: una lista de texto como la de la pausa, sin camino. Lo hecho y
    lo cerrado solo se leían en la nota.
  - B, «la elegida se abre en la lista»: lo que se cuenta de la elegida iba en la propia lista. Se lee
    en el mismo sitio, pero la lista salta al moverse.
- **Otras formas del mapamundi de la Conquista** (lienzo, página «Conquista», 30-11-2026). Se eligió
  la A, el mundo como tablero 3D, que se elige y se ordena como la partida (idea 35).
  - B, «plano desde arriba, con la lista de frentes»: el mapa plano, como el minimapa, y lo que pasa
    en cada frente en una lista de texto aparte. Se parece menos a la partida, y los frentes se leen
    en la lista en vez de verse en el mapa.
  - C, «plano de metro»: solo las líneas de tren y cuántas paradas hay hasta cada sitio; el terreno
    no se ve. Lo bueno, ver las líneas de un vistazo, sigue en la A como capa con la tecla L
    (propuesta).
