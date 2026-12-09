# Informe de equilibrio: inf-mando

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 08:50.

**Cambios de esta variante:**

- `UNIT.command.Soldier`: 1 → 2
- `UNIT.command.SSoldier`: 1 → 2
- `UNIT.command.BSoldier`: 1 → 2
- `UNIT.command.MSoldier`: 1 → 2

## Avisos

- Duracion mediana 46 dias (objetivo 15-25).
- 48 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.45x la mediana (destruye 0.44 por cada 1 que cuesta).
- Jeep: rinde 0.50x la mediana (destruye 0.48 por cada 1 que cuesta).
- Tanque ligero: rinde 0.59x la mediana (destruye 0.56 por cada 1 que cuesta).
- Bazuca: rinde 1.56x la mediana (destruye 1.50 por cada 1 que cuesta).
- Antiaéreo: rinde 1.80x la mediana (destruye 1.73 por cada 1 que cuesta).
- Motorizado: rinde 0.58x la mediana (destruye 0.55 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.34x la mediana (destruye 0.32 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.BSoldier`: 2500 → **3000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Antiair`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 18 / 13 (30 % / 22 %) |
| Sin terminar | 29: con ventaja clara 14 / 14, igualadas 1 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 19 / 0 / 12 / 0 |
| Dias (mediana, p10-p90, media) | 46 (34-55), 46.4 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 60 % (58 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 76 % (59 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 83 % (59 partidas) |
| Dia 10: edificios / valor del ejercito | 8.9 vs 9.2 / 37846 vs 37024 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.1 / 13.0 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 863 | 15.9 | 0.48 | 42 % | 406 | 0 |
| Soldado | 1500 | 431 | 8.0 | 1.41 | 0 % | 203 | 2583 |
| Tanque ligero | 7000 | 364 | 6.7 | 0.56 | 41 % | 296 | 0 |
| Antiaéreo | 8000 | 332 | 6.1 | 1.73 | 48 % | 227 | 0 |
| Artillería | 8000 | 328 | 6.1 | 0.93 | 28 % | 217 | 0 |
| Bombardero | 13000 | 299 | 5.5 | 1.25 | 46 % | 716 | 0 |
| Escudero | 2500 | 260 | 4.8 | 0.96 | 36 % | 109 | 666 |
| Lanzamisiles | 11000 | 253 | 4.7 | 0.80 | 52 % | 221 | 0 |
| Helicóptero | 10000 | 242 | 4.5 | — | 24 % | 0 | 0 |
| Suministros | 6000 | 238 | 4.4 | — | 25 % | 0 | 0 |
| Bazuca | 2500 | 235 | 4.3 | 1.50 | 26 % | 123 | 433 |
| Mortero | 2500 | 234 | 4.3 | 0.98 | 20 % | 43 | 336 |
| Tanque | 12000 | 225 | 4.2 | 0.44 | 42 % | 219 | 0 |
| Tanque anfibio | 11000 | 223 | 4.1 | 0.32 | 30 % | 156 | 0 |
| Caza ligero | 15000 | 222 | 4.1 | 1.21 | 45 % | 533 | 0 |
| Transporte | 8000 | 214 | 4.0 | — | 25 % | 0 | 0 |
| Motorizado | 2500 | 210 | 3.9 | 0.55 | 33 % | 44 | 344 |
| Barricada | 5000 | 176 | 3.3 | — | 43 % | 0 | 0 |
| Caza | 20000 | 66 | 1.2 | 1.17 | 53 % | 105 | 0 |

## Duelos (terreno Grass)

Entre unidades iguales, daño hecho / daño devuelto al atacar primero: 2.2. En un duelo a muerte gana quien empieza el 98 % de las veces.

Los cruces mas rentables para el atacante (valor quitado por cada 1000 de coste, en un ataque):

| Atacante | Defensor | Daño | Contraataque | Destruye | Valor/1000 |
|---|---|---:|---:|---:|---:|
| BSoldier | Missile_truck | 64.4 | 0.0 | 0 % | 2834 |
| MSoldier | Missile_truck | 64.1 | 0.0 | 0 % | 2822 |
| MSoldier | WTank | 54.6 | 0.0 | 0 % | 2402 |
| BSoldier | WTank | 54.4 | 20.2 | 0 % | 2392 |
| BSoldier | Tank | 44.3 | 27.5 | 0 % | 2125 |
| Antiair | Fighter | 84.6 | 0.0 | 0 % | 2116 |
| BSoldier | Transport | 64.9 | 0.0 | 0 % | 2076 |
| MSoldier | Transport | 64.5 | 0.0 | 0 % | 2063 |
