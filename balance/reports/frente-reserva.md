# Informe de equilibrio: frente-reserva

40 partidas (ai vs ai), semillas 1-40, maximo 60 dias. 2026-12-02 15:46.

## Avisos

- Duracion mediana 33 dias (objetivo 15-25).
- 13 % de partidas sin terminar en 60 dias.
- Soldado: rinde 1.78x la mediana (destruye 1.18 por cada 1 que cuesta).
- Tanque: casi nadie la compra (0.2 % de las compras). Ojo: la IA elige compras con sus propias reglas.
- Artillería: rinde 15.88x la mediana (destruye 10.57 por cada 1 que cuesta).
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
| Victorias bando 0 / bando 1 | 17 / 18 (43 % / 45 %) |
| Sin terminar | 5: con ventaja clara 5 / 0, igualadas 0 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 7 / 0 / 28 / 0 |
| Dias (mediana, p10-p90, media) | 33 (22-44), 33.8 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 76 % (37 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 80 % (40 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 100 % (38 partidas) |
| Dia 10: edificios / valor del ejercito | 8.5 vs 8.2 / 23992 vs 25709 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 10.1 / 12.0 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Soldado | 1500 | 1198 | 37.4 | 1.18 | 27 % | 826 | 1045 |
| Bazuca | 2500 | 452 | 14.1 | 0.56 | 41 % | 217 | 194 |
| Motorizado | 2500 | 443 | 13.8 | 0.47 | 51 % | 209 | 130 |
| Mortero | 2500 | 440 | 13.7 | 0.67 | 45 % | 148 | 109 |
| Escudero | 2500 | 400 | 12.5 | 0.91 | 50 % | 305 | 284 |
| Jeep | 4000 | 150 | 4.7 | 0.45 | 52 % | 108 | 0 |
| Barricada | 5000 | 29 | 0.9 | — | 48 % | 0 | 0 |
| Transporte | 8000 | 20 | 0.6 | — | 20 % | 0 | 0 |
| Suministros | 6000 | 17 | 0.5 | — | 41 % | 0 | 0 |
| Tanque ligero | 7000 | 12 | 0.4 | 0.35 | 25 % | 8 | 0 |
| Artillería | 8000 | 10 | 0.3 | 10.57 | 0 % | 104 | 0 |
| Tanque | 12000 | 8 | 0.2 | 0.96 | 63 % | 30 | 0 |
| Tanque anfibio | 11000 | 7 | 0.2 | — | 0 % | 7 | 0 |
| Antiaéreo | 8000 | 6 | 0.2 | — | 17 % | 0 | 0 |
| Lanzamisiles | 11000 | 5 | 0.2 | — | 80 % | 16 | 0 |
| Helicóptero | 10000 | 4 | 0.1 | — | 100 % | 0 | 0 |
| Bombardero | 13000 | 1 | 0.0 | — | 100 % | 13 | 0 |
| Caza ligero | 15000 | 0 | 0.0 | — | — | 0 | 0 |
| Caza | 20000 | 0 | 0.0 | — | — | 0 | 0 |
