# Informe de equilibrio: inf-tanque

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 08:50.

**Cambios de esta variante:**

- `HIT_CHANCE.Tank.Soldier`: 0.6 → 0.7
- `HIT_CHANCE.Tank.SSoldier`: 0.6 → 0.7
- `HIT_CHANCE.Tank.MSoldier`: 0.6 → 0.7
- `HIT_CHANCE.Tank.FSoldier`: 0.6 → 0.7
- `HIT_CHANCE.BSoldier.Tank`: 0.4 → 0.3

## Avisos

- Duracion mediana 44 dias (objetivo 15-25).
- 55 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.49x la mediana (destruye 0.47 por cada 1 que cuesta).
- Jeep: rinde 0.45x la mediana (destruye 0.43 por cada 1 que cuesta).
- Tanque ligero: rinde 0.60x la mediana (destruye 0.57 por cada 1 que cuesta).
- Antiaéreo: rinde 1.83x la mediana (destruye 1.75 por cada 1 que cuesta).
- Motorizado: rinde 0.46x la mediana (destruye 0.44 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.35x la mediana (destruye 0.34 por cada 1 que cuesta).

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
| Sin terminar | 33: con ventaja clara 14 / 16, igualadas 3 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 16 / 0 / 11 / 0 |
| Dias (mediana, p10-p90, media) | 44 (33-55), 44.1 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 59 % (56 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 72 % (57 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 82 % (57 partidas) |
| Dia 10: edificios / valor del ejercito | 8.9 vs 9.2 / 37846 vs 37024 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.1 / 13.0 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 880 | 16.1 | 0.43 | 41 % | 382 | 0 |
| Soldado | 1500 | 458 | 8.4 | 1.34 | 0 % | 208 | 2613 |
| Tanque ligero | 7000 | 355 | 6.5 | 0.57 | 38 % | 290 | 0 |
| Artillería | 8000 | 335 | 6.1 | 0.95 | 24 % | 223 | 0 |
| Antiaéreo | 8000 | 324 | 5.9 | 1.75 | 47 % | 244 | 0 |
| Bombardero | 13000 | 306 | 5.6 | 1.26 | 50 % | 741 | 0 |
| Escudero | 2500 | 250 | 4.6 | 1.03 | 29 % | 123 | 613 |
| Mortero | 2500 | 249 | 4.5 | 0.86 | 21 % | 43 | 340 |
| Bazuca | 2500 | 246 | 4.5 | 1.38 | 28 % | 110 | 430 |
| Lanzamisiles | 11000 | 241 | 4.4 | 0.91 | 52 % | 232 | 0 |
| Helicóptero | 10000 | 238 | 4.3 | — | 26 % | 0 | 0 |
| Tanque anfibio | 11000 | 237 | 4.3 | 0.34 | 30 % | 182 | 0 |
| Tanque | 12000 | 235 | 4.3 | 0.47 | 42 % | 278 | 0 |
| Motorizado | 2500 | 225 | 4.1 | 0.44 | 32 % | 39 | 351 |
| Suministros | 6000 | 223 | 4.1 | — | 26 % | 0 | 0 |
| Caza ligero | 15000 | 219 | 4.0 | 1.11 | 41 % | 496 | 0 |
| Transporte | 8000 | 207 | 3.8 | — | 24 % | 0 | 0 |
| Barricada | 5000 | 175 | 3.2 | — | 45 % | 0 | 0 |
| Caza | 20000 | 78 | 1.4 | 1.17 | 46 % | 115 | 0 |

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
