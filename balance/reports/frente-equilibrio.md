# Informe de equilibrio: frente-equilibrio

40 partidas (ai vs ai), semillas 1-40, maximo 60 dias. 2026-12-02 21:34.

## Avisos

- Duracion mediana 32 dias (objetivo 15-25).
- 23 % de partidas sin terminar en 60 dias.
- Soldado: rinde 2.59x la mediana (destruye 1.34 por cada 1 que cuesta).
- Tanque: rinde 0.36x la mediana (destruye 0.19 por cada 1 que cuesta).
- Tanque: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Artillería: rinde 9.17x la mediana (destruye 4.75 por cada 1 que cuesta).
- Escudero: rinde 2.16x la mediana (destruye 1.12 por cada 1 que cuesta).
- Lanzamisiles: rinde 0.32x la mediana (destruye 0.16 por cada 1 que cuesta).
- Lanzamisiles: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Caza ligero: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Caza: casi nadie la compra (0.1 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Bombardero: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Antiaéreo: casi nadie la compra (0.4 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Mortero: rinde 1.95x la mediana (destruye 1.01 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.54x la mediana (destruye 0.28 por cada 1 que cuesta).
- Tanque anfibio: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Soldier`: 1500 → **2000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Artillery`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.SSoldier`: 2500 → **3000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Missile_truck`: 11000 → **9000** (rinde poco para lo que cuesta)
- `UNIT.cost.MSoldier`: 2500 → **3000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 17 / 14 (43 % / 35 %) |
| Sin terminar | 9: con ventaja clara 5 / 4, igualadas 0 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 5 / 0 / 26 / 0 |
| Dias (mediana, p10-p90, media) | 32 (25-50), 35.6 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 63 % (35 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 73 % (40 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 93 % (40 partidas) |
| Dia 10: edificios / valor del ejercito | 8.5 vs 8.1 / 30240 vs 31864 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 12.2 / 16.2 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Soldado | 1500 | 860 | 18.8 | 1.34 | 21 % | 560 | 777 |
| Jeep | 4000 | 801 | 17.5 | 0.50 | 44 % | 604 | 0 |
| Bazuca | 2500 | 686 | 15.0 | 0.78 | 34 % | 391 | 225 |
| Motorizado | 2500 | 647 | 14.1 | 0.52 | 41 % | 250 | 130 |
| Mortero | 2500 | 643 | 14.0 | 1.01 | 44 % | 279 | 135 |
| Escudero | 2500 | 616 | 13.4 | 1.12 | 43 % | 488 | 330 |
| Barricada | 5000 | 93 | 2.0 | — | 49 % | 0 | 0 |
| Suministros | 6000 | 64 | 1.4 | — | 47 % | 0 | 0 |
| Tanque ligero | 7000 | 53 | 1.2 | 0.50 | 58 % | 60 | 0 |
| Artillería | 8000 | 27 | 0.6 | 4.75 | 0 % | 131 | 0 |
| Antiaéreo | 8000 | 19 | 0.4 | 0.36 | 95 % | 3 | 0 |
| Transporte | 8000 | 15 | 0.3 | — | 53 % | 0 | 0 |
| Helicóptero | 10000 | 12 | 0.3 | — | 75 % | 0 | 0 |
| Lanzamisiles | 11000 | 11 | 0.2 | 0.16 | 100 % | 9 | 0 |
| Tanque anfibio | 11000 | 10 | 0.2 | 0.28 | 60 % | 12 | 0 |
| Tanque | 12000 | 8 | 0.2 | 0.19 | 63 % | 6 | 0 |
| Caza ligero | 15000 | 7 | 0.2 | — | 86 % | 31 | 0 |
| Bombardero | 13000 | 7 | 0.2 | — | 86 % | 16 | 0 |
| Caza | 20000 | 6 | 0.1 | — | 100 % | 2 | 0 |
