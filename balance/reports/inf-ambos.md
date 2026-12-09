# Informe de equilibrio: inf-ambos

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 08:50.

**Cambios de esta variante:**

- `UNIT.command.Soldier`: 1 → 2
- `UNIT.command.SSoldier`: 1 → 2
- `UNIT.command.BSoldier`: 1 → 2
- `UNIT.command.MSoldier`: 1 → 2
- `HIT_CHANCE.Tank.Soldier`: 0.6 → 0.7
- `HIT_CHANCE.Tank.SSoldier`: 0.6 → 0.7
- `HIT_CHANCE.Tank.MSoldier`: 0.6 → 0.7
- `HIT_CHANCE.Tank.FSoldier`: 0.6 → 0.7
- `HIT_CHANCE.BSoldier.Tank`: 0.4 → 0.3

## Avisos

- Duracion mediana 44 dias (objetivo 15-25).
- 55 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.45x la mediana (destruye 0.43 por cada 1 que cuesta).
- Jeep: rinde 0.45x la mediana (destruye 0.44 por cada 1 que cuesta).
- Tanque ligero: rinde 0.57x la mediana (destruye 0.56 por cada 1 que cuesta).
- Antiaéreo: rinde 1.75x la mediana (destruye 1.71 por cada 1 que cuesta).
- Motorizado: rinde 0.44x la mediana (destruye 0.43 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.34x la mediana (destruye 0.34 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.Antiair`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 18 / 9 (30 % / 15 %) |
| Sin terminar | 33: con ventaja clara 15 / 15, igualadas 3 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 15 / 0 / 12 / 0 |
| Dias (mediana, p10-p90, media) | 44 (33-55), 44.3 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 61 % (56 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 72 % (57 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 82 % (57 partidas) |
| Dia 10: edificios / valor del ejercito | 8.9 vs 9.2 / 37846 vs 37024 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.1 / 13.0 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 859 | 15.9 | 0.44 | 41 % | 360 | 0 |
| Soldado | 1500 | 426 | 7.9 | 1.44 | 0 % | 214 | 2609 |
| Tanque ligero | 7000 | 362 | 6.7 | 0.56 | 40 % | 293 | 0 |
| Artillería | 8000 | 338 | 6.2 | 0.96 | 26 % | 225 | 0 |
| Antiaéreo | 8000 | 326 | 6.0 | 1.71 | 48 % | 239 | 0 |
| Bombardero | 13000 | 309 | 5.7 | 1.29 | 49 % | 754 | 0 |
| Escudero | 2500 | 249 | 4.6 | 1.00 | 31 % | 114 | 620 |
| Lanzamisiles | 11000 | 245 | 4.5 | 0.84 | 50 % | 227 | 0 |
| Helicóptero | 10000 | 241 | 4.4 | — | 25 % | 0 | 0 |
| Tanque | 12000 | 236 | 4.4 | 0.43 | 46 % | 255 | 0 |
| Bazuca | 2500 | 235 | 4.3 | 1.40 | 26 % | 105 | 412 |
| Mortero | 2500 | 230 | 4.2 | 0.97 | 18 % | 41 | 338 |
| Suministros | 6000 | 228 | 4.2 | — | 23 % | 0 | 0 |
| Tanque anfibio | 11000 | 228 | 4.2 | 0.34 | 29 % | 167 | 0 |
| Motorizado | 2500 | 222 | 4.1 | 0.43 | 31 % | 45 | 344 |
| Caza ligero | 15000 | 219 | 4.0 | 1.12 | 43 % | 501 | 0 |
| Transporte | 8000 | 213 | 3.9 | — | 25 % | 0 | 0 |
| Barricada | 5000 | 175 | 3.2 | — | 45 % | 0 | 0 |
| Caza | 20000 | 75 | 1.4 | 1.25 | 48 % | 118 | 0 |

## Duelos (terreno Grass)

Entre unidades iguales, daño hecho / daño devuelto al atacar primero: 2.2. En un duelo a muerte gana quien empieza el 98 % de las veces.

Los cruces mas rentables para el atacante (valor quitado por cada 1000 de coste, en un ataque):

| Atacante | Defensor | Daño | Contraataque | Destruye | Valor/1000 |
|---|---|---:|---:|---:|---:|
| BSoldier | Missile_truck | 64.4 | 0.0 | 0 % | 2834 |
| MSoldier | Missile_truck | 64.1 | 0.0 | 0 % | 2822 |
| MSoldier | WTank | 54.6 | 0.0 | 0 % | 2402 |
| BSoldier | WTank | 54.4 | 20.2 | 0 % | 2392 |
| Antiair | Fighter | 84.6 | 0.0 | 0 % | 2116 |
| BSoldier | Transport | 64.9 | 0.0 | 0 % | 2076 |
| MSoldier | Transport | 64.5 | 0.0 | 0 % | 2063 |
| BSoldier | Antiair | 54.5 | 0.0 | 0 % | 1744 |
