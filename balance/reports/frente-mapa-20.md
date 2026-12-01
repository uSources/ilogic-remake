# Informe de equilibrio: frente-mapa-20

100 partidas (ai vs ai), semillas 1-100, maximo 60 dias. 2026-12-01 21:24.

## Avisos

- Duracion mediana 37 dias (objetivo 15-25).
- 24 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.63x la mediana (destruye 0.64 por cada 1 que cuesta).
- Artillería: rinde 1.81x la mediana (destruye 1.84 por cada 1 que cuesta).
- Jeep: rinde 0.48x la mediana (destruye 0.49 por cada 1 que cuesta).
- Tanque ligero: rinde 0.63x la mediana (destruye 0.64 por cada 1 que cuesta).
- Caza ligero: rinde 1.64x la mediana (destruye 1.67 por cada 1 que cuesta).
- Caza: casi nadie la compra (0.3 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Bombardero: rinde 1.81x la mediana (destruye 1.84 por cada 1 que cuesta).
- Motorizado: rinde 0.48x la mediana (destruye 0.49 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.34x la mediana (destruye 0.34 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Artillery`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.LFighter`: 15000 → **19000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Bomber`: 13000 → **16500** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 42 / 34 (42 % / 34 %) |
| Sin terminar | 24: con ventaja clara 11 / 9, igualadas 4 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 53 / 0 / 23 / 0 |
| Dias (mediana, p10-p90, media) | 37 (23-53), 37.3 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 71 % (96 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 77 % (96 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 86 % (91 partidas) |
| Dia 10: edificios / valor del ejercito | 8.0 vs 8.1 / 31551 vs 31946 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 8.2 / 9.9 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 1539 | 22.4 | 0.49 | 43 % | 910 | 0 |
| Soldado | 1500 | 961 | 14.0 | 1.34 | 0 % | 492 | 2363 |
| Bazuca | 2500 | 560 | 8.1 | 1.21 | 31 % | 346 | 402 |
| Escudero | 2500 | 543 | 7.9 | 1.15 | 45 % | 381 | 625 |
| Mortero | 2500 | 511 | 7.4 | 1.02 | 32 % | 165 | 210 |
| Motorizado | 2500 | 501 | 7.3 | 0.49 | 42 % | 157 | 204 |
| Suministros | 6000 | 271 | 3.9 | — | 22 % | 0 | 0 |
| Barricada | 5000 | 265 | 3.9 | — | 40 % | 0 | 0 |
| Antiaéreo | 8000 | 240 | 3.5 | 1.20 | 35 % | 133 | 0 |
| Helicóptero | 10000 | 232 | 3.4 | — | 44 % | 0 | 0 |
| Tanque ligero | 7000 | 230 | 3.3 | 0.64 | 42 % | 201 | 0 |
| Artillería | 8000 | 227 | 3.3 | 1.84 | 0 % | 313 | 0 |
| Transporte | 8000 | 182 | 2.6 | — | 24 % | 0 | 0 |
| Bombardero | 13000 | 169 | 2.5 | 1.84 | 62 % | 720 | 0 |
| Lanzamisiles | 11000 | 120 | 1.7 | 1.01 | 43 % | 168 | 0 |
| Tanque | 12000 | 116 | 1.7 | 0.64 | 28 % | 186 | 0 |
| Tanque anfibio | 11000 | 105 | 1.5 | 0.34 | 26 % | 96 | 0 |
| Caza ligero | 15000 | 88 | 1.3 | 1.67 | 67 % | 386 | 0 |
| Caza | 20000 | 21 | 0.3 | 0.89 | 48 % | 28 | 0 |
