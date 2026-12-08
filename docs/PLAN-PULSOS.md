# Plan: la partida por pulsos

## Estado (6-12-2026)

Prototipo detrás de la dirección: `/?seed=2013&pulsos`. Hablado con el usuario el 6-12-2026: los
turnos se le hacen bola (se le olvida dar órdenes y sacar unidades, hay que estar atento a demasiadas
cosas) y le gustan el tiempo real por pulsos y la pausa inteligente al estilo de Paradox o FTL. Un
reloj por turno se probó y se descartó el mismo día: en un juego por turnos cada movimiento es
definitivo, así que meter prisa solo hace equivocarse antes.

## La idea

Los juegos de Paradox no son tiempo real de verdad: por dentro van a pasos (horas o días) y tú pausas
para dar órdenes. Aquí **cada ronda es un pulso**:

- **Play:** las rondas pasan solas. Tus unidades cumplen sus órdenes permanentes (ir allí, atacar,
  capturar, defender), que ya existen y se cumplen solas al empezar y acabar el turno; el enemigo
  juega su turno de siempre.
- **Pausa (E, la tecla de acabar el turno, o P):** se para al acabar el pulso en curso; das órdenes, las cambias o las quitas, compras
  y vuelves a darle a play. Las órdenes son **intenciones** que se cambian cuando quieras, no
  movimientos definitivos.
- **Pausa inteligente:** el juego se pausa solo cuando pasa algo que pide una decisión.
- **Órdenes con el ratón:** mantener pulsado (o clic derecho) en una casilla con unidades elegidas abre
  una **rueda** con lo que se puede mandar allí: ir, perseguir (sobre un enemigo a la vista: va a por esa unidad
  hasta acabar con ella o perderla), atacar, capturar, defender.

Por dentro siguen siendo turnos: las reglas, la IA, el equilibrio, la red y las herramientas no
cambian. Lo nuevo es cómo los vive quien juega.

## Prototipo (hecho, en la vista)

| Pieza | Dónde |
|---|---|
| Play y pausa: en marcha, el turno propio se acaba solo poco después de empezar | `view3d/systems/pulse/pulseRunner.ts` (lo monta `app/matchPulses.ts`) |
| Pausa inteligente: atacan a una unidad que no estaba ya peleando (no cada golpe de una pelea que sigue), pierdes un edificio, una unidad cumple su orden (cualquiera: atacar, capturar, ir) y se queda sin nada que hacer | `view3d/systems/pulse/pulsePauses.ts` (puro, con test) |
| La pastilla de arriba: en marcha o en pausa y por qué | `ui/models/pulse.ts` |
| La rueda de órdenes en una casilla (clic derecho o mantener pulsado el ratón) | `TurnControls` (`orderWheel`) |
| «Ir aquí» llega de verdad: el viaje anda el último trozo él solo, en cualquier partida (fase 1, hecha) | `core/rules/travel.ts` (`travelStepOf`); la rueda, `turn/orderWheel.ts` (`goHereAction`) |
| Los turnos se animan seguidos, unidad a unidad, sin carteles ni esperas entre turnos | `TurnControls` (`quietTurns`) |

En marcha no salen los carteles ni el sonido de cada turno, ni la escena de combate de cerca: cortarían
el ritmo. Empieza en pausa,
diciendo cómo se dan las órdenes. Una unidad sin orden se queda quieta: la partida
sigue igual (llega el dinero, se acerca el enemigo) hasta que pase algo que pida decidir.

## Qué mirar al jugarlo

- ¿Se juega dando órdenes y mirando, sin tener que mover unidad por unidad?
- ¿Se pausa cuando hace falta? ¿Demasiado o demasiado poco?
- ¿Las órdenes que hay (ir, perseguir, atacar, capturar, defender) bastan para todo, o falta alguna? «Atacar allí» se
  entendía como atacar a la unidad: por eso está «Perseguir».
- Unidad a unidad y sin cortes entre turnos: ¿se sigue bien o se hace lento con muchas unidades?

## Fases si sigue adelante

1. **Llevar al núcleo lo que apañaba la vista** (hecho el 8-12-2026): el último trozo del viaje lo
   anda la orden, en todas las partidas (decidido con el usuario: también por turnos se olvidaba).
   Ir a una casilla al alcance sigue siendo moverse, no una orden.
2. **Un modo de verdad** (`GameModeIds`, en el menú de partida nueva) en vez de `?pulsos`, y que se
   guarde en la partida.
3. **Pausa inteligente a medida:** qué pausa y qué no, en Opciones (como en FTL).
4. **Velocidad del pulso** (lento, normal, rápido) en la pastilla.
5. **Órdenes que faltan** según lo que se vea al jugar (patrullar, retirarse a curar…).
6. **¿Turnos a la vez de verdad?** Por dentro y en pantalla, el enemigo va después de ti.
   Hacerlo de verdad (choques en la misma casilla, orden de los disparos, la IA) solo si al jugar se nota.
7. **Con el modo Frente** (hecho en el núcleo el 8-12-2026: `docs/PLAN-FRENTE.md`, «Refuerzos»): cada
   complejo da su unidad gratis en cuanto se toma y luego cada pocos días, si está conectado y ya no
   vive la anterior; sale defendiendo su sector. Se prueba con `/?seed=2013&mode=front&pulsos`.
   Falta: en la Conquista (sobre todo en el mapamundi), cuando llegue.

## Descartado

- **Ver todas las unidades moverse a la vez** (un carril por unidad, probado el 8-12-2026): las reglas no
  cambian, pero en pantalla se ve en otro orden (un disparo a una unidad que aún va de camino, morir antes
  del disparo). El usuario prefiere ver la partida unidad a unidad.
- **Reloj por turno** (`?reloj=N`, probado el 6-12-2026): mete prisa a movimientos que no se pueden
  deshacer; no quita trabajo.
- **Fábrica automática**: ya descartada antes (`docs/IDEAS.md`); en pausa se compra como siempre.
