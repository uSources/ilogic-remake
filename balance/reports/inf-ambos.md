# Informe de equilibrio: inf-ambos

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 12:00.

## Avisos

- Un bando gana mas (contando ventaja al final): bando 0 60 %, bando 1 40 %.
- Duracion mediana 50 dias (objetivo 15-25).
- 60 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.43x la mediana (destruye 0.45 por cada 1 que cuesta).
- Jeep: rinde 0.43x la mediana (destruye 0.45 por cada 1 que cuesta).
- Tanque ligero: rinde 0.60x la mediana (destruye 0.62 por cada 1 que cuesta).
- Antiaéreo: rinde 1.60x la mediana (destruye 1.66 por cada 1 que cuesta).
- Motorizado: rinde 0.43x la mediana (destruye 0.44 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.32x la mediana (destruye 0.33 por cada 1 que cuesta).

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
| Victorias bando 0 / bando 1 | 15 / 9 (25 % / 15 %) |
| Sin terminar | 36: con ventaja clara 18 / 13, igualadas 5 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 12 / 0 / 12 / 0 |
| Dias (mediana, p10-p90, media) | 50 (36-56), 47.9 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 56 % (55 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 64 % (55 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 80 % (55 partidas) |
| Dia 10: edificios / valor del ejercito | 8.8 vs 9.2 / 38420 vs 37469 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.2 / 13.4 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 1001 | 17.1 | 0.45 | 41 % | 470 | 0 |
| Soldado | 1500 | 653 | 11.1 | 1.19 | 1 % | 248 | 2649 |
| Tanque ligero | 7000 | 392 | 6.7 | 0.62 | 34 % | 319 | 0 |
| Artillería | 8000 | 351 | 6.0 | 0.98 | 24 % | 228 | 0 |
| Antiaéreo | 8000 | 339 | 5.8 | 1.66 | 41 % | 238 | 0 |
| Bombardero | 13000 | 295 | 5.0 | 1.50 | 41 % | 864 | 0 |
| Lanzamisiles | 11000 | 276 | 4.7 | 0.81 | 50 % | 238 | 0 |
| Tanque anfibio | 11000 | 268 | 4.6 | 0.33 | 20 % | 193 | 0 |
| Helicóptero | 10000 | 251 | 4.3 | — | 23 % | 0 | 0 |
| Bazuca | 2500 | 250 | 4.3 | 1.10 | 25 % | 105 | 482 |
| Mortero | 2500 | 227 | 3.9 | 1.18 | 28 % | 70 | 339 |
| Caza ligero | 15000 | 226 | 3.9 | 1.23 | 46 % | 584 | 0 |
| Motorizado | 2500 | 223 | 3.8 | 0.44 | 34 % | 50 | 382 |
| Suministros | 6000 | 219 | 3.7 | — | 26 % | 0 | 0 |
| Escudero | 2500 | 217 | 3.7 | 1.09 | 30 % | 98 | 532 |
| Transporte | 8000 | 207 | 3.5 | — | 22 % | 0 | 0 |
| Tanque | 12000 | 201 | 3.4 | 0.45 | 43 % | 193 | 0 |
| Barricada | 5000 | 182 | 3.1 | — | 43 % | 0 | 0 |
| Caza | 20000 | 92 | 1.6 | 1.04 | 58 % | 138 | 0 |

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
