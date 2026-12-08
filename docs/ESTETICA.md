# Estética del juego (modelos 3D)

Cómo tienen que verse las unidades, los edificios y el decorado del tablero 3D. Vale para cualquiera
que haga o toque un modelo (persona o IA). El cómo técnico (generador, exportar, reglas de Ashfox)
está en la skill `ashfox`; aquí, el qué y el porqué. Lo decidido sale de las pruebas con el soldado
(noviembre de 2026), que es el modelo de referencia: `trooper` en `tools/art/ashfox/models/units.mjs`.

## En una frase

Muñecos y vehículos **de juguete hechos de bloques** (vóxel, estilo chibi), con **textura de pixel
art** y **mucho detalle**: el detalle pequeño, pintado; lo que sobresale, en 3D. Del color de su
equipo, que se lean bien desde arriba, con la cámara del juego.

## Principios

1. **El estilo del 2D, no sus píxeles.** Los sprites de 32×32 (`public/assets/img/u/`) son la
   referencia de qué lleva cada unidad (casco con gafas, mochila, el arma...) y de su color, pero no
   hay que copiarlos píxel a píxel ni de lado: es un modelo 3D que se ve desde todos los lados.
2. **Resolución: 32 unidades por casilla** (`detail: 2`). Ashfox pone siempre un píxel de textura
   por unidad; a 16 por casilla (lo de antes) no cabe detalle: la cara del soldado medía 6×4 píxeles.
   Todo modelo nuevo o rehecho va con `detail: 2`.
3. **Doblar no basta: el detalle se dibuja.** Un modelo al doble con lo mismo pintado se ve igual.
   Lo que da vida es lo que se pinta y se añade (cara, correas, hebillas, suelas, bolsillos...).
4. **Lo pequeño pintado, lo que sobresale en 3D.**
   - Pintado (`stamps`): ojos, boca, pelo, orejas, correas, cinturón, costuras, rodilleras, suelas,
     solapas, detalles del arma.
   - En 3D (cubos propios): lo que en la realidad tiene bulto y se ve de lado: las gafas (marco y
     cristales que asoman), la hebilla, las cartucheras, la solapa de la mochila, la cantimplora, la
     manta enrollada, la mira y el cargador del arma.
5. **Proporciones chibi.** Cabeza y casco grandes (casi la mitad de la altura), cuerpo corto, piernas
   cortas. La figura llena la casilla de alto (unas 31 de 32 unidades) en Ashfox: el detalle se
   modela a tamaño completo y el juego la encoge con su tamaño (ver «Tamaños en el tablero»).
6. **Que se lea desde arriba.** La cámara del juego mira desde arriba en diagonal: el casco, el arma y
   la mochila son lo que más se ve. Las armas, gruesas y algo exageradas (si no, desaparecen); el
   casco, con sus gafas bien visibles.
7. **El color del equipo manda.** El uniforme y el casco del color del equipo (`team_<lado>`, y
   `dark_<lado>` para pantalones y sombras); el resto, colores de material apagados que no compiten.
8. **Rampas de tonos cercanos** (sombra, medio, luz): las caras se ven casi lisas; con tonos muy
   separados se ve moteado. El borde claro (`rim`) solo en las piezas altas (el cuerpo, el casco, las
   piernas), no en brazos ni piezas pequeñas.

## Personajes (infantería)

Lo que vale para todo muñeco; la referencia es el soldado.

- **Cara de soldado, seria.** Dos ojos oscuros de 2×2, sin brillo; boca recta. **Sin coloretes ni
  cejas** (se probaron y se quitaron: lo hacían infantil o raro). Pelo bajo el casco por detrás y en
  las patillas; orejas a los lados.
- **Casco** más ancho que la cabeza, con su copa y la nuca, y la correa de las gafas por los lados.
  Tapa las tres filas de arriba de la cabeza.
- **Gafas en 3D:** marco de cuero y dos cristales azul claro que sobresalen, con un punto de brillo.
- **Uniforme:** tirantes de la mochila por delante, cinturón de dos filas con hebilla dorada (cubo) y
  cartucheras (cubos); rodilleras oscuras; botas grises con suela oscura.
- **Mochila con detalle:** cuerpo con correas a los lados, solapa de cuero que sobresale con su
  hebilla, bolsillo de detrás con solapa y hebilla, cantimplora verde con tapón en un lado y funda en
  el otro, y la manta enrollada (oliva, con sus atillos) encima.
- **Brazos:** hombro y antebrazo, del mismo grosor (3) y manos pequeñas (3×3×3). Nada de bloques
  anchos tipo hombrera ni manos más gordas que el brazo.

- **Variantes:** todos salen del mismo muñeco (`trooper(side, look)`: gafas, pasamontañas, tirantes
  de mochila) y cambian lo que llevan. El antidisturbios: pasamontañas del color oscuro del equipo
  (solo asoma la franja de los ojos), casco con visera oscura y sin gafas, peto, espaldar y
  hombreras grises, escudo alto hasta los ojos (mirilla oscura, franja del equipo, remaches) y una pistola pequeña en la otra mano (no porra): la mano coge la culata justo bajo la corredera clara, que lleva sus miras.

- **El del bazuca:** casco con cinta oscura, chaleco antibalas oscuro con franjas claras delante y
  detrás (dos bolsas y una granada delante), la bolsa de cohetes verde a la espalda con dos de
  repuesto asomando (cabeza roja), un cohete cargado asomando por la boca, almohadilla en el hombro,
  y el bazuca **encima** del hombro derecho y algo alzado, con la boca de atrás bien por detrás
  (tubo con las bocas anchas, franja, mira junto a la cara y empuñadura), cogido con la mano
  derecha; la otra, libre. Al principio iba a la altura de la cara y desde arriba parecía que
  apuntaba al suelo: «si lo lanza así, sale volando».

- **El del mortero:** como en la foto de referencia: en zancada (una pierna adelantada y doblada,
  la otra estirada atrás), inclinado sobre el mortero y soltando la granada en la boca del tubo con
  las dos manos; casco de camuflaje con gafas; el mortero (placa, tubo, bípode) delante a su
  derecha, para que se vea desde arriba, y la caja de granadas.
- **El de la moto** (`biker`): el motorista es **el muñeco de los soldados sentado** (cabeza grande,
  casco con gafas, cinturón), **inclinado hacia delante** como en el 2D; el tripulante pequeño se
  veía diminuto. Muslos sobre el depósito, espinillas rectas a los pedales y brazos con codo hasta el manillar (`limb`: cada tramo va de un punto a otro), y la
  bufanda oscura caída hacia atrás. La moto, de motocross y **oscura** (que contraste con el
  motorista, del color del equipo, como en el 2D): motor con aletas, depósito con la franja del
  equipo, tapa del número, guardabarros y faro blancos, escape con silenciador, ruedas finas con
  tapacubos. Las versiones toda azul y con el motorista pequeño no gustaron.

### La pose

- **En guardia, con el arma en las dos manos.** Nunca el arma colgando de una mano a un lado ni
  flotando delante con los brazos rectos como palos (se probaron y se descartaron).
- **Propuesta actual (pendiente de visto bueno):** guardia alta. Piernas abiertas, una adelantada; el
  fusil cruzado delante del pecho, culata a la derecha y boca hacia delante, a la izquierda y algo
  alzada; la mano derecha en la empuñadura y la izquierda en el guardamanos. Cada antebrazo sale del
  codo y apunta en 3D a su mano en el arma (`grip`), así se recoloca solo si se mueve el arma.
- **Las animaciones no sueltan el arma:** al andar se mueven las piernas y el cuerpo (no los brazos);
  al disparar, el cuerpo se echa atrás y el arma con él.

## Vehículos

La referencia es el tanque (`tank` en `units.mjs`). Lo mismo que en los muñecos: 32 unidades por
casilla, el color del equipo en la carrocería y el detalle dibujado.

- **Orugas con sus ruedas:** de lado, eslabones arriba y abajo y cinco ruedas pintadas con buje
  claro; delante y detrás, solo eslabones oscuros (nada gris: la oruga es negra entera). Ocupan casi
  toda la casilla de largo. Se probaron ruedas de rodaje en 3D que giraban al andar y quedaban feas:
  la oruga va pintada. Si se anima, que sea en el juego (que corran los eslabones), no con piezas.
- **Casco:** guardabarros sobre las orugas con el borde de arriba claro y una junta oscura debajo, el
  bajo oscuro entre las orugas, faros amarillos en 3D delante, rejilla del motor detrás y alguna caja
  (herramientas) encima.
- **Torreta grande y cuadrada,** como en el 2D: juntas y remaches en los lados, mantelete oscuro,
  cúpula con escotilla y periscopio, caja detrás y antena. Lo que se ve desde arriba (cúpula,
  escotilla, antena, cajas) es lo que más cuenta.
- **Cañones gordos y algo exagerados**, con su freno de boca; al disparar, retroceden.
- **Ruedas que se vean redondas:** dos piezas de goma en cruz y, por fuera, el tapacubos gris con la
  cruz del 2D. La rueda de repuesto, detrás.
- **El jeep** (`jeep`): bañera del equipo con la estrella blanca en el capó, rejilla y faros delante,
  guardabarros, parabrisas levantado, asientos de cuero, el conductor pequeño (cara seria, casco con
  gafas en 3D, manos al volante), arco antivuelco y la ametralladora en su poste, en el lado del
  acompañante para que no la tape el conductor (camisa con agujeros, caja de balas y asas).
- **La artillería** (`artillery`): un obús autopropulsado. Orugas y casco bajo; la casamata grande
  del equipo (puertas, rejillas detrás, techo oscuro con escotilla y antena) con el mantelete; el
  cañón largo **del color del equipo**, alzado, con manguito oscuro y freno de boca con ranuras; y
  detrás, las palas de anclaje. **Sin artillero** (se probó y se quitó, y la primera versión, un
  tanque con un tubo gordo, no gustó).
- **El bloqueador** (`blocker`): un blindado muy alto (casi una casilla) que cierra el paso. El
  frente, redondeado a escalones como en el 2D, con la mirilla; una banda blindada con remaches
  alrededor; mirillas pequeñas a los lados; delante, abajo, **la pala con franjas de peligro**
  amarillas y negras; arriba, escotilla, periscopio y foco; detrás, la puerta y los tubos de escape.
  (La primera versión, un cajón liso, no gustó.)
- **El tanque ligero** (`lightTank`): orugas y casco más cortos que el tanque, torreta más pequeña
  con escotilla y antena, y un solo cañón gordo del color del equipo.
- **El lanzamisiles** (`missileTruck`): cuatro ruedas, más pequeñas que las del jeep (con aquellas
  parecían enormes); la cabina del transporte y, detrás, mucho detalle: la
  plataforma con franjas de peligro, barandillas del equipo, la caja del misil de repuesto, la
  plataforma giratoria con dos pistones y la caja de mandos (luces), la rampa con sus abrazaderas y
  el misil blanco (franjas, letras, punta, tobera y aletas rojas), pilotos y las patas de apoyo con
  su franja.
- **El de suministros** (`supplier`): **el mismo camión que el transporte** (cabina, ruedas y
  medidas); solo cambia la caja: abierta, con laterales del equipo y trampilla, y la carga ordenada
  (cajas de suministros con la cruz amarilla, tres abajo y dos encima, con su cincha, y cuatro bidones
  verdes en su soporte). Se probaron camionetas más pequeñas y, al lado del transporte, parecían de
  juguete: los vehículos de la misma familia comparten medidas.
- **El antiaéreo** (`antiair`): orugas y casco del tanque; torreta alta y cuadrada con juntas y
  remaches, un cañón gordo a cada lado por fuera en su afuste (camisa y freno de boca), el radar de
  búsqueda arriba que gira en reposo y el de tiro delante. (La primera versión, torreta baja con
  cuatro cañones finos como palos, no gustó.)
- **El anfibio** (`amphibiousTank`): un aerodeslizador: falda de goma negra con costuras, casco del
  equipo, la torreta del tanque ligero y, detrás, el ventilador **integrado**: una carcasa cuadrada
  del color del equipo apoyada en el casco, con el hueco redondeado a escalones, las aspas dentro
  (giran) y dos timones en los bordes. (Suelto encima, en un aro o en un marco gris, era un pegote.)
- **El transporte** (`transport`): camión con la cabina del equipo delante (parabrisas en 3D con su
  barra, ventanillas, rejilla, faros, retrovisores) y la caja con la lona (costillas, la abertura
  oscura de detrás con la lona enrollada) y pilotos rojos.

## Tamaños en el tablero

Con todo llenando la casilla, un soldado medía lo mismo que un tanque (0,97 y 0,94 casillas de alto)
y no se distinguía de un vistazo qué era cada cosa (noviembre de 2026). Los modelos se siguen
haciendo a tamaño completo, que es donde cabe el detalle, y el juego los escala con el tamaño de
cada unidad (`modelSize` en `units.json`, por uno):

| Clase | Tamaño | Unidades |
|---|---|---|
| Infantería | 0,42 (moto 0,45) | soldado, bazuca, mortero, antidisturbios, moto |
| Vehículos ligeros | 0,5–0,55 | jeep, transporte, suministros, lanzamisiles, tanque ligero, anfibio |
| Tanques | 0,62 (artillería 0,55) | tanque, antiaéreo, artillería |
| Pesados | 0,65 | bloqueador |
| Aviones | 0,6–0,72 | caza ligero, caza, helicóptero; el bombardero, el más grande |

Una unidad nueva entra en la clase que le toca. La regla de fondo: que el tamaño diga lo que pesa la
unidad, con la infantería claramente la más pequeña, y que **todas queden más bajas que los
edificios** (como en Advance Wars): así, con una unidad encima, el edificio asoma por detrás.
Lo que cuenta es lo que mide en el tablero, no el número: el modelo de la artillería es más largo y
alto que el del tanque (el cañón largo y alzado), y al 0,65 era la unidad de tierra más grande
(0,71 casillas de alto y 0,90 de largo, frente a 0,58 y 0,68 del tanque) y se salía de su casilla.
Al 0,55 mide lo que un tanque (0,6 de alto y 0,76 de largo, con el cañón).
Se probó antes con la infantería a 0,6 y los tanques a 0,9 (un tanque tapaba la fábrica de debajo)
y luego a 0,5 y 0,75 (aún descompensadas al lado de los edificios). Referencia: en Advance Wars
(también en Re-Boot Camp) y Wargroove las unidades quedan claramente por debajo de los edificios.

**El decorado** (árboles, flores, cactus, muñecos de nieve, nenúfares) va al 0,82 de su modelo (`DECOR_SIZE` en
`src/view3d/engine/terrain/terrain.ts`), y las ranas del pantano al 0,55 (más pequeñas que un soldado): a tamaño completo los bosques tapaban las unidades de dentro
y las casillas de alrededor. Se probó también agrandar las casillas, que en 3D es encoger todo lo de
encima y acercar la cámara: las unidades quedaban demasiado pequeñas o cabía mucho menos mapa, y el
relieve no cambia. Por eso, en su lugar, la cámara empieza más cerca (distancia 13; la rueda deja
alejarse).

**Una unidad encima de un edificio**: cada uno se va a una esquina de la casilla, la unidad a la de
delante (la más cerca de la cámara) y el edificio, encogido a 0,8, a la de atrás
(`src/view3d/engine/pieces/sharedTile.ts`). Así no se atraviesan y se ven los dos. Va por esquinas y
no siguiendo a la cámara para que no se muevan al desplazarla; solo cambian de esquina al girarla.
Si la unidad está en la niebla, el edificio no se mueve (no la delata). Se probó y no gustó: solo
encoger el edificio (la unidad lo tapaba) y hacerlo semitransparente (un borrón).

## Siluetas de las unidades tapadas

Donde una montaña, un edificio o un árbol tapa una unidad desde la cámara, se ve su silueta a través,
del color de su lado (azul lo propio y aliado, rojo lo enemigo), con algo de transparencia para que
no parezca que está delante (`src/view3d/engine/core/silhouettes.ts`). Solo donde la unidad está
tapada: una unidad no se pinta encima de sí misma ni de otra que tiene delante. Las que están en la
niebla no se dibujan, así que tampoco su silueta; los restos de una destruida no llevan.

## Edificios

`tools/art/ashfox/models/buildings.mjs`, también a 32 por casilla. Del color de su dueño (turquesa,
rojo o gris, como en el 2D), sobre una losa de acera con bordillo, con ventanas en rejilla (marco
claro y algunas encendidas) y mucho detalle alrededor: farolas, macetas, sacos, franjas de peligro.

- **Ciudad:** torre de oficinas con ventanas en las cuatro caras, entrada de cristal con marquesina
  y, en el tejado, aparatos de aire, depósito de agua y antena con luz roja.
- **Petróleo:** **bomba de balancín** (el «caballito»): caballete en A, balancín que cabecea con la
  cabeza curva y el cable al pozo (siempre recto), las bielas de la cola a la manivela, contrapesos
  que giran y motor (las piezas que cuelgan van en su hueso y giran al revés que el balancín, para
  no despegarse); al lado, el depósito de crudo con
  su escalera, la tubería y los bidones.
- **Fábrica:** nave con tejado de sierra acristalado, portón con franjas de peligro, oficina pegada,
  dos chimeneas de ladrillo con franjas blancas y rojas, y el silo.
- **Fuerte:** búnker en cúpula de anillos con troneras, escotilla, periscopio y bandera; la entrada
  blindada con franjas y sacos terreros a los lados.
- **Aeropuerto:** pista con línea y luces, torre de control con cabina de cristal y radar que gira,
  hangar con tejado redondeado y portón, y la manga de viento que ondea.
- **Base:** cuartel con un edificio alto y otro bajo unidos por una pasarela de cristal, radar que
  gira, antena, garita con barrera y bandera.

## Aviones

Vuelan (todo cuelga de `body`, subido); a 32 unidades por casilla, como el resto. Escarapelas en las
alas (aro del equipo, blanco y centro oscuro: lo que se ve desde arriba).

- **Caza ligero:** de hélice (dos palas en cruz con el cono rojo), capó gris con escapes, ala baja,
  cabina abierta con el piloto (cara, gorro de cuero y gafas) y el tren de aterrizaje.
- **Caza:** reactor del equipo, morro gris, cúpula con su marco, tomas de aire, alas con misiles en
  las puntas, dos derivas y la tobera.
- **Cristales grandes** (el morro del bombardero, la burbuja del helicóptero): escalonados para que se
  vean redondeados, con un brillo y **sin marco pintado** (las rayas del marco parecían una cara).
- **Bombardero:** gordo, morro de cristal, cabina, torreta de cristal arriba, dos
  motores con hélice en las alas, bombas debajo, compuertas pintadas en la panza y dos derivas.
- **Helicóptero:** cabina grande con ventanillas, puerta y escarapela, burbuja de cristal delante,
  motor con rejillas, cola con su rotor, patines y el rotor grande que gira.

## Materiales (pinturas compartidas)

| Pintura | Para | Tono |
|---|---|---|
| `team_<lado>`, `dark_<lado>` | uniforme, casco; pantalones | azul / rojo del equipo |
| `skin` | cara y manos | carne |
| `leather` | marco de las gafas, solapas, fundas | marrón oscuro |
| `pack` | mochila, culata y guardamanos de madera | marrón |
| `brass` | hebillas | dorado |
| `gun`, `steel` | cuerpo del arma; cañón y mira | gris muy oscuro; gris metal |
| `glass` | cristales | azul claro |
| `tread`, `lamp` | orugas; faros | casi negro; amarillo |
| `canteen`, `bedroll` | cantimplora; manta | oliva |
| `boot_grey` | botas (suela oscura pintada) | gris |

Antes de inventar un color, usar uno de estos: así todas las unidades parecen del mismo juego.

## Interfaz

Decidido con el usuario: primero (16-11-2026) una **caja de juguete** de fichas crema con borde de
tinta y sombra dura (`docs/PLAN-INTERFAZ.md`); desde el 26-11-2026, **texto claro sobre el tablero y
fichas oscuras translúcidas** (`docs/PLAN-ESTILO-C.md`). El 29-11-2026 se pasó a oscuro lo que quedaba
en crema (Novedades, Aprender, Opciones, la misión, lo elegido, los avisos, la carga, el reloj del
turno, renombrar una escuadra, el cambio de jugador, «¡Rival encontrado!» y los créditos): **no queda
nada crema ni arena, ni pastillas** (nada con las puntas del todo redondas).

- **La ficha oscura** (`.px`, `menu-card`): `--card` (la tinta del menú al 60 %, con el tablero
  desenfocado detrás) o `--card-solid` (casi opaca, para lo que se lee encima de la partida), sin
  borde ni sombra, esquinas de `--card-radius` (18 px). Lo de dentro que se señala o se pulsa, algo
  más claro (`--card-raise`, `--card-hover`), y las rayas en `--card-line`. Campos, botones y
  teclas, con esquinas de `--radius-sm` (10 px); las etiquetas pequeñas (un número, «Nuevo»), de 4–6 px.
- **Colores**: texto claro (`--panel`) y, más suave, `--menu-title` (lo que se lee) y `--menu-note`
  (lo de debajo); oro (`--menu-gold`) para lo elegido y los títulos pequeños; azul de bando para lo
  propio y el botón principal (`--blue-btn`), rojo para lo enemigo y lo peligroso (`--menu-danger`).
  Sobre el tablero sin ficha, el texto lleva la sombra dura `--menu-drop`. Blanco solo sobre azul o rojo.
- **Letras**: Fredoka (redonda, para títulos, botones y cifras) y Nunito (texto). La letra píxel de
  2013 queda para el logo.
- **Iconos**: los de píxel que ya hay, nítidos (`image-rendering: pixelated`), dentro de las fichas.
- **Retratos de unidades**: no son dibujos, son el propio modelo 3D renderizado y pasado a pixel art de
  64x64 (`npm run retratos` y `tools/art/retratos_pixel.py`). Así la ficha y el tablero muestran lo
  mismo; si cambia un modelo, hay que volver a renderizarlo. Desde el 28-11-2026 (elegido con el usuario
  entre los dibujos de 2013 y cinco ángulos): **en tres cuartos desde arriba**, como se ven en el
  tablero, y **algo más vivos** que el render (más luz, contraste y color, sin quemar los blancos).
  Los dibujos de 2013 gustaban, pero cada unidad nueva pediría dibujarla a mano además del modelo.
- **Las esquinas, en texto** (estilo C desde el 26-11-2026; antes, cuatro fichas crema). Nada de
  bandejas ni de líneas de ayuda: lo demás sale junto a lo que se toca y cuando hace falta (fichas,
  rueda, compra), y lo de vez en cuando va en la pausa (ver amenaza, ver órdenes) o en la rueda
  (escuadras).
  - Arriba a la izquierda, de quién es el turno en grande, con el punto del bando. Debajo, en dorado,
    el día, el clima y el dinero con lo que entra al día. Los tres tienen su desglose al pasar el
    ratón (o al tocarlos), en una ficha oscura translúcida como «Cómo va»: nada de fichas crema ni
    del globito del navegador.
  - Arriba a la derecha, el enemigo (sus edificios y, sin niebla, sus unidades) y el botón de pausa
    con su tecla.
  - Abajo a la derecha, «Acabar turno ▸» en texto grande, con «N sin mover» debajo (lleva a la
    siguiente), y al lado el minimapa en una ficha oscura.
  - Abajo a la izquierda, lo que hay bajo el cursor: el sitio con sus chapas y la unidad con su
    retrato, de quién es y su vida en diez pastillas.
  - Con una unidad propia elegida, en ese sitio va **su ficha** (tablero 8 del lienzo «Todo en estilo
    C», decidido con el usuario el 26-11-2026; `ChosenUnit.tsx`): retrato grande, nombre, «Vida» en
    pastillas, «Mueve · Alcance · Visión» en texto y, en dorado, lo que sabe hacer (captura
    edificios, sus habilidades). Con Alt, su escuadra, su orden y lo que lleva. Sin munición ni
    combustible: el juego no los tiene.
  - Una sombra baja del borde de arriba y otra sube del de abajo: así el texto se lee sobre la hierba
    o la nieve.
- **Sobre el tablero, chapas y bloques** (`docs/PLAN-INTERFAZ-2.md`, fases 2 y 3; probado en el
  navegador el 17-11-2026):
  - Mover y atacar, **losas y bordes**: a donde puede ir, losas azules translúcidas con borde claro
    alrededor del área; hasta donde ataca, marcos rojos casilla a casilla con un velo muy suave y una
    diana que gira en cada enemigo a tiro; el cursor, cuatro esquinas que laten. Con «Ver amenaza»,
    un velo rojo con borde por fuera del área. Sobre el relieve, las losas y los bordes son **plástico rígido
    apoyado en lo más alto** de lo que tienen debajo (23-11-2026; antes se enterraban a trozos en las
    dunas): enteros en las dunas y, en una ladera empinada, en trozos de un cuarto de casilla, cada uno
    sobre su escalón (enteros flotarían por encima de la unidad). En trozos sueltos se probó antes con
    las dunas: se veía una cuadrícula dentro de cada casilla.
  - La vida de una unidad herida es **un número en una chapa** (verde, amarilla o roja según lo que le
    queda; número blanco con tinta), como en Wargroove. Se probó frente a la barra de antes: el número
    se lee de lejos y sin contar píxeles, y la barra se confundía con la de la captura. Entera, nada.
  - La barra queda solo para **lo que perdería** al apuntarle (a rayas), que es una proporción.
  - La captura a medias, una chapa con **los puntos que le faltan**, del color de quien captura y a la
    izquierda (encima está la unidad que captura, con su vida en el centro y su orden a la derecha).
  - La defensa de la casilla señalada va en **lo que hay bajo el cursor** (`TileTip.tsx`, abajo a la
    izquierda), no en el tablero: una chapa con el escudo y el %, junto a las de lo que cuesta entrar,
    lo que cobra y lo que le falta por capturar (solo las que tenga). Antes eran estrellas de bloque
    (cubitos amarillos) sobre la casilla: no se entendía qué eran y se confundían con el cursor, del
    mismo amarillo (21-11-2026). Con Alt, la unidad crece con el resto, en las mismas chapas y líneas
    de texto pequeño. Hasta el 26-11-2026 era una ficha crema junto a la casilla, que salía al parar
    el ratón.
  - **Lo que sale de una casilla** (decidido con el usuario el 26-11-2026; lienzo «Lo que sale de las
    casillas», A). Va en un **bocadillo con tallo**: un tallo dorado sube de lo alto de la casilla,
    con un punto donde la toca, y en su punta se abre una ficha oscura translúcida con la lista en
    texto (`Callout.tsx`, `TileMenu.tsx`). Así salen lo que hace la unidad, su rueda y el aviso de
    elegir casilla.
    - La ficha va a la derecha si cabe; si no, a la izquierda. Si arriba no cabe, va debajo y el
      tallo baja. Nunca tapa a un enemigo a tiro (se toca para atacarle): si donde iba tapa alguno, va
      a otro de los cuatro sitios, aunque tenga que moverse un poco para caber. Antes que tapar un
      enemigo, tapa un poco lo de abajo (la ficha de la elegida o «Acabar turno»), que mientras la
      unidad está elegida no hace falta.
    - Sale en un cuarto de segundo: el tallo crece, la ficha se abre desde su punta con un rebote
      corto y las líneas entran una detrás de otra.
    - Antes eran fichas redondas crema en fila y una rueda de fichas alrededor de la casilla.
    - Lo que hace la unidad elegida (tablero 8, decidido con el usuario el 26-11-2026) es solo lo que
      no se hace tocando el tablero. «Atacar», si hay enemigos a tiro, va primero y dice cuántos («2
      al alcance»). «Capturar» sale **apagado**, con el porqué en su nota («no hay edificio aquí», «ya
      es de los tuyos»): título lila grisáceo (`--menu-off`), icono en gris y sin flecha, porque no
      se puede señalar ni elegir (`TextEntry`, `disabled`). Solo sale en las que capturan y si el
      bocadillo ya sale por otra cosa: un soldado sin nada más que hacer no lo abre.
    - Al elegir «Atacar», el bocadillo pasa a **«Elige a quién atacar»** (tablero 9): «Atacar»,
      «Otro objetivo» (si hay más de uno) y «Atrás», cada uno con su tecla en pequeño a la derecha
      (Intro, ← →, Esc; en el móvil no salen). La previsión sube sobre el enemigo señalado. Con el
      ratón se señala pasando por encima y se ataca tocándolo; con el teclado, ← → pasan de uno a
      otro, del más cercano al más lejano.
  - La previsión de combate, **cifras que suben de la casilla**, sin ficha (lo que gustó de la B del
    lienzo). Encima del enemigo va el daño en grande (blanco, o dorado si lo más probable es
    destruirlo), con la calavera y el % si puede caer, y la vida que le quedaría. A los pies de tu
    unidad, «↩ −10», en rojo si puede caer. Con Alt, el detalle sale en el bocadillo con tallo rojo
    del enemigo. Antes eran chapas de plástico crema (`Badge`).
  - El cambio de turno y el final, una **franja oscura que cruza la pantalla** (estilo C, lienzo «Todo
    en estilo C», tablero 11; 28-11-2026, elegida con capturas frente a la banderola de tela). Bordes
    finos del color del bando que se apagan hacia los lados; encima, «Día 4» pequeño en oro; en
    grande, el punto del bando y «Tu turno», «Turno enemigo» o «¡Victoria!» (con el icono del clima
    si ha cambiado); debajo, en el turno de otro, «El enemigo está pensando…», que late. Entra, se
    queda un momento y se va (1,8 s): no tapa lo que hace el enemigo, que sigue diciendo la barra
    de arriba.
  - Lo que sube del tablero (el daño, lo que cobra cada edificio, la captura),
    **chapas de crema** con el número en su color y borde de tinta, como las del HUD.
  - La compra, una **lista de texto a la derecha** (estilo C, lienzo «Todo en estilo C», tablero 10;
    26-11-2026, elegida con capturas frente al bocadillo con tallo). El tablero se oscurece desde la
    derecha y se van de ese lado el enemigo y la pausa de arriba, «Acabar turno» y el minimapa.
    - Arriba, el nombre del edificio en grande y, a su derecha, «Tienes» y el dinero en dorado.
    - Cada unidad, como una entrada del menú de texto: retrato, nombre y precio a la derecha. La
      señalada crece, lleva la flecha dorada y su precio va en dorado.
    - Lo que no te llega sale con el nombre y el precio en gris, el retrato gris y «faltan 2000» en
      rojo claro debajo. Se puede señalar igual, para leer de qué va.
    - Lo que te deja sin dinero lleva debajo «te quedarías a 0».
    - Al pie, separado por una raya, el nombre de la señalada en mayúsculas pequeñas. Debajo, de qué
      va: mueve, alcance y visión, contra qué es fuerte y contra qué es débil. Por último, «Te quedan
      1000» en dorado (o lo que falta, en rojo).
    - Flechas, Enter y Esc, como la pausa.
    - En el móvil es una hoja abajo, a lo ancho.
    - El bocadillo no sirve aquí: con las diez unidades de la fábrica no cabe encima ni debajo de la
      casilla, así que se aparta, la tapa y el tallo no se ve.
    - Antes eran fichas en abanico alrededor de la fábrica (`IDEAS.md`, «Descartado»).
- **El menú clásico de texto** (estilo C; Inicio desde el 25-11-2026; la pausa y el final, el
  26-11-2026; plan: `docs/PLAN-ESTILO-C.md`). Va sin fichas crema: títulos grandes en Fredoka,
  claros y con sombra negra, sobre el tablero 3D, que se oscurece del lado del texto (en la pausa,
  además, desenfocado). La opción elegida crece y lleva delante una flecha dorada (`TextEntry`). Lo
  que no se deshace va aparte, más pequeño y en rojo claro (`--menu-danger`), con su nota debajo.
  Lo que se lee aparte («Cómo va», la gráfica del final) va en una ficha oscura translúcida con la
  etiqueta en mayúsculas pequeñas. Lo tuyo, en azul claro (`--menu-own`), y lo enemigo, en rojo
  claro. Los resultados: la victoria en dorado, la derrota en rojo y el empate en lila.
  - Lo que no se puede elegir ahora sale apagado, en gris lila (`--menu-off`), sin flecha y con el
    porqué en la nota.
  - Un valor que se cambia va al lado del título, más pequeño y en oro, entre ◂ y ▸ («Rival ◂ La IA ▸»,
    `ChoiceEntry`).
  - **Escaramuza y Campaña** (26-11-2026), como la pausa: a la izquierda, lo pequeño en oro, el título
    en grande y la lista; a la derecha, en la ficha oscura, el mapa que se va a jugar (en el móvil,
    debajo). El velo oscurece hasta la ficha.
  - En Escaramuza, las opciones de Personalizada van debajo del rival, más pequeñas, con una raya a
    la izquierda y los valores en columna.
  - En Campaña, las misiones son un **camino**: un punto por misión unido por una raya, en oro lo ya
    andado. Las hechas, ✓ en oro; las abiertas, su número en un aro dorado (más grande la elegida);
    las cerradas, un candado de píxeles en gris.
- **Jugar en línea** (24-11-2026, decidido con el usuario): las pantallas son las del lienzo de diseño
  «Ilogic · Rediseño de Jugar en línea» (página «Jugar en línea»); lo que cambie se cambia allí
  primero. A ellas se llega por una tarjeta más de Inicio, «En línea», con azul contra rojo (un
  soldado y un tanque de cada bando, el rojo de espejo para que mire al azul, y «VS» dorado en
  medio: `Army`, `Versus` y `Faceoff`, `common/Army.tsx`, los de «¡Rival encontrado!»), una chapa
  amarilla «¡Te toca en N!» si te toca en alguna y cuántas siguen «en marcha».
  - **El menú** (28-11-2026, la página «Todo en estilo C» del lienzo, «En línea»): como Escaramuza,
    sobre el tablero de Inicio oscurecido hasta la ficha. A la izquierda, «Jugar» pequeño en oro,
    «En línea» en grande y la lista de texto: «Buscar rival» (en vivo) y «Por turnos», cada uno con
    sus reglas debajo, y «Crear sala»; debajo, «¿Te han pasado un código?» con su cuadro de letras
    grandes y raya dorada y «Entrar ▸» en oro; al final, «Atrás». A la derecha, la conexión
    en texto con su punto y, en su ficha oscura, «Mis partidas»: cada sala en una línea, con
    su tanque (o el soldado gris si se espera), cómo está, su código y «Entrar ▸» (en oro si te
    toca) y una × redonda para quitarla; arriba, la chapa roja «1 te toca».
  - **Crear sala** (28-11-2026), como Escaramuza: «Crear partida», los equipos, quién juega cada
    asiento, las reglas como un valor más («Reglas ◂ Normal ▸», con lo que dan debajo; en
    «Personalizada», sus opciones apartadas debajo), los relojes y «Atrás»; el mapa en su ficha.
  - **La sala** (28-11-2026), como Escaramuza: «Sala U94R2G» pequeño en oro y «Tu sala» en grande;
    «Invita con este código» con el código en letras doradas, una por tecla oscura con su raya
    (se lee y se dicta sin confundirse); la lista («Copiar enlace» o «Compartir enlace», «Copiar
    código», «Jugar este asiento con la IA», «Salir de la sala») y cuándo empieza debajo. A la
    derecha, la conexión y los equipos en su ficha, uno debajo de otro con «VS» en medio: el tuyo
    con su tanque en azul y «Dentro» en verde; quien aún no ha llegado, un hueco de raya con un «?»
    que late.
  - **Buscando rival** (28-11-2026), igual: el ritmo pequeño en oro con su punto que late,
    «Buscando rival…» y cuánto se lleva; la lista (jugar contra la IA, cancelar, salir); a la
    derecha, tú («Ejército azul · Listo») contra «Por llegar».
  - **En la partida**, la conexión y a quién se espera van igual, en texto con su punto bajo la barra.
  - **En el móvil** (390 de ancho), una cosa encima de otra, como Escaramuza: la lista y, debajo, la
    conexión y la ficha a lo ancho.
- Todo sale de las variables de `src/hud/styles/base/base.css` y de las piezas de `src/hud/common/`
  (la ficha `.px`, `ConnectionStatus`, `PixelSkull`): un color o una forma nuevos se añaden ahí, no
  sueltos en un componente.

## Escena de combate

Decidido con el usuario (29-11-2026 y 30-11-2026): al atacar, la pantalla se parte en dos (de pie, en
el móvil, de arriba abajo), también en los ataques de la IA (se cambia en Opciones, «Escenas de
combate»: siempre, mis ataques o nunca; con «Reducir el movimiento», nunca). Se probaron y no
convencieron: una escena aparte con la cámara fija de frente (plana, vacía, sin la vida del mapa),
acercar la cámara del tablero con bandas negras (poca cosa) y filmar sobre el mapa de verdad (la
cámara sale rara: humo en cuadrados, encuadres cortados o desde arriba). Se quedó la escena aparte,
cuidada:

- **Un escenario por mitad**, con la luz y el cielo del tablero (el sol cartoon, las nubes de voxels y
  el clima del día): un suelo grande del terreno de la unidad que se pierde en la niebla del horizonte,
  su decorado alrededor (nunca delante de la cámara ni encima de la escuadra), al fondo el decorado de
  lo que tiene cerca en el mapa (sin nada, el bosque del tema: el horizonte no queda pelado) y, si
  está encima de un edificio, **el edificio detrás de ella**, en grande.
- **Escuadras**: una figura por cada 10 de vida (las tocadas cuentan entera), en dos filas de cara al
  enemigo, al tresbolillo: cada figura en su carril, así ninguna tiene a otra delante (caen las de atrás).
- **Cámara isométrica**, como la del tablero (30-11-2026; antes, en tres cuartos y baja, que dejaba
  la escena menos de juego): en diagonal y desde arriba, de lejos y con poca perspectiva, así cada
  mitad parece un trozo del mapa en grande y se leen todas las figuras y sus sombras; las dos mitades
  de espejo, mirándose. Se mueve sola y suave: se acerca y gira despacio mientras dura, se adelanta al
  disparar, **se acerca de golpe** al recibir y, con un crítico, **tiembla y todo se para un instante**.
- **El corte entre las dos mitades**, en diagonal (elegido en el lienzo de diseño entre tres: corte
  con filo de oro, rayo y este): una raya oscura con el **filo del color de cada bando**, azul en la
  mitad de lo tuyo y rojo en la del enemigo. Sin estallido en el golpe (se probó y no gustó). La
  escena se abre desde el corte hacia fuera.
- **Lo que vuela, alto y desde abajo** (01-12-2026): las escuadras de aviones van altas y su cámara las
  mira desde abajo, con el cielo detrás y las nubes por debajo (dan altura); lo que sueltan (las bombas)
  sale por abajo del cuadro, y lo que va de tierra al aire (o del aire a tierra) sube (o baja en picado)
  en diagonal.
- **Cada arma, su disparo y su pieza** (01-12-2026): cada unidad dispara con su arma (`attack.weapon` en
  units.json; cómo es cada una, `src/view3d/systems/battle/weapons.ts`) y cada arma tiene su pieza 3D,
  de juguete y a bloques como las unidades, a 32 por casilla (`tools/art/ashfox/models/shots.mjs`): la
  bala de fusil (cobre y latón, con la cola encendida), la de pistola, más pequeña, la trazadora naranja
  de las ametralladoras, el obús del cañón, el de artillería (más largo), la granada de mortero con
  aletas, el cohete del bazuca, el misil del camión (igual que el que lleva encima), el del caza, la
  bomba con aletas y el proyectil del antiaéreo. Lo recto va recto (cae un poco por el camino); las
  ametralladoras, en ráfagas de tres; el mortero sube casi en vertical y el obús en arco, y caen desde
  arriba silbando; el misil sale empinado y cae en picado; las bombas caen de las alas; el antiaéreo
  sube y **revienta en nubes negras** junto a los aviones. Cohetes y misiles salen despacio, aceleran,
  culebrean y dejan **estela**; los cañones echan humo por la boca, y lo que explota lo hace al llegar,
  con su tamaño.
- Al disparar, cada figura retrocede y el disparo sale del cuadro; en la otra mitad llega a su
  objetivo y salta en chispas o explota (lo que falla levanta polvo delante o, si iba a un avión,
  revienta en el aire), las que aguantan **se sacuden** y las que sobran **caen tumbándose hacia
  atrás**, con una explosión.
- Encima, en HTML y como en la partida (sin fichas: texto con sombra sobre degradados oscuros): de
  quién es y qué hace («Tuyo · ataca», «Enemigo · recibe», en su color), el nombre en grande y la vida
  en **barritas** (una por cada 10); el daño en grande en la mitad que lo recibe y, con un crítico,
  «¡Crítico!» en oro y **por qué** («En pinza», «Desde lo alto»); abajo, cómo saltarla (clic, Enter o
  Esc; con el dedo, tocar). La interfaz de la partida se esconde mientras tanto.

## Fronteras de los sectores

Decidido con el usuario el 2-12-2026 (escaramuza de frente, `docs/PLAN-FRENTE.md`):

- **Líneas, no suelo teñido**: una banda fina (0,07 de casilla) por dentro de cada lado que da a otro
  sector, sin tapar el terreno. Entre dos sectores van dos bandas que se tocan en el lado, una de cada
  uno (5-12-2026: antes iban separadas y el usuario las quiso juntas).
- **Pintadas en el suelo** (un shader en las casillas y el relieve, 5-12-2026), no tiras encima: siguen
  el relieve sin cortes, también por las laderas, como proyectadas desde arriba (la pared de un
  escalón justo en el lado no se pinta). Brillan un poco por sí solas para leerse en la cara en sombra.
  Los árboles y el decorado las tapan, como al resto del suelo.
- **Del color de quien tiene el sector** (azul el propio y los aliados, rojo el enemigo) y **gris**
  (`#9ea4ad`) los de nadie, que también se pintan. Con niebla, un sector enemigo se ve gris, como su
  edificio.
- **Esquinas limpias**: en la escalera de la frontera las bandas doblan sin huecos ni cruces.
- Van por debajo de las demás marcas (alcance, amenaza), que mandan sobre ellas.
- **Sector cortado** (sin suministro): sus líneas, del mismo color pero apagadas (al 45 %). Provisional,
  sin hablar aún con el usuario: se distingue, pero poco; si no basta, probar líneas discontinuas.

## Refuerzos de los sectores

Pedido por el usuario el 8-12-2026 (la caja «me hace gracia»); lo demás, provisional:

- **Lo que da cada sector**, en una etiqueta oscura translúcida con letras blancas (Silkscreen)
  encima del edificio de su corazón, por encima de la chapa de captura: «Soldado en 2 d», «Soldado en
  juego», «Soldado · cortado» en los propios; solo «Soldado» en los demás.
- **La caja de suministros con paracaídas** (`props/supply_drop`, `tools/art/ashfox/models/props.mjs`):
  la misma caja que lleva el camión de suministros (madera con su marco y la cruz amarilla), de algo
  más de media casilla, con dos cinchas verdes encima; cuatro cuerdas finas hasta un paracaídas de
  una casilla en capas (un domo de bloques) con gajos verde oliva y crema, las costuras pintadas y un
  faldón colgando del borde. Cae meciéndose desde cuatro casillas, frena al llegar, levanta polvo, el
  paracaídas se pliega y la caja encoge hasta desaparecer: la unidad aparece en su sitio.

## Montañas

Decidido con el usuario (16-11-2026): ya no hay acantilados sueltos, casilla a casilla. Las montañas
son **sierras de verdad**, lo alto del mapa, y se ven como macizos que siguen la cordillera:

- **Forma**: una montaña sola es un pico; una sierra larga, una cresta; una ancha, más alta por el
  medio. Las faldas se salen un poco a las casillas de al lado y tapan el borde. Ruido encima: cimas
  separadas a lo largo de la cresta y ladera rugosa (columnas de voxels de 2 píxeles de Ashfox).
- **Color que varía**: por alturas (hierba en las faldas, monte bajo, roca, nieve en lo más alto),
  con el borde entre bandas mellado, **roca pelada en las laderas empinadas** y manchas más claras y
  más oscuras por el macizo. Nunca una montaña de un solo color.
- **Por tema**: verdes con nieve arriba (llanura, bosque, pantano), gris azulado y nieve (nevado) y
  **mesetas** en terrazas planas a capas de colores, como un cañón (desierto).
- Datos de cada estilo en `TERRAIN_PIECES` (`pieces.ts`); forma en `massif.ts`; color en
  `reliefColors.ts`.

## Pantano

Decidido con el usuario (22-11-2026): el pantano no puede parecer un bosque. Antes usaba los mismos
modelos que el bosque y el agua azul, y «parecía un tipo de bosque». Ahora todo lo suyo es propio
(`THEME_PIECES.Swamp` en `src/view3d/engine/terrain/pieces.ts`; los modelos al final de
`tools/art/ashfox/models/terrain.mjs`, a 32 por casilla):

- **Colores**: verde oliva y apagado en el suelo (con charcos de agua turbia, juncos y barro pintados),
  barro oscuro en los lados, y el **agua turbia**: verde azulado oscuro con lentejas de agua, brillos
  verdosos y verdín en la orilla en vez de espuma blanca (`MURKY_WATER` en `water.ts`). El mar de
  alrededor, los islotes y las montañas, con la misma paleta (verde de agua estancada, oliva y roca
  gris verdosa).
- **Árboles**: cipreses de base ensanchada con sus «rodillas» (raíces que asoman), copas anchas y
  planas y un **fleco de musgo** colgando alrededor, casi junto, como una cortina rota; y algún
  tronco seco gris. Se probó con unas pocas barbas sueltas y desde arriba parecían patas de mesa.
- **Nenúfares** en la mitad del agua (no en la honda): hojas redondas a escalones con su muesca y
  flores blancas o rosas, o capullos. Juncos con espadañas y lirios morados en las flores del tema y,
  sueltos, en algo de la hierba y del agua poco honda.
- **Ranitas** verde lima con manchas, sentadas en el nenúfar del centro o entre los juncos; de vez en
  cuando una da un saltito y se gira (`FROG` en `src/view3d/engine/life/kinds.ts`).
- **Luciérnagas** sobre los árboles, los juncos y el agua cerca de la cámara: un punto amarillo
  verdoso con un halo redondo en anillos (no un cuadrado: se probó y parecía un bloque) que se
  enciende y se apaga a su ritmo y suma su luz, así brillan también de día (`FIREFLIES`, mismo fichero).
- Con «reducir el movimiento», ni luciérnagas ni saltos.

## Lo que vive en cada bioma

Decidido con el usuario (22-11-2026), tras el pantano: cada bioma tiene su vida, que no es de la
partida (`src/view3d/engine/life/`: motas que vuelan, animalitos sentados en el decorado y los que se
van volando, todos como datos en `kinds.ts`).

- **Pequeños**: un animal es más pequeño que un soldado, y una mota, un punto.
- **Del bioma, no de un equipo**: colores apagados del terreno donde viven; nunca los de un lado, que
  nadie los confunda con una unidad.
- **No estorban**: no tapan unidades ni casillas, y no se tocan (el clic va a lo que hay debajo).
- **Poco y cerca**: solo alrededor de lo que se mira, unos cuantos.
- Con «reducir el movimiento», las motas no salen y los animales se quedan quietos.

### Bosque

Decidido con el usuario (22-11-2026). Lo suyo va solo en el tema Bosque (`THEME_PIECES.Forest`): los árboles de la llanura no lo llevan.
Los animales, modelos de Ashfox a 32 por casilla (al final de `tools/art/ashfox/models/terrain.mjs`), en
pardos apagados como el suelo y los troncos.

- **Hojas que caen** de las copas cerca de la cámara: puntos verdes y ocres que bajan despacio
  meciéndose y girando (se estrechan y se ensanchan), sin llegar más abajo del suelo. Pocas: es
  ambiente, no otoño (`FALLING_LEAVES`).
- **Ardillas** castañas de cola grande, en el escalón de la copa de abajo del árbol grande (los
  troncos de los árboles casi no se ven desde la cámara); de vez en cuando dan tres saltitos rápidos y
  se giran (`SQUIRREL`). En una de cada cinco casillas de bosque, más o menos.
- **Ciervos** con cuernas, solo en el **borde del bosque**: en la esquina sin copas de la casilla
  cuando da a otro terreno, mirando fuera; de vez en cuando asoman un poco y vuelven (`DEER`; el sitio
  pide el borde con `edge`).
- **Pájaros** pardos con las alas abiertas que salen de una copa, vuelan bajo en arco batiendo las alas
  (visto desde arriba, se estrechan y se ensanchan) y se meten en la copa de otra casilla de bosque
  unas casillas más allá; si no hay ninguna a esa distancia, no salen (`FOREST_BIRDS`, un viajero:
  `travellers.ts`, con su destino: `landing`). Se probó que subieran y se fueran lejos: con la cámara
  cerca se salían por arriba de la pantalla en un momento y no se llegaban a ver.

### Desierto

Decidido con el usuario (22-11-2026). Lo suyo va en la arena (`Sand`, `Cactus` y, los buitres,
también `SandMountain`), que solo sale en el tema Desierto. Los animales, a 32 por casilla como los del
bosque, en colores apagados de la arena y la roca.

- **Remolinos de polvo**: de vez en cuando, cerca de la cámara, un embudo pequeño de granos de arena
  claros que suben girando, más abierto arriba, que se mueve un poco con el viento y se deshace
  (`DUST_DEVILS`: cada remolino es una tanda de motas que nacen juntas, `together`). El polvo de las
  ráfagas sigue como estaba (`SAND_DUST`).
- **Lagartijas** pardas con manchas, planas y de cola larga, tomando el sol encima de una **losa de
  arenisca** (en algunas casillas de arena, en una esquina, medio enterrada para que no flote en la
  ladera de una duna; en el centro va la unidad) o en la arena al pie del cactus. De vez en cuando hacen
  sus flexiones (suben y bajan dos veces) y se giran (`LIZARD`).
- **Bolas rodadoras**: de ramas secas, redondas con ramitas que asoman. Cruzan unas casillas de arena
  con el viento, rodando y dando botes, y suben y bajan las dunas (van por el suelo: `onTheGround`). No
  atraviesan una meseta: solo salen si hay arena todo el camino (`TUMBLEWEEDS`, con `Landing.toward` y
  `overland`).
- **Buitres** casi negros, con golilla clara, cabeza pelada rosada y las plumas de la punta de las
  alas separadas, como dedos. Planean sin batir las alas dando vueltas en lo alto, con su sombra en la
  arena (la del sol, como todo), y llegan y se van de lejos en espiral (`VULTURES`).
- Lo raro y que se tiene que ver (remolinos, bolas, buitres) nace cerca del centro de lo que se mira
  (`reach`): del cuadrado alrededor de la cámara solo sale en pantalla la parte del medio y, de las
  primeras pruebas, casi todo nacía fuera.

### Nieve

Decidido con el usuario (22-11-2026). Lo suyo va en la nieve y el hielo (`Snow`, `Frosty`,
`SnowWood` e `Ice`), que solo salen en el tema Nevado. Los animales, a 32 por casilla como los del
bosque, en colores apagados.

- **Copos que brillan al sol**: puntitos blancos que bajan muy despacio sobre la nieve y el hielo,
  meciéndose con el viento; casi no se ven y, de vez en cuando, uno da un destello corto y se agranda
  (suman su luz, como las luciérnagas: así destacan sobre lo blanco). Cerca del centro de lo que se
  mira (`SNOW_GLITTER`). Primero llevaban un halo y, de cerca, parecían bolas de luz.
- **Pingüinos** negro azulado con la tripa blanca y el pico y las patas naranja apagado, en grupitos
  de uno a tres en el **hielo de la orilla** (la casilla de hielo que da al agua), a un lado del centro
  (en el centro va la unidad) y mirando al agua. Van en el suelo de la casilla: el hielo no lleva
  decorado (`onTheGround`, y el borde que piden es el agua: `edge: 'water'`). De vez en cuando dan unos
  pasitos de pato (se balancean de un pie a otro) y, alguna vez, se tumban de barriga, se deslizan
  hasta el borde, caen al agua y se hunden; al rato saltan del agua de cabeza, en arco, caen de pie en
  su sitio y se dan la vuelta para volver a mirar al agua (`PENGUIN`). El agua puede estar un escalón
  por debajo del hielo: se tiran y saltan lo que haga falta (`drop` del sitio).
- **Focas** grises con manchas, tumbadas en el hielo de la orilla junto a los pingüinos, mirando al
  agua; de vez en cuando levantan la cabeza, apoyadas en la cola, y miran a un lado y a otro (`SEAL`).
- Los movimientos de los animales son posturas a lo largo del tiempo (`CritterMove.pose`: subir,
  adelantarse, girarse, inclinarse y ladearse), y pueden tener otro que hacen alguna vez
  (`sometimes`): la zambullida.

### Llanura

Decidido con el usuario (22-11-2026). Lo suyo va solo en el tema Llanura (`THEME_PIECES.Plains`): la
hierba, las flores, los árboles y el agua del bosque no lo llevan. Los animales, a 32 por casilla como
los demás, en colores apagados (nada de rojo ni turquesa, que son de los equipos).

- **Mariposas** amarillas y blancas de cuerpo oscuro, con una mancha oscura en la punta de las alas de
  delante: revolotean sobre las casillas de flores en lazos que no se repiten, subiendo y bajando y
  batiendo las alas deprisa (`YELLOW_BUTTERFLIES`, `WHITE_BUTTERFLIES`). Más pequeñas se perdían.
- **Conejos** pardos grises de cola blanca y orejas largas, metidos en su **madriguera**: un bulto bajo
  de hierba con la boca de tierra arriba, en una esquina de algunas casillas de hierba. De vez en cuando
  asoman, miran a un lado y a otro con un saltito y se vuelven a meter (`RABBIT`). Quietos, no se ven.
  La madriguera de tierra y más alta parecía una maceta.
- **Peces** verdes plateados que, de vez en cuando, saltan del agua en arco cerca de la cámara: suben
  de morro y caen de cabeza (`JUMPING_FISH`; salen enteros de debajo del agua, sin crecer).
- **Bandadas de gansos en V**, pardos de cuello negro con la mejilla clara: de vez en cuando pasan
  altos, en línea recta de lado a lado de lo que se mira, batiendo las alas despacio, con su sombra en
  el suelo (`GEESE`: una tanda de siete, cada uno en su puesto de la V).

## Cielo y fondo

Decidido con el usuario (16-11-2026): el tablero es **una isla de juguete en un mar que llega al
horizonte**, bajo un cielo de dibujo animado. Se eligió frente a una tierra de bloques alrededor (el
tablero destacaba menos) y a un mar de nubes (seguía pareciendo que flotaba).

**Cada tema, su alrededor** (decidido con el usuario el 22-11-2026): que todos los temas fueran una
isla en el mar «es raro», sobre todo en el desierto. El tablero sigue siendo una meseta que sobresale
de un suelo liso hasta el horizonte (no hace falta barrera: el borde de acantilado dice dónde acaba el
mapa), pero ese suelo y sus cerros son del tema: el mar con islotes (llanura, bosque y pantano), el
**mar de dunas** con mesetas de cañón en el desierto y el **mar helado** con icebergs en el nevado.
Se descartó la tierra del tema alrededor con una barrera invisible: se volvió a probar en el desierto
(la arena del tablero siguiendo a su altura, más apagada fuera) y, al lado del mar de dunas, el borde
del mapa casi no se veía (solo en los escalones de altura y en lo sin explorar), lo de fuera parecía
mapa jugable y la arena de píxeles hasta el horizonte cargaba mucho. De rendimiento iban igual (un
plano con su shader: unos 0,1 ms por fotograma); para que se pareciera de verdad al tablero haría
falta relieve de columnas alrededor, y eso sí costaría.

- **Cielo en bandas**: una cúpula con seis bandas secas del horizonte (claro) al cenit (azul), sin
  degradado suave, como la sombra de dos tonos de las piezas. Sol **cuadrado** de píxel con un halo.
- **Nubes de voxels**: cada nube es la suma de unas cuantas esferas de voxels (1,6 casillas), así el
  borde sale escalonado como el pixel art y no como una losa. Blancas por arriba y azul gris por el
  fondo (el suelo de la nube es plano), con el material cartoon; bajas y lejos del mapa para que se
  vean por encima del mar al inclinar la cámara; pasan despacio con el viento (solo cambia la posición
  de cada voxel). Código: `engine/core/sky.ts`.
- **Mar**: un plano por debajo del agua del tablero (se ve el borde de tierra, como un acantilado)
  que recibe la sombra del mapa. Para que el tablero se asiente en él y no parezca puesto encima
  (primera versión, plana y de un solo azul: «no queda integrado»), el agua va en escalones de
  casilla con el borde mellado: **bajío** claro pegado a la tierra, agua media y **hondo** del azul
  del agua del tablero. Al pie de la tierra late una franja de **espuma** de píxel, y los brillos
  son rayitas de tres píxeles que titilan (no líneas largas), solo cerca de la tierra. Los tonos van
  por tema: templado y verde de agua estancada en el pantano.
- **Mar de dunas** (desierto): arena en vez de agua, con las mismas franjas melladas de casilla. Pegada
  a la tierra, arena amontonada lisa y clara (hace de bajío); más allá, dunas de través al viento (el
  mismo que ondula la arena del tablero), más marcadas cuanto más lejos y de poco contraste para no
  quitarle protagonismo al tablero: cara al sol larga en dos tonos, cresta clara y cara de sotavento
  en sombra, estrecha. El borde entre tonos va mellado en bloques de tres texels: con ruido de puntos
  sueltos se veía deshilachado. Por encima corren con el viento hilos de arena (rayitas, como los
  brillos del mar).
- **Mar helado** (nevado): pegada a la tierra, agua abierta con trozos de hielo sueltos y redondos
  (enlaza con el agua del tablero y hace que destaque su borde blanco); luego, témpanos separados
  por canales de agua; y lejos, la banquisa, placas grandes juntas con grietas finas. Las placas son
  celdas de Voronoi en texels, cada una entera de un tono (hielo, hielo en sombra o nevada): con un
  círculo de nieve en el centro de cada una parecían huevos fritos. **Ninguna placa se corta**: a
  diferencia del mar y las dunas, las franjas no van por casilla sino por placa (la decide su
  centro, mellada placa a placa), y todas son de la misma rejilla; la banquisa hace sus placas
  grandes juntando vecinas, sin grieta entre ellas. Al principio cada franja tenía placas de otro
  tamaño y se elegía por casilla, y donde cambiaba las placas quedaban cortadas a escalones y
  rectángulos (22-11-2026, «rara esta zona»). Al pie de la tierra, un reborde de hielo blanco
  (quieto, en vez de la espuma) y escarcha que titila. Es el suelo más caro (mira 9 placas por píxel
  dos veces: la suya y las que no se juntan con ella): con el temporizador de la GPU, solo el suelo,
  unos 0,2 ms por fotograma, frente a unos 0,1 del mar y de las dunas.
- **Islotes** alrededor (14, siempre los mismos): cada uno es una sierra pequeña con el relieve de
  las montañas del tablero (`massif.ts`, `reliefColors.ts`): playa baja, tierra del tema, roca pelada
  en las laderas empinadas y manchas de color, con su propio bajío y espuma. En el desierto son
  mesetas de cañón a capas, como las del tablero, y en el nevado, icebergs tabulares: mesetas de
  hielo azul en la línea del agua y blancas arriba. Dicen que el mapa es un trozo de un mundo. Código:
  `engine/terrain/islets.ts`.
- **El agua en el borde del mapa** (22-11-2026): un río o un lago que llega al borde acababa en una
  pared azul frente al suelo de alrededor (con el mar no se notaba; con las dunas y el hielo, sí). El
  lateral del agua que da fuera del mapa es de tierra, la misma que asoma en el lateral de las
  casillas de tierra del tema: tierra en la llanura y el bosque, barro en el pantano, roca helada en
  el nevado y la arena del pie de las dunas en el desierto. Así la meseta del tablero se lee entera y
  el agua queda dentro. Se prefirió a una cascada al suelo de alrededor, que en el desierto (agua
  cayendo a la arena) no tenía sentido. Código: `engine/terrain/water.ts` (`edgeSides`) y los tonos,
  `bankOf` en `pieces.ts`.
- **Niebla del horizonte**: del color de abajo del cielo, empieza pasado el mapa (nunca lo tapa) y
  funde el mar con el cielo.
- **Con el clima**: cielo, nubes y niebla cambian a la vez que la luz: gris y sin sol con lluvia,
  oscuro con tormenta, blanco con nieve, ocre con la tormenta de arena.
- Para ver el cielo, la cámara se puede inclinar hasta 12° sobre el suelo.
- Las partículas del clima (copos, polvo) no crecen a menos de 12 casillas de la cámara: con la
  cámara baja un copo pegado al objetivo tapaba media pantalla.
- Código: `src/view3d/engine/core/sky.ts` (cielo y nubes), `engine/terrain/surroundings.ts` (qué
  suelo y qué cerros lleva cada tema), `engine/terrain/surface.ts` (el suelo de alrededor),
  `sea.ts` (mar), `duneSea.ts` (mar de dunas), `iceSea.ts` (mar helado), `islets.ts` (islotes) y los
  colores de cada clima en `engine/core/world.ts` (`WEATHER_MOODS`).

## Cómo comprobarlo

- Capturas de frente, de lado, de espaldas y **desde arriba como la cámara del juego** (elevación
  30–45°), y cada animación con `replay` (skill `ashfox`).
- En el playground (`/units3d.html`) con la luz del juego y junto a las demás unidades: mismo tamaño
  y que se distinga a la primera.
- Ponerlo al lado del sprite 2D: que lleve lo mismo y del mismo color, aunque no sea igual.

## Límites técnicos que condicionan el estilo

- **Ashfox no deja girar los huesos en reposo:** la pose se hace girando cubos (`rotation` y `pivot`
  de cada cubo; admiten giro en varios ejes).
- **20 000 caracteres por fichero `.ashfox`**, pero no por modelo: el generador reparte cada modelo en
  módulos (esqueleto, textura, geometría) y cada uno tiene su límite. El soldado, el que más ocupa,
  se queda en unos 8 400 en su fichero más grande: hay sitio para mucho más detalle.
