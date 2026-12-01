# Modelos 3D con Ashfox (prototipo)

Fuentes `.ashfox` de los modelos 3D del juego (`index.html`; para verlos, `units3d.html`). [Ashfox](https://ashfox.io) describe
un modelo como datos: cubos colgados de huesos, una textura de pixel art hecha con paleta, manchas y
«stamps», y animaciones por fotogramas clave. Sale un GLB con su textura y sus animaciones, que carga
`src/view3d/engine/pieces/glbModels.ts`.

Los `.ashfox` no se escriben a mano: los genera `generate.mjs` a partir de descripciones cortas en
`models/` (cada modelo son sus cubos con su pintura y, si se mueve, sus huesos y sus animaciones),
a semejanza del arte 2D del juego. El generador calcula y coloca en el atlas el trozo de textura de
cada cubo, que Ashfox no coloca solo.

| Fichero | Que describe | Salida |
|---|---|---|
| `models/terrain.mjs` | casillas (con variantes de detalles) y decorado; las montañas y la arena no: son relieve (`src/view3d/engine/terrain/relief.ts`) | `terrain/` → `public/assets/models/terrain/` |
| `models/buildings.mjs` | los edificios, uno por lado (`blue`, `red`, `neutral`) | `buildings/` → `.../buildings/` |
| `models/units.mjs` | las unidades, una por equipo (`blue`, `red`), con huesos y animaciones `idle`, `drive` y `fire` | `units/` → `.../units/` |
| `models/shots.mjs` | lo que vuela en la escena de combate, una pieza por arma (`SHOT_PIECES` en `src/view3d/systems/battle/weapons.ts`): balas, trazadora, obuses, granada de mortero, cohete, misiles, bomba y proyectil antiaereo; miran al norte, como las unidades, y el juego las gira hacia donde vuelan | `shots/` → `.../shots/` |

El juego busca el modelo de cada tipo del contenido por su id en minusculas (`units/tank_blue`,
`buildings/city_neutral`); un tipo sin modelo sigue con su modelo de bloques. Que terreno usa que
casilla y decorado (y lo que cambia cada tema, `THEME_PIECES`), `src/view3d/engine/terrain/pieces.ts`.

## Generar y exportar

Ashfox pide Node 24 (el juego va con Node 22), asi que no esta en el `package.json`: se instala
aparte, por ejemplo en una carpeta fuera del repo:

```sh
npm install --save-dev https://github.com/sigee-min/ashfox/releases/download/v2.0.1/ashfox-cli.tgz node@24
```

Desde la raiz del juego:

```sh
node tools/art/ashfox/generate.mjs                                                       # escribe los .ashfox
ASHFOX=<carpeta>/node_modules/.bin/ashfox node tools/art/ashfox/generate.mjs --export    # y los GLB
ASHFOX=... node tools/art/ashfox/generate.mjs --export --only soldier_blue,soldier_red   # solo esos
node tools/art/ashfox/generate.mjs --muzzles                                             # solo las bocas del arma en los GLB que hay
```

Cada modelo sale repartido en modulos: `<grupo>/<nombre>.ashfox` importa los de `<grupo>/<nombre>/`
(`rig`: huesos y animaciones; `skin`: el atlas y el trozo de cada cubo; `paint`: la textura pintada;
`body`: la geometria). Ashfox no admite mas de 20000 caracteres por fichero, y asi cada parte tiene
el suyo. Se valida, se captura y se exporta `<grupo>/<nombre>.ashfox`, como siempre.

Ashfox pone siempre un pixel de textura por unidad (16 por casilla, la mitad que los sprites de
32×32). Un modelo con `detail: 2` se describe a 32 unidades por casilla y tiene el doble de pixeles
por lado; al exportarlo, el generador encoge su hueso raiz a la mitad en el GLB y el juego lo ve del
tamaño de siempre. Por eso esos modelos se exportan con el generador (`--only`), no con
`ashfox export` a mano. El soldado (`trooper` en `models/units.mjs`) es el primero asi.

Cada unidad que ataca lleva tambien las bocas de su arma: un nodo vacio `muzzle` en el GLB (y
`muzzle_2` si tiene dos cañones: el tanque, el antiaereo y el caza), colgado del hueso del arma (asi va
con la torreta, el cañon y la animacion `fire`), de donde salen las balas de la escena de combate: una
por boca en cada disparo (el daño es el de una). Se eligen en `MUZZLES` (`models/units.mjs`): los cubos
del arma, en orden, y la cara por la que sale (de frente, salvo el mortero, por arriba, y el bombardero,
por debajo de las bombas de las alas: las suelta). El generador
los pone en el JSON del GLB al exportar (con el nombre que da `muzzleNodeName`, el mismo que busca el juego) y, con `--muzzles`, en los GLB que ya hay sin pasar por Ashfox
(respeta `--only`). En el playground, «Ver las bocas del arma» las marca en cada modelo.

Lo que Ashfox exige (el generador ya lo cumple o avisa):

- Toda la geometria cuelga de un hueso, y cada cubo de un hueso que existe.
- En una pista de animacion todas las claves llevan la misma interpolacion, y un bucle acaba como
  empieza (las ruedas y las helices giran a saltos, aprovechando que se ven igual cada 90 o 180 grados).
- Ningun cubo puede quedar tapado del todo por otro.
- Los nombres de exportacion van en minusculas y los numeros sin restos de coma flotante.
- No sobrescribe: el generador borra cada `.glb` antes de exportarlo.

## Sonidos

Los efectos de sonido tambien salen de aqui: `models/sounds.mjs` los describe, `sounds.mjs` escribe
los `.ashfox` en `sounds/` y la lista `src/audio/soundList.ts`, y con `--export` los WAV en
`public/assets/sfx/` (uno por variante). Detalles en la skill `ashfox`, "Sonidos".

```sh
node tools/art/ashfox/sounds.mjs
ASHFOX=<carpeta>/node_modules/.bin/ashfox node tools/art/ashfox/sounds.mjs --export
```
