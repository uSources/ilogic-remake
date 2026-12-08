# Plan: la escaramuza de frente

## Estado (2-12-2026)

Fases 1 a 4 hechas (la 2, menos el minimapa) y la 5 empezada: el modo `front` («Frente» en Nueva partida; en el
navegador, `/?seed=2013&mode=front`), con los complejos, las fronteras de los sectores, la reserva y el suministro.
Lo demas, sin empezar. Idea del usuario, hablada el 2-12-2026: una escaramuza con presupuesto en vez de
dinero y con terreno que se conquista, como la Conquista (`docs/IDEAS.md`, 35) en pequeño. Va como
un modo nuevo, «Frente»; si se juega bien y se equilibra, pasa a ser el modo principal. Cada fase es
una PR (o dos), se mide con `npm run balance` antes y después y se puede parar en cualquiera.

## Qué cambia para el jugador

- **No hay dinero.** Cada bando empieza con una **reserva** (un presupuesto de ejército) y saca de
  ella las unidades que quiera, cuando quiera: sin tope de mando. La reserva casi no se repone, así
  que cada baja duele y la partida se acaba sola cuando un bando se queda sin ejército ni reserva
  (la derrota sin ejército, módulo `rout`).
- **El mapa está hecho de sectores.** Los edificios ya no salen sueltos: salen en **complejos**
  prefabricados (una Fábrica con su Fortaleza, un Aeropuerto con su Fortaleza…) y cada complejo es
  un sector, con su frontera pintada en el tablero.
- **El terreno da cuatro cosas:**
  - **Reserva:** cada sector propio suma un poco al día; mucho menos que los ingresos de ahora.
  - **Suministro:** un sector está **conectado** si hay un camino de sectores propios hasta tu Base.
    En uno **aislado** los edificios no curan ni sacan unidades. Cortar el frente del rival es una
    jugada en sí, como las líneas de suministro de la Conquista.
  - **Despliegue:** las unidades de la reserva solo entran por edificios de sectores conectados.
  - **Refuerzos** (8-12-2026): cada complejo da gratis su unidad (Puesto, tanque ligero; Base aérea,
    caza ligero; Pueblo, soldado) en cuanto lo tomas y luego cada pocos días, si está conectado y ya
    no vive la anterior. Sale junto al corazón defendiéndolo. Así no hay que acordarse de sacar
    unidades (lo que se le hacía bola al usuario) sin llenar el mapa ni gastar la reserva.
    Encima del corazón de cada sector pone qué unidad da y, en los tuyos, en cuántos días (o «en
    juego», o «cortado»); de uno enemigo no se dice cuándo. La unidad llega en una caja de
    suministros con paracaídas (lo pidió el usuario: «me hace gracia»).

## Decidido

- **El dinero desaparece** en este modo; solo hay reserva. Dos monedas confundirían.
- **Sectores por complejos**, no casilla a casilla ni por influencia: se calculan (cada casilla es
  del complejo más cercano a pie: las montañas y el agua separan sectores y cada uno queda de una
  pieza, lo que necesita el suministro), no se guardan, se leen claros y conquistarlos es capturar, que ya existe
  y la IA ya valora. Por influencia, las fronteras se mueven cada turno; casilla a casilla, hay que
  guardar estado y la IA lo tiene difícil.
- **Un edificio corazón por complejo** (la Fortaleza; en el tuyo de salida, la Base): quien lo tiene
  se queda el sector. Si contaran todos, un sector a medias no sería de nadie.
- **Pocos sectores:** 8-12 complejos neutrales en 32×32 y 3-5 en 20×20 (mas el de salida de cada
  bando), para que cada uno sea una decisión.
- **Victoria por control, de momento no:** primero ver si la reserva y el suministro acaban las
  partidas solos.
- **Primero un modo aparte** («Frente»); Normal y Rápida no cambian hasta medirlo.

## Propuesta (a confirmar al hacerlo)

- **Complejos como datos** (hecho): `complexes.json`, uno por entrada, sin tocar código para uno
  nuevo; las clases de forma, colocación y efecto, en listas de código (`docs/CONTENIDO.md`,
  «Complejos»). Los de ahora: Puesto (Fábrica), Base aérea (Aeropuerto, como mucho 2), Pueblo (dos
  Ciudades) y Refinería (dos Pozos), con la Fortaleza de corazón; el de salida, Base, Ciudad,
  Fábrica, Pozo y Aeropuerto.
- **Los edificios sin dinero:** el Pozo de petróleo da reserva extra a su sector (la Refinería es el
  complejo que se disputa por la economía); la Ciudad solo cura (si se queda corta, algo de reserva).
  Fábrica y Aeropuerto son por donde entra la reserva; la Fortaleza, defensa y corazón.
- **La reserva se gasta al sacar la unidad** a su precio de siempre (units.json, "cost"): otra
  producción (`Production`, `rules/production.ts`), que ya está pensada para esto (`docs/IDEAS.md`,
  36).

## Fases

1. **Complejos en el generador** (hecho): `src/core/mapgen/complexes.ts`, con los complejos de
   `complexes.json`; la partida apunta los suyos (`GameState.complexes`). Se ponen por tandas, una copia del mismo complejo por equipo a los
   mismos pasos de su Base y con la misma ventaja sobre la otra (2 pasos de tolerancia); lo que no
   llega a una tanda va al medio. Con las reglas de siempre (dinero) y 60 partidas IA contra IA,
   sin ganador el día 60 sube del 47 % al 60 % (`balance/reports/comparar-frente-sueltos-vs-frente-complejos.md`):
   probablemente porque hay menos edificios sueltos que capturar de camino (sin comprobar). No preocupa todavía: la fase 3 cambia la
   economía entera, y ahí es donde hay que medir.
2. **Sectores** (hecho, menos el minimapa): de quién es cada casilla, `sectorGrid`
   (`src/core/rules/sectors.ts`: cada casilla de tierra, del corazón al que se llega antes a pie,
   con lo que cuesta cada terreno y sin el tiempo; `nearestSources`, `rules/distance.ts`), y sus fronteras en el tablero (`systems/board/sectorBorders.ts`, pintadas en el
   suelo por un shader, `engine/terrain/sectorPaint.ts`): líneas del color de quien tiene el sector y grises las de nadie
   (`docs/ESTETICA.md`, «Fronteras de los sectores»). Falta pintarlas en el minimapa.
3. **Reserva en vez de dinero** (hecho): el modo `front` (`GAME_MODES.front`, `core/modes.ts`) fija
   los complejos, quita los ingresos de los edificios, el mantenimiento y el mando, y empieza con
   8 000 de reserva (al principio 15 000: ver «Equilibrio»); cada sector conectado da lo de su complejo al acabar la ronda (módulo `sectorReserve`,
   sobre la lista `incomes` de los módulos, la misma que usan ya los edificios). La reserva es el
   dinero del equipo: se gasta igual al sacar unidades (`PURCHASE`), así que no hace falta otra
   producción ni otra moneda. «Frente» se elige en Nueva partida (no por la red: el servidor aún no
   sabe de otros modos) y `npm run balance -- run --mode front` lo mide. Primera medida (40 partidas
   en 20×20, `balance/reports/frente-reserva.md`): acaban el 87 % antes del día 60, mediana 33 días;
   la IA casi solo saca Soldados (la fase 5). Falta: que la barra de arriba la llame «Reserva» (hoy
   enseña la moneda y «+N al día» como siempre) y un icono propio.
4. **Suministro** (hecho): un sector tuyo está conectado si llega a tu complejo de salida por
   sectores tuyos (`suppliedSectors`, `isCutOff`: `rules/sectors.ts`, con los vecinos de cada sector
   calculados una vez por partida); en uno cortado, o en uno que no es tuyo, tus edificios no curan
   ni sacan unidades (módulo `sectorSupply`, con dos listas genéricas: `healingBlocks` y la nueva
   `productionBlocks`) ni da reserva. En el tablero, sus fronteras van apagadas
   (`docs/ESTETICA.md`). Medido (`balance/reports/frente-suministro.md`): casi no cambia nada, porque
   la IA aún no corta ni protege sectores (fase 5); simular las partidas cuesta un 20 % más.
   Los módulos del modo van en `MODE_RULE_MODULES` (`ruleModules/registry.ts`) y no en `GAME_MODES`:
   tiran de las reglas y las reglas leen el modo (sería un ciclo de imports).
5. **IA** (empezada): al elegir que capturar, valora los sectores en pasos de ventaja, como la Base
   enemiga (`src/core/ai/sectors.ts`, pesos en ai.json): el corazon de un sector cuenta como mas
   cerca, y mas si lo deja conectado; un edificio de un sector ajeno o cortado, como mas lejos. Sin
   complejos todo es 0 (la huella no cambia). Medido cabeza a cabeza en 20×20 (80 partidas, la IA con
   estos pesos contra la misma con ellos a 0, cambiando de bando): gana 39 y pierde 31 (10 sin
   acabar); con pesos el doble de fuertes, igual. **Lo que se ha aprendido:** la eleccion de que
   capturar no decidia las partidas porque los sectores pesaban poco (500-1000 al dia frente a
   15 000 al empezar): ver «Equilibrio».

## Equilibrio (2-12-2026)

La pregunta: ¿importa el terreno? Medida: con la misma IA en los dos bandos, en 20×20, ¿gana quien
tiene mas sectores conectados el dia 10? (160 partidas por configuracion, dos tandas de semillas.)

| Reserva inicial | Por sector | Gana quien lleva mas sectores | Dias (mediana) | Sin acabar |
|---|---|---|---|---|
| 15 000 | 500-1000 (antes) | 41 de 62 (66 %) | 31 | 18 % |
| 8 000 | 1000-2000 (ahora) | 57 de 68 (84 %) | 37 | 25 % |
| 5 000 | 1500-3000 | 21 de 27 (78 %), 80 partidas | 38 | 25 % |

Con 8 000 y lo de cada sector al doble, el terreno decide: quien gana sectores pronto gana la
partida. El precio, partidas mas largas y mas sin acabar (con menos reserva la IA tarda mas en
rematar). Ademas, un sector cortado ya no da reserva, asi que cortar al rival le quita ingresos.

Comparar la IA con y sin los pesos de sectores (cabeza a cabeza) no sirvio para elegir cifras: en
un complejo el corazon esta junto a los demas edificios y las dos IAs acaban capturando casi lo
mismo. Lo que mide si el modo funciona es la tabla de arriba; estaria bien tenerla en
`npm run balance` (ahora se hizo con un script suelto).
6. **¿Modo principal?** Con lo medido y jugado, decidir si «Frente» pasa a ser la escaramuza por
   defecto.

## Preguntas abiertas

- ¿Partidas mas cortas? Con las cifras nuevas duran 37 dias de mediana en 20×20 (objetivo 15-25): lo
  siguiente seria que la IA remate antes (gastar la reserva en lo que gana, no solo Soldados).
- ¿Hay mantenimiento (`upkeep`)? Con una reserva que no se repone quizá sobra.
- ¿Los complejos neutrales traen alguna unidad de guarnición, para que no se capturen gratis?
- ¿Cómo se ve un sector aislado sin tapar el terreno? (`docs/ESTETICA.md`)
