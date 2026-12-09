# Informe de equilibrio: inf-zoc

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 11:59.

## Avisos

- Duracion mediana 46 dias (objetivo 15-25).
- 48 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.48x la mediana (destruye 0.46 por cada 1 que cuesta).
- Jeep: rinde 0.49x la mediana (destruye 0.47 por cada 1 que cuesta).
- Tanque ligero: rinde 0.60x la mediana (destruye 0.58 por cada 1 que cuesta).
- Antiaéreo: rinde 1.95x la mediana (destruye 1.86 por cada 1 que cuesta).
- Motorizado: rinde 0.58x la mediana (destruye 0.56 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.33x la mediana (destruye 0.31 por cada 1 que cuesta).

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
| Victorias bando 0 / bando 1 | 18 / 13 (30 % / 22 %) |
| Sin terminar | 29: con ventaja clara 13 / 14, igualadas 2 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 20 / 0 / 11 / 0 |
| Dias (mediana, p10-p90, media) | 46 (34-56), 46 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 61 % (57 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 78 % (58 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 84 % (58 partidas) |
| Dia 10: edificios / valor del ejercito | 8.9 vs 9.2 / 37846 vs 37024 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.1 / 13.0 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 891 | 16.2 | 0.47 | 42 % | 429 | 0 |
| Soldado | 1500 | 474 | 8.6 | 1.31 | 0 % | 199 | 2592 |
| Tanque ligero | 7000 | 354 | 6.4 | 0.58 | 43 % | 296 | 0 |
| Artillería | 8000 | 335 | 6.1 | 0.95 | 28 % | 228 | 0 |
| Antiaéreo | 8000 | 323 | 5.9 | 1.86 | 47 % | 245 | 0 |
| Bombardero | 13000 | 296 | 5.4 | 1.25 | 46 % | 718 | 0 |
| Escudero | 2500 | 266 | 4.8 | 1.00 | 34 % | 119 | 652 |
| Mortero | 2500 | 250 | 4.5 | 0.89 | 22 % | 46 | 339 |
| Lanzamisiles | 11000 | 248 | 4.5 | 0.83 | 53 % | 227 | 0 |
| Bazuca | 2500 | 242 | 4.4 | 1.43 | 28 % | 116 | 447 |
| Helicóptero | 10000 | 237 | 4.3 | — | 24 % | 0 | 0 |
| Suministros | 6000 | 231 | 4.2 | — | 26 % | 0 | 0 |
| Tanque anfibio | 11000 | 230 | 4.2 | 0.31 | 30 % | 158 | 0 |
| Motorizado | 2500 | 228 | 4.1 | 0.56 | 36 % | 48 | 348 |
| Tanque | 12000 | 221 | 4.0 | 0.46 | 42 % | 228 | 0 |
| Caza ligero | 15000 | 214 | 3.9 | 1.17 | 43 % | 505 | 0 |
| Transporte | 8000 | 207 | 3.8 | — | 24 % | 0 | 0 |
| Barricada | 5000 | 177 | 3.2 | — | 42 % | 0 | 0 |
| Caza | 20000 | 71 | 1.3 | 1.05 | 49 % | 105 | 0 |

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
