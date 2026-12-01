# Informe de equilibrio: frente-mapa-20-antes

100 partidas (ai vs ai), semillas 1-100, maximo 60 dias. 2026-12-01 21:20.

**Cambios de esta variante:**

- `SETTINGS.commandPoints`: 10 → 20
- `SETTINGS.commandPerBuilding`: 3 → 0
- `SETTINGS.routDefeat`: true → false

## Avisos

- Duracion mediana 35 dias (objetivo 15-25).
- 71 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.62x la mediana (destruye 0.86 por cada 1 que cuesta).
- Artillería: rinde 1.70x la mediana (destruye 2.34 por cada 1 que cuesta).
- Jeep: rinde 0.45x la mediana (destruye 0.62 por cada 1 que cuesta).
- Tanque ligero: rinde 0.54x la mediana (destruye 0.74 por cada 1 que cuesta).
- Caza ligero: rinde 1.51x la mediana (destruye 2.07 por cada 1 que cuesta).
- Caza: casi nadie la compra (0.3 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Bombardero: rinde 1.68x la mediana (destruye 2.31 por cada 1 que cuesta).
- Motorizado: rinde 0.56x la mediana (destruye 0.77 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.34x la mediana (destruye 0.47 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Artillery`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.LFighter`: 15000 → **18500** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Bomber`: 13000 → **16500** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 18 / 11 (18 % / 11 %) |
| Sin terminar | 71: con ventaja clara 32 / 32, igualadas 7 |
| Por Base / por quedarse sin nada / por puntos al limite de dias | 28 / 1 / 0 |
| Dias (mediana, p10-p90, media) | 35 (15-57), 35 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 67 % (93 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 75 % (93 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 83 % (89 partidas) |
| Dia 10: edificios / valor del ejercito | 8.0 vs 8.1 / 31438 vs 31627 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 8.1 / 8.7 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 1284 | 17.7 | 0.62 | 27 % | 964 | 0 |
| Soldado | 1500 | 877 | 12.1 | 1.79 | 0 % | 594 | 2231 |
| Bazuca | 2500 | 720 | 9.9 | 1.42 | 24 % | 514 | 634 |
| Mortero | 2500 | 707 | 9.8 | 1.10 | 28 % | 255 | 267 |
| Escudero | 2500 | 692 | 9.6 | 1.61 | 42 % | 642 | 825 |
| Suministros | 6000 | 417 | 5.8 | — | 17 % | 0 | 0 |
| Transporte | 8000 | 401 | 5.5 | — | 16 % | 0 | 0 |
| Helicóptero | 10000 | 317 | 4.4 | — | 37 % | 0 | 0 |
| Barricada | 5000 | 313 | 4.3 | — | 41 % | 0 | 0 |
| Motorizado | 2500 | 272 | 3.8 | 0.77 | 22 % | 135 | 162 |
| Tanque ligero | 7000 | 249 | 3.4 | 0.74 | 22 % | 304 | 0 |
| Antiaéreo | 8000 | 233 | 3.2 | 1.39 | 21 % | 150 | 0 |
| Artillería | 8000 | 225 | 3.1 | 2.34 | 0 % | 414 | 0 |
| Bombardero | 13000 | 141 | 1.9 | 2.31 | 48 % | 740 | 0 |
| Caza ligero | 15000 | 107 | 1.5 | 2.07 | 56 % | 519 | 0 |
| Tanque anfibio | 11000 | 99 | 1.4 | 0.47 | 18 % | 97 | 0 |
| Lanzamisiles | 11000 | 91 | 1.3 | 1.37 | 27 % | 151 | 0 |
| Tanque | 12000 | 76 | 1.0 | 0.86 | 26 % | 155 | 0 |
| Caza | 20000 | 25 | 0.3 | 1.31 | 52 % | 54 | 0 |
