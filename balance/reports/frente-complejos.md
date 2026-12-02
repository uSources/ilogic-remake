# Informe de equilibrio: frente-complejos

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-02 09:42.

**Cambios de esta variante:**

- `SETTINGS.buildingLayout`: "scattered" → "complexes"

## Avisos

- Un bando gana mas (contando ventaja al final): bando 0 65 %, bando 1 35 %.
- Duracion mediana 45 dias (objetivo 15-25).
- 60 % de partidas sin terminar en 60 dias.
- Soldado: rinde 1.50x la mediana (destruye 1.53 por cada 1 que cuesta).
- Tanque: rinde 0.59x la mediana (destruye 0.60 por cada 1 que cuesta).
- Jeep: rinde 0.48x la mediana (destruye 0.49 por cada 1 que cuesta).
- Tanque ligero: rinde 0.59x la mediana (destruye 0.60 por cada 1 que cuesta).
- Motorizado: rinde 0.54x la mediana (destruye 0.55 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.26x la mediana (destruye 0.26 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Soldier`: 1500 → **2000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 18 / 6 (30 % / 10 %) |
| Sin terminar | 36: con ventaja clara 17 / 13, igualadas 6 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 16 / 0 / 8 / 0 |
| Dias (mediana, p10-p90, media) | 45 (34-57), 45.3 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 57 % (51 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 52 % (54 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 81 % (54 partidas) |
| Dia 10: edificios / valor del ejercito | 9.1 vs 8.9 / 39043 vs 38614 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.4 / 13.3 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 833 | 13.8 | 0.49 | 43 % | 384 | 0 |
| Soldado | 1500 | 486 | 8.1 | 1.53 | 0 % | 235 | 2701 |
| Antiaéreo | 8000 | 405 | 6.7 | 1.41 | 42 % | 244 | 0 |
| Tanque ligero | 7000 | 394 | 6.5 | 0.60 | 36 % | 306 | 0 |
| Artillería | 8000 | 375 | 6.2 | 1.03 | 26 % | 249 | 0 |
| Tanque anfibio | 11000 | 315 | 5.2 | 0.26 | 25 % | 174 | 0 |
| Tanque | 12000 | 307 | 5.1 | 0.60 | 43 % | 400 | 0 |
| Bombardero | 13000 | 304 | 5.0 | 1.10 | 35 % | 677 | 0 |
| Lanzamisiles | 11000 | 297 | 4.9 | 0.99 | 54 % | 295 | 0 |
| Bazuca | 2500 | 277 | 4.6 | 1.30 | 24 % | 136 | 492 |
| Caza ligero | 15000 | 270 | 4.5 | 1.17 | 41 % | 599 | 0 |
| Helicóptero | 10000 | 267 | 4.4 | — | 18 % | 0 | 0 |
| Escudero | 2500 | 256 | 4.2 | 1.00 | 29 % | 111 | 513 |
| Mortero | 2500 | 251 | 4.2 | 1.02 | 27 % | 52 | 338 |
| Motorizado | 2500 | 250 | 4.1 | 0.55 | 36 % | 72 | 363 |
| Transporte | 8000 | 231 | 3.8 | — | 24 % | 0 | 0 |
| Suministros | 6000 | 218 | 3.6 | — | 30 % | 0 | 0 |
| Barricada | 5000 | 186 | 3.1 | — | 44 % | 0 | 0 |
| Caza | 20000 | 107 | 1.8 | 1.34 | 45 % | 193 | 0 |
