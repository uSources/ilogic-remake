# Informe de equilibrio: frente-sin-refuerzos

40 partidas (ai vs ai), semillas 1-40, maximo 60 dias. 2026-12-08 19:33.

## Avisos

- Duracion mediana 42 dias (objetivo 15-25).
- 88 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.46x la mediana (destruye 0.45 por cada 1 que cuesta).
- Artillería: rinde 1.80x la mediana (destruye 1.77 por cada 1 que cuesta).
- Jeep: rinde 0.55x la mediana (destruye 0.54 por cada 1 que cuesta).
- Tanque ligero: rinde 0.59x la mediana (destruye 0.58 por cada 1 que cuesta).
- Caza: rinde 0.51x la mediana (destruye 0.50 por cada 1 que cuesta).
- Motorizado: rinde 0.58x la mediana (destruye 0.57 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.23x la mediana (destruye 0.23 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Artillery`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.Fighter`: 20000 → **16000** (rinde poco para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 2 / 3 (5 % / 8 %) |
| Sin terminar | 35: con ventaja clara 14 / 18, igualadas 3 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 3 / 0 / 2 / 0 |
| Dias (mediana, p10-p90, media) | 42 (40-53), 44.6 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 47 % (32 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 62 % (37 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 76 % (37 partidas) |
| Dia 10: edificios / valor del ejercito | 9.9 vs 9.9 / 38583 vs 39960 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 14.8 / 25.8 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Soldado | 1500 | 1223 | 15.3 | 1.32 | 18 % | 770 | 1590 |
| Jeep | 4000 | 1162 | 14.5 | 0.54 | 31 % | 880 | 0 |
| Escudero | 2500 | 1028 | 12.8 | 1.20 | 41 % | 825 | 789 |
| Motorizado | 2500 | 983 | 12.3 | 0.57 | 37 % | 369 | 437 |
| Mortero | 2500 | 980 | 12.2 | 1.13 | 35 % | 377 | 382 |
| Bazuca | 2500 | 922 | 11.5 | 0.99 | 28 % | 519 | 536 |
| Tanque ligero | 7000 | 283 | 3.5 | 0.58 | 31 % | 308 | 0 |
| Artillería | 8000 | 197 | 2.5 | 1.77 | 33 % | 322 | 0 |
| Antiaéreo | 8000 | 193 | 2.4 | 1.00 | 35 % | 69 | 0 |
| Suministros | 6000 | 175 | 2.2 | — | 25 % | 0 | 0 |
| Tanque anfibio | 11000 | 125 | 1.6 | 0.23 | 30 % | 110 | 0 |
| Barricada | 5000 | 121 | 1.5 | — | 56 % | 0 | 0 |
| Lanzamisiles | 11000 | 121 | 1.5 | 0.80 | 79 % | 128 | 0 |
| Tanque | 12000 | 119 | 1.5 | 0.45 | 50 % | 152 | 0 |
| Transporte | 8000 | 119 | 1.5 | — | 26 % | 0 | 0 |
| Bombardero | 13000 | 78 | 1.0 | 1.14 | 53 % | 258 | 0 |
| Helicóptero | 10000 | 69 | 0.9 | — | 29 % | 0 | 0 |
| Caza ligero | 15000 | 56 | 0.7 | 1.14 | 50 % | 239 | 0 |
| Caza | 20000 | 54 | 0.7 | 0.50 | 57 % | 41 | 0 |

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
