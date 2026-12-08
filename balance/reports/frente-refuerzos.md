# Informe de equilibrio: frente-refuerzos

40 partidas (ai vs ai), semillas 1-40, maximo 60 dias. 2026-12-08 19:34.

## Avisos

- Duracion mediana 46 dias (objetivo 15-25).
- 78 % de partidas sin terminar en 60 dias.
- Soldado: rinde 1.77x la mediana (destruye 2.03 por cada 1 que cuesta).
- Tanque: rinde 0.43x la mediana (destruye 0.50 por cada 1 que cuesta).
- Artillería: rinde 1.50x la mediana (destruye 1.72 por cada 1 que cuesta).
- Jeep: rinde 0.44x la mediana (destruye 0.51 por cada 1 que cuesta).
- Tanque ligero: rinde 1.94x la mediana (destruye 2.23 por cada 1 que cuesta).
- Caza ligero: rinde 2.16x la mediana (destruye 2.48 por cada 1 que cuesta).
- Motorizado: rinde 0.46x la mediana (destruye 0.53 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.25x la mediana (destruye 0.28 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Soldier`: 1500 → **2000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Artillery`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **9000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.LFighter`: 15000 → **19000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 6 / 3 (15 % / 8 %) |
| Sin terminar | 31: con ventaja clara 13 / 12, igualadas 6 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 5 / 0 / 4 / 0 |
| Dias (mediana, p10-p90, media) | 46 (28-60), 45.6 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 48 % (29 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 68 % (34 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 79 % (34 partidas) |
| Dia 10: edificios / valor del ejercito | 9.9 vs 10.1 / 46676 vs 48023 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 16.5 / 27.4 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Soldado | 1500 | 1058 | 14.5 | 2.03 | 0 % | 998 | 1764 |
| Bazuca | 2500 | 915 | 12.5 | 1.15 | 26 % | 486 | 365 |
| Motorizado | 2500 | 914 | 12.5 | 0.53 | 34 % | 317 | 377 |
| Escudero | 2500 | 909 | 12.4 | 1.05 | 35 % | 610 | 615 |
| Mortero | 2500 | 889 | 12.2 | 1.39 | 33 % | 410 | 353 |
| Jeep | 4000 | 857 | 11.7 | 0.51 | 22 % | 575 | 0 |
| Tanque ligero | 7000 | 269 | 3.7 | 2.23 | 0 % | 1026 | 0 |
| Antiaéreo | 8000 | 189 | 2.6 | 1.58 | 38 % | 114 | 0 |
| Artillería | 8000 | 183 | 2.5 | 1.72 | 32 % | 270 | 0 |
| Suministros | 6000 | 149 | 2.0 | — | 23 % | 0 | 0 |
| Lanzamisiles | 11000 | 146 | 2.0 | 0.99 | 82 % | 192 | 0 |
| Tanque | 12000 | 139 | 1.9 | 0.50 | 55 % | 212 | 0 |
| Tanque anfibio | 11000 | 135 | 1.8 | 0.28 | 28 % | 119 | 0 |
| Barricada | 5000 | 116 | 1.6 | — | 46 % | 0 | 0 |
| Transporte | 8000 | 102 | 1.4 | — | 25 % | 0 | 0 |
| Bombardero | 13000 | 99 | 1.4 | 1.36 | 41 % | 292 | 0 |
| Caza ligero | 15000 | 88 | 1.2 | 2.48 | 0 % | 687 | 0 |
| Caza | 20000 | 82 | 1.1 | 0.93 | 54 % | 87 | 0 |
| Helicóptero | 10000 | 73 | 1.0 | — | 32 % | 0 | 0 |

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
