# Informe de equilibrio: inf-mando-a

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 11:37.

**Cambios de esta variante:**

- `UNIT.command.Soldier`: 1 → 2
- `UNIT.command.SSoldier`: 1 → 2
- `UNIT.command.BSoldier`: 1 → 2
- `UNIT.command.MSoldier`: 1 → 2
- `SETTINGS.commandPerBuilding`: 3 → 1

## Avisos

- Duracion mediana 49 dias (objetivo 15-25).
- 90 % de partidas sin terminar en 60 dias.
- Soldado: rinde 2.97x la mediana (destruye 4.21 por cada 1 que cuesta).
- Tanque: rinde 0.55x la mediana (destruye 0.78 por cada 1 que cuesta).
- Jeep: rinde 0.50x la mediana (destruye 0.71 por cada 1 que cuesta).
- Motorizado: rinde 0.43x la mediana (destruye 0.61 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.37x la mediana (destruye 0.53 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Soldier`: 1500 → **2000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 5 / 1 (8 % / 2 %) |
| Sin terminar | 54: con ventaja clara 27 / 23, igualadas 4 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 6 / 0 / 0 / 0 |
| Dias (mediana, p10-p90, media) | 49 (25-57), 43.5 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 56 % (55 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 73 % (56 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 88 % (56 partidas) |
| Dia 10: edificios / valor del ejercito | 8.9 vs 9.2 / 34224 vs 34271 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 8.0 / 9.5 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 945 | 24.2 | 0.71 | 39 % | 552 | 0 |
| Transporte | 8000 | 381 | 9.7 | — | 20 % | 0 | 0 |
| Suministros | 6000 | 345 | 8.8 | — | 20 % | 0 | 0 |
| Helicóptero | 10000 | 275 | 7.0 | — | 21 % | 0 | 0 |
| Artillería | 8000 | 245 | 6.3 | 1.63 | 9 % | 254 | 0 |
| Tanque ligero | 7000 | 237 | 6.1 | 1.08 | 33 % | 285 | 0 |
| Antiaéreo | 8000 | 231 | 5.9 | 1.85 | 31 % | 170 | 0 |
| Barricada | 5000 | 192 | 4.9 | — | 49 % | 0 | 0 |
| Bombardero | 13000 | 180 | 4.6 | 1.47 | 34 % | 528 | 0 |
| Caza ligero | 15000 | 178 | 4.5 | 1.42 | 40 % | 465 | 0 |
| Soldado | 1500 | 101 | 2.6 | 4.21 | 0 % | 107 | 2432 |
| Tanque | 12000 | 100 | 2.6 | 0.78 | 31 % | 154 | 0 |
| Lanzamisiles | 11000 | 92 | 2.4 | 0.95 | 34 % | 80 | 0 |
| Mortero | 2500 | 79 | 2.0 | 1.44 | 25 % | 27 | 261 |
| Caza | 20000 | 77 | 2.0 | 1.26 | 55 % | 154 | 0 |
| Motorizado | 2500 | 69 | 1.8 | 0.61 | 30 % | 14 | 210 |
| Tanque anfibio | 11000 | 68 | 1.7 | 0.53 | 21 % | 61 | 0 |
| Escudero | 2500 | 66 | 1.7 | 1.90 | 30 % | 40 | 265 |
| Bazuca | 2500 | 52 | 1.3 | 1.90 | 19 % | 41 | 201 |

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
