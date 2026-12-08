# Contenido del juego (ficheros de configuracion)

Los numeros del juego estan en ficheros JSON, sin tocar codigo:

| Fichero | Que hay |
|---|---|
| `src/core/content/units.json` | Las 19 unidades: precio, movimiento, vision, **ataque y daño contra cada unidad**, quien las fabrica y repara, transportes |
| `src/core/content/buildings.json` | Los 6 edificios: ingresos, curacion, proteccion, vision y cual es el cuartel general |
| `src/core/content/movements.json` | Los tipos de movimiento (a pie, vehiculos, aviones, anfibios): su nombre, como se ven (`motion`: a pie, rodando o volando) y si pasan por todo (`crossesEverything`). Uno nuevo es su entrada aqui y su coste en cada terreno |
| `src/core/content/terrain.json` | Los 15 terrenos: nombre, defensa, si esconde, por donde pasa y cuanto cuesta a cada tipo de movimiento, y su letra en los mapas en texto |
| `src/core/content/themes.json` | Los 5 temas de mapa (llanura, desierto...): que terreno es cada letra de los mapas en texto y con que probabilidad sale cada terreno en los mapas al azar |
| `src/core/content/mapgen.json` | El generador de mapas al azar: unidades y edificios de salida, edificios neutrales y lo que tiene que tener cada salida |
| `src/core/content/complexes.json` | Los complejos de edificios de la escaramuza de frente (regla `buildingLayout` = `complexes`): su corazon, sus edificios, su forma, donde salen y lo que da su sector (ver "Complejos") |
| `src/core/content/weather.json` | Los climas: cuanto quitan de movimiento, vision y punteria, cuantos dias duran y en que terreno salen |
| `src/core/content/settings.json` | Reglas por defecto de una partida (dinero inicial, contraataque, niebla, captura...) |
| `src/core/content/ai.json` | Pesos de la IA (cuanto valora matar, capturar, defender la Base...) |
| `src/core/content/missions.json` | Las misiones de la campaña, en orden: mapa en texto, edificios, unidades y equipos (quien los juega, su dinero y su objetivo, si tiene; skill `nueva-mision`) |

Cada fichero tiene su esquema (`units.schema.json`, `buildings.schema.json`): VS Code y otros editores
autocompletan los campos, explican cada uno al pasar el raton y marcan los errores mientras escribes.

Al arrancar, el juego (y los tests) comprueba el contenido con `src/core/content/index.ts` y, si algo
esta mal, dice que y donde, por ejemplo:

```
Contenido del juego no valido (src/core/content):
- unidad Sniper: attack.hitChance nombra "Soldado", que no existe
- unidad Sniper: builtAt nombra "Castle", que no existe
```

Despues `loadContent` (src/core/content/index.ts) lo resuelve en tipos con sus campos con nombre
(`UnitType`, `BuildingType`, `TerrainType`, `WeatherType`, `Theme`), con las referencias ya
comprobadas, en un catalogo por id (`list` en el orden del fichero y `byId`). Las reglas preguntan
`unitTypeOf(s, unit).cost` o `terrainAt(s, pos).protection`: el resto del codigo no cambia. Las
partidas guardan el `id` de cada tipo (`"type": "Tank"`), no su puesto en la lista.

## Cambiar una unidad

Editar sus numeros en `units.json` y `npm test`. Ejemplo: el tanque mas barato y que haga mas daño a la
artilleria:

```jsonc
{
  "id": "Tank",
  "cost": 10000,                      // antes 12000
  "attack": {
    "range": [1, 2],
    "hitChance": { "Artillery": 0.7 /* antes 0.5 */, "Soldier": 0.3, ... }
  },
  ...
}
```

Si el cambio es de equilibrio, medirlo antes (skill `equilibrar`): se puede probar sin tocar el fichero
con `npm run balance -- run --set UNIT.cost.Tank=10000 --set HIT_CHANCE.Tank.Artillery=0.7`.

## Añadir una unidad

El atajo es partir de una parecida:

```
npm run unit -- new Sniper --like Soldier
```

Eso la añade **al final** de `units.json` como copia de la otra: mismos numeros, y **las demas la atacan
con el mismo acierto que a la original** (se copia su columna de daño), la llevan los mismos transportes
y la repara Suministros si reparaba a la original. Se pinta con el dibujo de la original (`"art": "Soldier"`) para
poder probarla y equilibrarla antes de dibujarla. Despues:

1. `name` y `lore` (su apodo y una o dos frases de quien es, en broma) en español e ingles, precio, movimiento... y su `attack.hitChance` (a quien ataca y con
   cuanto acierto). Ajustar el acierto de las demas contra ella si no debe ser igual que contra la
   original.
2. Graficos: `u/b_<id>`, `u/i_<id>` y `u/r_<id>` (skill `arte-retro-diffusion` y `npm run assets`), y
   quitar `"art"` (son los de la interfaz: fichas, compra, retratos).
3. Modelo 3D: `public/assets/models/units/<id en minusculas>_{blue,red}.glb` (skill `ashfox`); sin el, se ve con un modelo de bloques
   (`src/view3d/models/`).
4. `npm test`: dice lo que falte (nombres, referencias que no existen, graficos).

A mano es lo mismo: copiar una unidad al final de la lista, cambiarle el `id`, y añadir su `id` en el
`hitChance` de cada unidad que deba poder atacarla (y en `transport.carries` o en el `heals` de Suministros si toca).

Lista completa de pasos (IA, equilibrio, tests de referencia, notas de parche): skill
`.claude/skills/nueva-unidad/SKILL.md`.

> **El `id` no se cambia y lo que hay no se borra.** Las partidas guardan el `id` de cada unidad,
> edificio, terreno, tema y clima: cambiarlo o quitarlo deja sin leer las que lo tengan. El orden de
> la lista ya no lo guarda nadie, pero es el de los menus y el de los empates de la IA: las unidades
> nuevas van al final y las que existen no se mueven (`tests/content.test.ts` lo comprueba).

## Campos de una unidad

| Campo | Que es |
|---|---|
| `id` | Nombre interno; tambien el de sus imagenes |
| `name` | `{ "es": ..., "en": ... }`, lo que ve el jugador |
| `lore` | `{ "nickname": { "es", "en" }, "text": { "es", "en" } }`: su apodo («El Chulo») y quien es, en broma, en una o dos frases. Sale en Aprender, «Unidades». Toda unidad que se compra lo lleva |
| `cost` | Precio |
| `command` | Puntos de mando que ocupa (regla `commandPoints`): 1 la infanteria, hasta 5 lo mas grande |
| `move` | Casillas por turno |
| `vision` | Radio de vision |
| `movement` | `foot` (a pie), `vehicle`, `air` o `amphibious`: por donde pasa y cuanto cuesta cada terreno |
| `captures` | Puede capturar edificios |
| `attack` | `null` si no ataca; si no, `weapon`, `range: [desde, hasta]`, `firesAfterMove` y `hitChance` |
| `attack.weapon` | El arma que lleva (`rifle`, `machineGun`, `howitzer`, `bomb`...): como sale, vuela, se ve y acaba su disparo en la escena de combate (`src/view3d/systems/battle/weapons.ts`). No cambia las reglas; una nueva, su entrada en `WEAPONS` y en el esquema |
| `attack.range` | Distancias a las que dispara: `[1, 1]` cuerpo a cuerpo, `[3, 5]` artilleria |
| `attack.firesAfterMove` | Puede moverse y disparar en el mismo turno (`false`: solo dispara si no se ha movido, como la artilleria). Va aparte del alcance: una unidad de cuerpo a cuerpo podria no poder, y una de distancia corta si |
| `attack.hitChance` | **Daño**: probabilidad (0..1) de quitar cada punto de vida que le queda al atacante. Con 100 de vida y 0.5 quita unos 50 (menos si el defensor esta en un edificio, ver `protection`). Una unidad que no aparece no se puede atacar |
| `transport` | `{ "slots", "carries" }`: plazas y unidades que lleva |
| `builtAt` | Edificios que la fabrican |
| `repairedAt` | Edificios propios que la curan al empezar la ronda |
| `heals` | Vida que cura a cada unidad propia de al lado con la orden "Reparar" (Suministros: `{ "Tank": 20, ... }`) |
| `classicSprite` | Graficos de 2013: prefijo de imagen segun el terreno |
| `modelSize` | Tamaño de su modelo 3D en el tablero, por uno (si no esta, 1): la infanteria 0,42, los tanques 0,62... (`docs/ESTETICA.md`, "Tamaños en el tablero") |
| `abilities` | Habilidades pasivas (regla `abilities`), ver abajo |
| `ai.support` | No combate: la IA tiene como mucho una |
| `notes` | Comentario libre |

### Habilidades (`abilities`)

Lista de habilidades pasivas: siempre estan activas, no son ordenes. Cada una es una clase (`kind`)
con sus numeros, asi que se pueden dar a cualquier unidad sin tocar codigo. Solo cuentan con la regla
`abilities` (activada por defecto: su modulo de reglas las enchufa). La IA y la prevision de combate
las tienen en cuenta solas, porque pasan por las mismas reglas (`ABILITY_EFFECTS`, `core/abilities.ts`).

| `kind` | Numeros | Que hace | Ahora la tiene |
|---|---|---|---|
| `guard` | `factor` (0..1) | Escudo: los ataques a distancia (alcance minimo > 1) le aciertan `factor` veces | Escudero (0.5) |
| `zoneOfControl` | `stops`: movimientos | Zona de control: un enemigo con ese movimiento que entra en una casilla de al lado se para ahi (sale el turno siguiente). Con niebla, solo si la ve | Barricada (a pie, vehiculos, anfibios) |
| `aura` | `radius`, `defense` (0..1) | Apoyo: a las unidades propias a `radius` casillas o menos les aciertan `defense` veces. No se suma con otras auras; a ella misma no | Suministros (1, 0.9) |
| `piercing` | `ignoreCover` (0..1) | Perforante: ignora esa parte de la proteccion del terreno y del edificio del objetivo | Mortero (1) |
| `scout` | — | Explorador: ve lo que se esconde en el bosque (regla `forestHides`) en todo su radio de vision | Jeep |
| `quickCapture` | `factor` (≥ 1) | Captura rapida: multiplica lo que resta al capturar | Motorizado (1.5) |

```json
"abilities": [{ "kind": "guard", "factor": 0.5 }]
```

Una clase nueva: su forma en `AbilityDef` (`core/content/types.ts`), su validacion en
`ABILITY_SHAPES` (`content/abilities.ts`, de ahi sale `ABILITY_KINDS`), lo que aporta a las listas de
las reglas en `ABILITY_HOOKS` y su sitio en `ABILITY_ORDER` (`core/abilities.ts`: un modificador del acierto, una regla de paso...;
ver `docs/ARQUITECTURA.md`, "Modulos de reglas"), sus textos
(`ability_<kind>` en `src/i18n/es/cards.ts` y `en/cards.ts`, y `abilityVM` en `ui/models/tile.ts`), el esquema y un test en
`tests/abilities.test.ts`.

## Campos de un edificio

| Campo | Que es |
|---|---|
| `id`, `name` | Como en las unidades |
| `hq` | Cuartel general: si lo capturan, ese equipo pierde (exactamente uno) |
| `earning` | Dinero por ronda |
| `heals` | Vida que cura a las unidades que repara |
| `protection` | Multiplica el acierto contra quien esta encima: `0.7` = un 30 % menos de daño |
| `vision` | Radio de vision que da a su dueño (rombo): 3 la Base y la fortaleza, 2 fabricas y aeropuertos, 1 ciudades y pozos |
| `textLetter` | Letra del edificio en el mapa de la partida por texto (`npm run play`): una mayuscula distinta por edificio; la de otro equipo sale en minuscula, asi que ningun terreno puede tener esa letra (ni en minuscula) |

Un edificio nuevo necesita ademas imagenes (`public/assets/img/`), su modelo 3D
(`buildings/<id>_{blue,red,neutral}.glb`, skill `ashfox`) y, para que salga en los mapas al
azar, su sitio en `mapgen.json` (ver "Mapas al azar").

Un campo mas de unidad: `art` (id de otra unidad) = se pinta con su dibujo mientras no tenga el propio.

## Terreno

`terrain.json` tiene los 15 terrenos. **El suelo llano** es el que lleva `"plain": true`
(exactamente uno: el de los mapas vacios del laboratorio, los duelos y las pruebas). Se cambian sus
numeros; uno nuevo necesita su modelo 3D (o su relieve: `TERRAIN_PIECES` en `src/view3d/engine/terrain/pieces.ts`,
skill `ashfox`), su imagen en el atlas (de ella salen los colores de las miniaturas,
`src/ui/terrainColors.ts`) y salir en algun tema (`themes.json`).

| Campo | Que es |
|---|---|
| `protection` | Multiplica el acierto contra quien esta encima: `0.85` = un 15 % menos de daño |
| `hides` | Con niebla (regla `forestHides`), quien esta dentro solo se ve desde al lado |
| `buildable`, `water` | Para el generador de mapas: se puede poner un edificio, cuenta como agua |
| `movement` | Coste de entrar por tipo: `{ "foot": 1, "vehicle": 2, "air": 1, "amphibious": null }`; `null` = no se puede pasar |
| `mapLetter` | Letra que lo nombra en los mapas en texto de las misiones en cualquier tema (agua `~`, carretera `=`...). Los que cambian con el tema (la hierba, el bosque) los da `themes.json` |
| `textLetter` | Letra del terreno en el mapa de la partida por texto (`npm run play`), distinta en cada terreno (no depende del tema) y de la de cada edificio |
| `mapColor` | Su color en el minimapa y en las miniaturas de los mapas (`#rrggbb`): el que tiene en el tablero 3D, para que se reconozca |

En el codigo se consulta con el tipo resuelto y por la partida: `movementOf(s, unit)` (el
movimiento de una unidad), `canMoveOn(unitType.movement, terrainAt(s, pos))`,
`terrainMoveCost(movimiento, terreno)` (core/rules/queries.ts).

## Temas y mapas al azar

`themes.json` tiene los temas de mapa. Cada uno:

| Campo | Que es |
|---|---|
| `id`, `name` | Nombre interno (lo guardan las partidas y los mapas de "Nueva partida") y el que ve el jugador |
| `mapLetters` | Que terreno es cada letra que depende del tema en los mapas en texto: `.` suelo, `T` bosque, `M` monte, `*` adorno |
| `mapColors` | Opcional: el color en el minimapa y las miniaturas (`#rrggbb`) de los terrenos que en este tema se ven de otro color en el tablero 3D (el pantano: agua turbia verde, suelo oliva); los demas, su `mapColor` |
| `generator.terrainChance` | Mapas al azar: para cada terreno que sale en el tema, la probabilidad de partida (`base`) y lo que suma cada vecino igual (`perNeighbour`) |
| `generator.openWater`, `narrowWater`, `shoreWater`, `deepWater` | Que terreno es el agua abierta, los pasos estrechos, la orilla y el agua profunda (null si el tema no la tiene) |
| `generator.mountains` | Mapas al azar: las cordilleras. `terrain` (la montaña del tema), `share` (la parte de la tierra que es montaña) y `spacing` (cada cuantas casillas cambia el ruido: lo largas que son las sierras). Se levantan donde un ruido de crestas es mas alto, no casilla a casilla; sin el, el tema no tiene montañas |

`mapgen.json` es lo que el generador pone en cada mapa: `startingUnits` y `startingBuildings` de cada
salida, `neutralBuildings` (cuantos de cada tipo, `[minimo, maximo]`) y `neutralTotal`, y lo que tiene
que tener una salida para valer (`spawnRadius`, `minSpawnWalkable`, `minSpawnBuildable`, y lo lejos
que estan dos, `minSpawnDistance`) y un mapa (`minLandTiles`, medido con el movimiento de
`landMovement`), el movimiento que tiene que poder cruzar entre sierras (`passMovement`: donde una cordillera corta su camino se abre un paso por lo mas bajo de la cresta). Reglas en `src/core/mapgen/` (un modulo por paso: terreno, montañas, salidas, edificios; los pasos en orden, `steps.ts`); un mapa sale siempre igual con la misma semilla (el
codigo de mapa) y el mismo contenido.

Con la regla `buildingLayout` = `complexes` (la escaramuza de frente, `docs/PLAN-FRENTE.md`) los
edificios no salen sueltos sino en los complejos de `complexes.json` (ver "Complejos"). Lo que es del
mapa va en `mapgen.json`, `complexes`: cuantos neutrales (`count`, en un mapa de 32x32), `spacing`
(entre corazones y de una Base) y `fairness` (los pasos de diferencia que se admiten entre las
copias de una tanda).

## Complejos

`complexes.json` son los grupos de edificios que el generador pone juntos con la regla
`buildingLayout` = `complexes`. Cada uno es un sector: es de quien tiene su **corazon**. La partida
apunta los suyos (`GameState.complexes`: tipo y casilla del corazon).

| Campo | Que es |
|---|---|
| `id`, `name` | Nombre interno (lo guardan las partidas) y el de pantalla |
| `home` | El de salida de cada equipo (exactamente uno): su corazon es la Base y va en la zona de salida, en vez de `startingBuildings` |
| `heart` | El edificio que decide de quien es el sector |
| `buildings` | Los demas edificios del complejo |
| `shape` | Como van alrededor del corazon: `{ "kind": "around", "radius": 2 }` (al azar, a esa distancia o menos; si no esta, este) o `{ "kind": "fixed", "offsets": [[1, 0], [0, 1]] }` (cada edificio de `buildings` en su sitio, [dx, dy] desde el corazon) |
| `placement` | `fair` (si no esta): una copia por equipo, a lo mismo de cada Base; si ya no cabe una tanda entera, uno en el medio. `middle`: siempre uno solo, a igual distancia de todas |
| `weight` | Cuanto sale respecto a los demas (si no esta, 1) |
| `limit` | Veces que puede salir como mucho en un mapa (una tanda cuenta como una) |
| `themes` | Los temas de mapa en los que sale; si no esta, en todos |
| `gives` | Lo que da su sector, si esta conectado: `{ "kind": "reserve", "amount": 500 }` (reserva al dia en la escaramuza de frente; las cantidades estan sin equilibrar) o `{ "kind": "unit", "unit": "LTank", "every": 4 }` (esa unidad gratis en cuanto se toma y luego cada `every` dias, si ya no vive la anterior; sale junto al corazon defendiendolo) |

**Complejo nuevo:** una entrada mas en `complexes.json`, sin tocar codigo. El editor la autocompleta
con `complexes.schema.json`, `npm run check` dice lo que este mal y `tests/complexes.test.ts`
comprueba que cada complejo cabe en un mapa. Para verlo: `/?seed=2013&layout=complexes`.

**Una clase nueva** (otra forma, otro sitio donde ponerlo u otro efecto) si es codigo, una entrada
por lista; el compilador obliga a tenerlas todas:

- **Forma:** su tipo en `ComplexShapeDef` y su validacion en `COMPLEX_SHAPES`
  (`src/core/content/complexes.ts`), y donde van los edificios en `SHAPE_SPOTS`
  (`src/core/mapgen/complexes.ts`).
- **Donde se pone:** su nombre en `ComplexPlacement` y su entrada en `COMPLEX_PLACEMENTS`
  (`src/core/mapgen/complexes.ts`).
- **Efecto:** su tipo en `ComplexEffectDef`, su validacion en `COMPLEX_EFFECTS` y lo que da de
  reserva al dia en `EFFECT_RESERVE` (`src/core/ruleModules/sectorReserve.ts`; 0 si no es reserva).

## Clima

`weather.json` tiene los climas de la regla `weather` (la clase `Climate` de 2013, que no se usaba).
El **neutro** es el que lleva `"clear": true` (exactamente uno, sin efectos: vision 0, `move`
vacio y acierto 1): con el empiezan las partidas. Las partidas guardan el `id`
del clima de hoy y del de mañana.

| Campo | Que es |
|---|---|
| `vision` | Cambio del radio de vision de las unidades: `-1` = ven una casilla menos (nunca baja de 1) |
| `move` | Cambio del movimiento por tipo: `{ "vehicle": -1 }` (nunca baja de 1) |
| `hitChance` | Multiplica el acierto de todos los ataques: `0.9` = un 10 % menos |
| `days` | Cuantos dias dura: `[minimo, maximo]` |
| `chance` | Peso de que salga en cada tema de mapa: `{ "Plains": 3, "Desert": 0, ... }` (0 = nunca) |

El tiempo de cada dia sale de la semilla del mapa (la misma partida tiene siempre el mismo clima) y el
siguiente ya esta decidido: es el pronostico que se ve arriba. Reglas en `src/core/weather.ts`.
Para probar sin el: `--set SETTINGS.weather=false`.

## Reglas e IA

- `settings.json`: `defaults` son las reglas con las que empieza una partida nueva (la pantalla de nueva
  partida y las misiones cambian algunas) y `maxFunds` el dinero maximo (lo que pase se pierde al acabar
  cada accion y cada ronda). Cada regla esta explicada en el esquema (pasar el raton por encima en el
  editor). Que valores puede tener cada una lo dice `SETTINGS_SCHEMA` (`src/core/settingsSchema.ts`): lo
  comprueban al cargar el contenido y al leer una partida guardada, y settings.schema.json tiene que
  decir lo mismo (lo mira `tests/settingsSchema.test.ts`). Un ajuste nuevo va en `MatchSettings`, en
  `SETTINGS_SCHEMA`, en settings.json y en su esquema; si enchufa una pieza de reglas, esa pieza es un
  modulo de reglas (`core/ruleModules/`, `docs/ARQUITECTURA.md`, "Modulos de reglas") cuyo `isOn`
  mira el ajuste: las reglas no lo preguntan. Las que premian atacar: `bounty` (botin al
  destruir), `flankBonus` (acierto extra contra quien ya recibio un ataque ese dia), `criticalBonus`
  (daño de mas en pinza o desde dos niveles mas arriba: los criticos), `noHealUnderFire`
  (quien recibe un ataque no se cura esa noche) y `vetBonus` (acierto por rango de veterania).
  `damageModel` elige como sale el daño por su nombre (`steady`, el de serie: el daño firme, el
  esperado mas una pizca de suerte a favor, de 0 a `damageLuck` por la vida del atacante, y la
  proteccion de la casilla segun la vida que le queda al defensor; `spread`: el esperado +-
  `damageSpread`; `shotByShot`: la tirada de 2013, un disparo por punto de vida): un ajuste de una lista (`choice` en
  `SETTINGS_SCHEMA`), y cada nombre es una entrada de `DAMAGE_MODELS` (`src/core/damage.ts`).
- `ai.json`: pesos de la IA. Cambiarlos cambia como juega: medir con `npm run balance`
  (skill `equilibrar`). Los lee quien juega por su perfil (`AiProfile.weights`; las
  ordenes de la partida, `autopilotProfileOf(contenido)`), nunca de un sitio comun: otros perfiles juegan
  sin tocar el fichero. Ningun numero de la IA va suelto en el codigo: `hqCaptureHeadStart` (la
  Base enemiga, al elegir que capturar), `bigUnitCost` (desde que precio un edificio fabrica lo
  grande) y `minEvictionWeight` (lo minimo que pesa echar a quien defiende o captura) tambien son pesos,
  como los de la escaramuza de frente al elegir que capturar (`src/core/ai/sectors.ts`):
  `sectorHeartHeadStart` y `sectorLinkHeadStart` (el corazon de un sector, y mas si lo deja
  conectado) y `foreignSectorPenalty` (un edificio de un sector ajeno o cortado, que no le serviria).
  `guardRadius` es de las ordenes con destino del jugador: a que distancia de su destino ataca una
  unidad con la orden defender (y cuando da por limpia la zona una con la orden atacar).
  `squadSpread` tambien: cuantas casillas puede adelantarse una unidad de una escuadra en formacion
  (misma orden y destino) a la mas retrasada antes de esperarla. Las ordenes
  las cumple la partida, no la IA (`assistTurn` en `src/core/autopilot/standingOrders.ts`, con los
  pasos de unidad que la IA reutiliza, al acabar el turno de cada equipo: la fase 'standingOrders'
  de `TURN_END_PHASES`, core/actions/turn.ts); escuadras
  y ordenes estan en `src/core/squads/` (fachada `squads.ts`).

Para probar sin tocar ficheros, las variantes de equilibrio cambian los campos de los ficheros por
ruta (`tools/balance/variant.ts`): `--set UNIT.move.Car=7 --set HIT_CHANCE.Tank.Soldier=+0.05
--set MOVE_COST.vehicle.Woods=3 --set TERRAIN.protection.Woods=0.8 --set AI.killBonus=60
--set SETTINGS.initialFunds=8000` (`UNIT.<campo>.<unidad>` con los campos de units.json: `cost`,
`command`, `move`, `vision`; `TERRAIN.<campo>.<terreno>`: `protection`, `buildable`, `water`).

## Como esta hecho

`src/core/content/` tiene un modulo por parte, cada uno con su `validate*` y, si da un tipo
resuelto, su `build*` y ese tipo: `units.ts` (`UnitType`), `buildings.ts` (`BuildingType`),
`terrain.ts` (`TerrainType`), `weather.ts` (`WeatherType`), `themes.ts` (`Theme`), `mapgen.ts`
(`MapgenSettings`), `complexes.ts` (`ComplexType`, y la validacion de cada forma y efecto), `rules.ts`, `ai.ts`, `abilities.ts` (la validacion de cada clase de habilidad,
`ABILITY_SHAPES`). Comparten `check.ts` (mensajes de error) y `types.ts`
(`UnitDef`, `MoveType`...). El resto:

| Modulo | Que hace |
|---|---|
| `index.ts` | lee los JSON (`readContentFiles`), los valida todos a la vez (`validateContent`) y los carga: `loadContent(ficheros)` valida, resuelve los tipos y da el `GameContent` congelado |
| `resolve.ts` | la forma de los ficheros (`Content`) y del contenido resuelto (`ResolvedContent`: un catalogo por parte, `hq`, `plainTerrain`, `clearWeather`, `defaultSettings`, `maxFunds`, `ai`), y `resolveContent` |
| `catalog.ts` | `Catalog<T>` (`list` y `byId`), `findEntry` (undefined si no esta) y `entryOf` (error que lo dice) |
| `default.ts` | `defaultContent()`: el contenido del juego, cargado la primera vez que se pide |

Una parte nueva = un JSON, su esquema y su modulo, sin tocar las demas.

**El contenido es un valor que lleva cada partida**, no un modulo: `loadContent(ficheros)` da un
`GameContent` (ficheros y tablas) **congelado**, y `newGameState` y `readSave` lo ponen en el campo
`GameState.content` (no se guarda: `serialize` escribe el resto). Las reglas y la IA lo leen por la partida:
`unitTypeOf(s, unit).cost`, `buildingTypeOf(s, building).earning`, `terrainAt(s, pos)`, `themeOf(s)`,
(los pesos de la IA, `s.content.ai`, los lee quien juega por su perfil: `defaultAiProfile(contenido).weights`); las reglas por defecto, `settingsWith(contenido, cambios)`;
los nombres en pantalla, `nameOf(unitType)` (settings.ts: el nombre de la entrada en el idioma elegido). Nada lee el contenido al
importar un modulo: el del juego es `defaultContent()` (content/default.ts, se carga la primera vez
que se pide), y lo usan `createMatch`/`loadGame` (core/defaultGames.ts), la interfaz y las
herramientas.

Una variante de `npm run balance` no toca el contenido del juego: `buildVariant`
(tools/balance/variant.ts) aplica sus cambios a una copia de los ficheros y la carga con
`loadContent`, como el juego (se valida, se resuelven todos los tipos y se congela). Sus reglas son las
de ese contenido (`settingsWith(variante.content)`). Los hilos reciben los ficheros, los cargan y se los
pasan a cada partida (`playGame`, `duelMatrix`). Dos contenidos se pueden jugar a la vez en el mismo
proceso (tests/gameContent.test.ts).

