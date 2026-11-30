# Informe de equilibrio: combate-firme

200 partidas (ai vs ai), semillas 1-200, maximo 60 dias. 2026-11-29 19:04.

## Avisos

- Duracion mediana 43 dias (objetivo 15-25).
- 88 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.44x la mediana (destruye 0.55 por cada 1 que cuesta).
- Jeep: rinde 0.43x la mediana (destruye 0.54 por cada 1 que cuesta).
- Tanque ligero: rinde 0.58x la mediana (destruye 0.73 por cada 1 que cuesta).
- Antiaéreo: rinde 1.53x la mediana (destruye 1.92 por cada 1 que cuesta).
- Motorizado: rinde 0.47x la mediana (destruye 0.58 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.27x la mediana (destruye 0.34 por cada 1 que cuesta).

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
| Victorias bando 0 / bando 1 | 12 / 12 (6 % / 6 %) |
| Sin terminar | 176: con ventaja clara 76 / 83, igualadas 17 |
| Por Base / por quedarse sin nada / por puntos al limite de dias | 24 / 0 / 0 |
| Dias (mediana, p10-p90, media) | 43 (31-58), 42.8 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 58 % (181 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 65 % (183 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 77 % (183 partidas) |
| Dia 10: edificios / valor del ejercito | 8.8 vs 9.1 / 38757 vs 38706 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.4 / 12.9 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 2924 | 17.5 | 0.54 | 36 % | 1733 | 0 |
| Soldado | 1500 | 1377 | 8.2 | 1.74 | 0 % | 873 | 8975 |
| Mortero | 2500 | 1342 | 8.0 | 0.89 | 33 % | 300 | 1677 |
| Bazuca | 2500 | 1292 | 7.7 | 1.26 | 33 % | 730 | 2039 |
| Escudero | 2500 | 1285 | 7.7 | 1.29 | 40 % | 801 | 2602 |
| Transporte | 8000 | 949 | 5.7 | — | 23 % | 0 | 0 |
| Suministros | 6000 | 904 | 5.4 | — | 27 % | 0 | 0 |
| Artillería | 8000 | 802 | 4.8 | 1.24 | 9 % | 742 | 0 |
| Tanque ligero | 7000 | 786 | 4.7 | 0.73 | 30 % | 760 | 0 |
| Helicóptero | 10000 | 783 | 4.7 | — | 28 % | 0 | 0 |
| Antiaéreo | 8000 | 728 | 4.4 | 1.92 | 39 % | 595 | 0 |
| Bombardero | 13000 | 575 | 3.4 | 1.60 | 33 % | 1873 | 0 |
| Barricada | 5000 | 573 | 3.4 | — | 53 % | 0 | 0 |
| Caza ligero | 15000 | 523 | 3.1 | 1.48 | 39 % | 1637 | 0 |
| Motorizado | 2500 | 498 | 3.0 | 0.58 | 32 % | 146 | 827 |
| Lanzamisiles | 11000 | 414 | 2.5 | 1.28 | 42 % | 619 | 0 |
| Tanque anfibio | 11000 | 398 | 2.4 | 0.34 | 16 % | 306 | 0 |
| Tanque | 12000 | 388 | 2.3 | 0.55 | 32 % | 544 | 0 |
| Caza | 20000 | 192 | 1.1 | 1.25 | 46 % | 332 | 0 |

## Duelos (terreno Grass)

Entre unidades iguales, daño hecho / daño devuelto al atacar primero: 2.2. En un duelo a muerte gana quien empieza el 98 % de las veces.

Los cruces mas rentables para el atacante (valor quitado por cada 1000 de coste, en un ataque):

| Atacante | Defensor | Daño | Contraataque | Destruye | Valor/1000 |
|---|---|---:|---:|---:|---:|
| BSoldier | Missile_truck | 64.4 | 0.0 | 0 % | 2834 |
| MSoldier | Missile_truck | 64.1 | 0.0 | 0 % | 2822 |
| MSoldier | WTank | 54.6 | 0.0 | 0 % | 2402 |
| BSoldier | WTank | 54.4 | 20.2 | 0 % | 2392 |
| BSoldier | Tank | 44.3 | 27.5 | 0 % | 2125 |
| Antiair | Fighter | 84.6 | 0.0 | 0 % | 2116 |
| BSoldier | Transport | 64.9 | 0.0 | 0 % | 2076 |
| MSoldier | Transport | 64.5 | 0.0 | 0 % | 2063 |
