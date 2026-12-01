# Informe de equilibrio: frente-que-avanza

200 partidas (ai vs ai), semillas 1-200, maximo 60 dias. 2026-12-01 21:23.

## Avisos

- Duracion mediana 46 dias (objetivo 15-25).
- 56 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.44x la mediana (destruye 0.42 por cada 1 que cuesta).
- Jeep: rinde 0.45x la mediana (destruye 0.42 por cada 1 que cuesta).
- Tanque ligero: rinde 0.58x la mediana (destruye 0.55 por cada 1 que cuesta).
- Antiaéreo: rinde 1.91x la mediana (destruye 1.81 por cada 1 que cuesta).
- Motorizado: rinde 0.46x la mediana (destruye 0.44 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.32x la mediana (destruye 0.31 por cada 1 que cuesta).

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
| Victorias bando 0 / bando 1 | 41 / 46 (21 % / 23 %) |
| Sin terminar | 113: con ventaja clara 50 / 55, igualadas 8 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 49 / 0 / 38 / 0 |
| Dias (mediana, p10-p90, media) | 46 (34-57), 45.9 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 62 % (190 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 66 % (192 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 78 % (192 partidas) |
| Dia 10: edificios / valor del ejercito | 8.8 vs 9.1 / 38757 vs 38706 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.4 / 13.6 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 3245 | 17.5 | 0.42 | 43 % | 1449 | 0 |
| Soldado | 1500 | 1616 | 8.7 | 1.35 | 0 % | 691 | 9234 |
| Tanque ligero | 7000 | 1185 | 6.4 | 0.55 | 44 % | 861 | 0 |
| Antiaéreo | 8000 | 1065 | 5.7 | 1.81 | 47 % | 822 | 0 |
| Artillería | 8000 | 1048 | 5.6 | 0.89 | 23 % | 647 | 0 |
| Bombardero | 13000 | 964 | 5.2 | 1.36 | 43 % | 2651 | 0 |
| Mortero | 2500 | 903 | 4.9 | 0.97 | 24 % | 199 | 1376 |
| Escudero | 2500 | 887 | 4.8 | 1.05 | 34 % | 445 | 1922 |
| Bazuca | 2500 | 882 | 4.7 | 1.15 | 26 % | 393 | 1570 |
| Motorizado | 2500 | 813 | 4.4 | 0.44 | 40 % | 158 | 949 |
| Lanzamisiles | 11000 | 788 | 4.2 | 0.82 | 52 % | 710 | 0 |
| Helicóptero | 10000 | 783 | 4.2 | — | 24 % | 0 | 0 |
| Tanque anfibio | 11000 | 758 | 4.1 | 0.31 | 28 % | 491 | 0 |
| Suministros | 6000 | 723 | 3.9 | — | 28 % | 0 | 0 |
| Caza ligero | 15000 | 718 | 3.9 | 1.19 | 45 % | 1736 | 0 |
| Tanque | 12000 | 709 | 3.8 | 0.42 | 42 % | 702 | 0 |
| Transporte | 8000 | 651 | 3.5 | — | 26 % | 0 | 0 |
| Barricada | 5000 | 561 | 3.0 | — | 47 % | 0 | 0 |
| Caza | 20000 | 280 | 1.5 | 0.95 | 50 % | 378 | 0 |
