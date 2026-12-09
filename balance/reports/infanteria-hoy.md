# Informe de equilibrio: infanteria-hoy

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 08:34.

## Avisos

- Duracion mediana 46 dias (objetivo 15-25).
- 47 % de partidas sin terminar en 60 dias.
- Tanque: rinde 0.47x la mediana (destruye 0.44 por cada 1 que cuesta).
- Jeep: rinde 0.51x la mediana (destruye 0.48 por cada 1 que cuesta).
- Tanque ligero: rinde 0.61x la mediana (destruye 0.56 por cada 1 que cuesta).
- Bazuca: rinde 1.54x la mediana (destruye 1.43 por cada 1 que cuesta).
- Antiaéreo: rinde 1.94x la mediana (destruye 1.80 por cada 1 que cuesta).
- Motorizado: rinde 0.57x la mediana (destruye 0.53 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.37x la mediana (destruye 0.35 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Tank`: 12000 → **9500** (rinde poco para lo que cuesta)
- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.BSoldier`: 2500 → **3000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.Antiair`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 19 / 13 (32 % / 22 %) |
| Sin terminar | 28: con ventaja clara 10 / 16, igualadas 2 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 22 / 0 / 10 / 0 |
| Dias (mediana, p10-p90, media) | 46 (34-56), 46.4 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 60 % (57 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 74 % (58 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 81 % (58 partidas) |
| Dia 10: edificios / valor del ejercito | 8.9 vs 9.2 / 37846 vs 37024 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.1 / 13.0 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 891 | 16.2 | 0.48 | 42 % | 432 | 0 |
| Soldado | 1500 | 470 | 8.6 | 1.31 | 0 % | 200 | 2597 |
| Tanque ligero | 7000 | 358 | 6.5 | 0.56 | 42 % | 294 | 0 |
| Antiaéreo | 8000 | 329 | 6.0 | 1.80 | 47 % | 239 | 0 |
| Artillería | 8000 | 325 | 5.9 | 0.93 | 27 % | 215 | 0 |
| Bombardero | 13000 | 298 | 5.4 | 1.24 | 46 % | 712 | 0 |
| Escudero | 2500 | 263 | 4.8 | 0.98 | 35 % | 115 | 679 |
| Lanzamisiles | 11000 | 249 | 4.5 | 0.84 | 53 % | 235 | 0 |
| Mortero | 2500 | 244 | 4.4 | 0.93 | 20 % | 45 | 334 |
| Bazuca | 2500 | 238 | 4.3 | 1.43 | 27 % | 113 | 444 |
| Helicóptero | 10000 | 235 | 4.3 | — | 24 % | 0 | 0 |
| Suministros | 6000 | 234 | 4.3 | — | 26 % | 0 | 0 |
| Tanque | 12000 | 226 | 4.1 | 0.44 | 41 % | 229 | 0 |
| Motorizado | 2500 | 226 | 4.1 | 0.53 | 37 % | 45 | 362 |
| Tanque anfibio | 11000 | 224 | 4.1 | 0.35 | 29 % | 163 | 0 |
| Caza ligero | 15000 | 221 | 4.0 | 1.20 | 44 % | 526 | 0 |
| Transporte | 8000 | 209 | 3.8 | — | 23 % | 0 | 0 |
| Barricada | 5000 | 177 | 3.2 | — | 42 % | 0 | 0 |
| Caza | 20000 | 70 | 1.3 | 1.05 | 50 % | 103 | 0 |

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
