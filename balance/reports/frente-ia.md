# Informe de equilibrio: frente-ia

40 partidas (ai vs ai), semillas 1-40, maximo 60 dias. 2026-12-02 20:06.

## Avisos

- Duracion mediana 32 dias (objetivo 15-25).
- 15 % de partidas sin terminar en 60 dias.
- Soldado: rinde 1.92x la mediana (destruye 1.21 por cada 1 que cuesta).
- Tanque: rinde 1.80x la mediana (destruye 1.13 por cada 1 que cuesta).
- Tanque: casi nadie la compra (0.3 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Artillería: rinde 15.72x la mediana (destruye 9.85 por cada 1 que cuesta).
- Artillería: casi nadie la compra (0.3 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Tanque ligero: casi nadie la compra (0.4 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Lanzamisiles: casi nadie la compra (0.1 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Caza ligero: casi nadie la compra (0.0 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Caza: casi nadie la compra (0.0 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Bombardero: casi nadie la compra (0.1 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Antiaéreo: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Motorizado: rinde 0.65x la mediana (destruye 0.41 por cada 1 que cuesta).
- Tanque anfibio: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Soldier`: 1500 → **2000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Tank`: 12000 → **15000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Artillery`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 20 / 14 (50 % / 35 %) |
| Sin terminar | 6: con ventaja clara 3 / 3, igualadas 0 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 9 / 0 / 25 / 0 |
| Dias (mediana, p10-p90, media) | 32 (20-49), 32.8 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 64 % (36 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 78 % (40 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 94 % (36 partidas) |
| Dia 10: edificios / valor del ejercito | 8.3 vs 8.1 / 25592 vs 26169 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 10.3 / 11.9 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Soldado | 1500 | 1230 | 38.8 | 1.21 | 28 % | 781 | 997 |
| Motorizado | 2500 | 433 | 13.7 | 0.41 | 52 % | 159 | 133 |
| Bazuca | 2500 | 416 | 13.1 | 0.58 | 37 % | 211 | 177 |
| Escudero | 2500 | 407 | 12.8 | 0.88 | 50 % | 325 | 235 |
| Mortero | 2500 | 400 | 12.6 | 0.63 | 48 % | 124 | 76 |
| Jeep | 4000 | 163 | 5.1 | 0.46 | 61 % | 143 | 0 |
| Barricada | 5000 | 27 | 0.9 | — | 59 % | 0 | 0 |
| Suministros | 6000 | 20 | 0.6 | — | 25 % | 0 | 0 |
| Transporte | 8000 | 19 | 0.6 | — | 16 % | 0 | 0 |
| Tanque ligero | 7000 | 12 | 0.4 | 0.55 | 50 % | 15 | 0 |
| Artillería | 8000 | 10 | 0.3 | 9.85 | 0 % | 114 | 0 |
| Tanque | 12000 | 8 | 0.3 | 1.13 | 38 % | 31 | 0 |
| Tanque anfibio | 11000 | 7 | 0.2 | — | 29 % | 4 | 0 |
| Antiaéreo | 8000 | 5 | 0.2 | — | 0 % | 0 | 0 |
| Helicóptero | 10000 | 5 | 0.2 | — | 100 % | 0 | 0 |
| Lanzamisiles | 11000 | 4 | 0.1 | — | 75 % | 10 | 0 |
| Bombardero | 13000 | 3 | 0.1 | — | 100 % | 18 | 0 |
| Caza ligero | 15000 | 0 | 0.0 | — | — | 0 | 0 |
| Caza | 20000 | 0 | 0.0 | — | — | 0 | 0 |
