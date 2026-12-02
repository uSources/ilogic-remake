# Informe de equilibrio: frente-suministro

40 partidas (ai vs ai), semillas 1-40, maximo 60 dias. 2026-12-02 19:09.

## Avisos

- Duracion mediana 34 dias (objetivo 15-25).
- Soldado: rinde 1.80x la mediana (destruye 1.19 por cada 1 que cuesta).
- Tanque: casi nadie la compra (0.3 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Artillería: rinde 15.77x la mediana (destruye 10.48 por cada 1 que cuesta).
- Artillería: casi nadie la compra (0.3 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Tanque ligero: rinde 0.52x la mediana (destruye 0.35 por cada 1 que cuesta).
- Tanque ligero: casi nadie la compra (0.4 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Lanzamisiles: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Caza ligero: casi nadie la compra (0.0 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Caza: casi nadie la compra (0.0 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Bombardero: casi nadie la compra (0.0 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Antiaéreo: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Tanque anfibio: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Soldier`: 1500 → **2000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Artillery`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 18 / 18 (45 % / 45 %) |
| Sin terminar | 4: con ventaja clara 4 / 0, igualadas 0 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 7 / 0 / 29 / 0 |
| Dias (mediana, p10-p90, media) | 34 (23-45), 34.2 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 76 % (37 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 80 % (40 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 100 % (38 partidas) |
| Dia 10: edificios / valor del ejercito | 8.5 vs 8.2 / 23997 vs 25717 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 10.1 / 12.0 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Soldado | 1500 | 1201 | 37.8 | 1.19 | 27 % | 829 | 1036 |
| Bazuca | 2500 | 439 | 13.8 | 0.56 | 46 % | 209 | 201 |
| Mortero | 2500 | 438 | 13.8 | 0.66 | 46 % | 151 | 120 |
| Motorizado | 2500 | 431 | 13.6 | 0.45 | 50 % | 188 | 124 |
| Escudero | 2500 | 404 | 12.7 | 0.89 | 50 % | 293 | 231 |
| Jeep | 4000 | 147 | 4.6 | 0.47 | 54 % | 113 | 0 |
| Barricada | 5000 | 28 | 0.9 | — | 50 % | 0 | 0 |
| Transporte | 8000 | 19 | 0.6 | — | 21 % | 0 | 0 |
| Suministros | 6000 | 19 | 0.6 | — | 37 % | 0 | 0 |
| Tanque ligero | 7000 | 12 | 0.4 | 0.35 | 25 % | 8 | 0 |
| Artillería | 8000 | 10 | 0.3 | 10.48 | 0 % | 102 | 0 |
| Tanque | 12000 | 8 | 0.3 | 0.97 | 63 % | 31 | 0 |
| Tanque anfibio | 11000 | 7 | 0.2 | — | 0 % | 7 | 0 |
| Antiaéreo | 8000 | 6 | 0.2 | — | 17 % | 0 | 0 |
| Lanzamisiles | 11000 | 5 | 0.2 | — | 80 % | 11 | 0 |
| Helicóptero | 10000 | 4 | 0.1 | — | 100 % | 0 | 0 |
| Bombardero | 13000 | 1 | 0.0 | — | 100 % | 9 | 0 |
| Caza ligero | 15000 | 0 | 0.0 | — | — | 0 | 0 |
| Caza | 20000 | 0 | 0.0 | — | — | 0 | 0 |
