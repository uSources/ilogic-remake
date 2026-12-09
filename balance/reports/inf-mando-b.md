# Informe de equilibrio: inf-mando-b

60 partidas (ai vs ai), semillas 1-60, maximo 60 dias. 2026-12-09 11:38.

**Cambios de esta variante:**

- `UNIT.command.Soldier`: 1 → 2
- `UNIT.command.SSoldier`: 1 → 2
- `UNIT.command.BSoldier`: 1 → 2
- `UNIT.command.MSoldier`: 1 → 2
- `SETTINGS.commandPerBuilding`: 3 → 2

## Avisos

- Un bando gana mas (contando ventaja al final): bando 0 60 %, bando 1 40 %.
- Duracion mediana 45 dias (objetivo 15-25).
- 73 % de partidas sin terminar en 60 dias.
- Soldado: rinde 1.61x la mediana (destruye 1.69 por cada 1 que cuesta).
- Tanque: rinde 0.44x la mediana (destruye 0.46 por cada 1 que cuesta).
- Jeep: rinde 0.45x la mediana (destruye 0.47 por cada 1 que cuesta).
- Tanque ligero: rinde 0.57x la mediana (destruye 0.59 por cada 1 que cuesta).
- Bazuca: rinde 1.68x la mediana (destruye 1.76 por cada 1 que cuesta).
- Antiaéreo: rinde 1.93x la mediana (destruye 2.02 por cada 1 que cuesta).
- Motorizado: rinde 0.49x la mediana (destruye 0.51 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.33x la mediana (destruye 0.34 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Soldier`: 1500 → **2000** (rinde demasiado para lo que cuesta)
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
| Victorias bando 0 / bando 1 | 11 / 5 (18 % / 8 %) |
| Sin terminar | 44: con ventaja clara 22 / 17, igualadas 5 |
| Por Base / por quedarse sin nada / sin ejercito / por puntos al limite de dias | 12 / 0 / 4 / 0 |
| Dias (mediana, p10-p90, media) | 45 (32-54), 44.6 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 59 % (54 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 73 % (55 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 84 % (55 partidas) |
| Dia 10: edificios / valor del ejercito | 8.9 vs 9.2 / 37738 vs 36982 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.1 / 12.3 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 876 | 17.1 | 0.47 | 43 % | 407 | 0 |
| Tanque ligero | 7000 | 357 | 7.0 | 0.59 | 32 % | 246 | 0 |
| Artillería | 8000 | 315 | 6.1 | 1.02 | 14 % | 218 | 0 |
| Bombardero | 13000 | 302 | 5.9 | 1.41 | 42 % | 807 | 0 |
| Antiaéreo | 8000 | 302 | 5.9 | 2.02 | 40 % | 243 | 0 |
| Soldado | 1500 | 295 | 5.8 | 1.69 | 0 % | 153 | 2560 |
| Transporte | 8000 | 268 | 5.2 | — | 24 % | 0 | 0 |
| Suministros | 6000 | 265 | 5.2 | — | 23 % | 0 | 0 |
| Helicóptero | 10000 | 260 | 5.1 | — | 21 % | 0 | 0 |
| Lanzamisiles | 11000 | 240 | 4.7 | 1.05 | 49 % | 261 | 0 |
| Caza ligero | 15000 | 238 | 4.6 | 1.25 | 43 % | 580 | 0 |
| Tanque | 12000 | 231 | 4.5 | 0.46 | 32 % | 223 | 0 |
| Tanque anfibio | 11000 | 220 | 4.3 | 0.34 | 20 % | 156 | 0 |
| Escudero | 2500 | 184 | 3.6 | 1.12 | 30 % | 86 | 498 |
| Motorizado | 2500 | 175 | 3.4 | 0.51 | 23 % | 41 | 334 |
| Barricada | 5000 | 173 | 3.4 | — | 48 % | 0 | 0 |
| Mortero | 2500 | 170 | 3.3 | 0.94 | 15 % | 37 | 322 |
| Bazuca | 2500 | 162 | 3.2 | 1.76 | 17 % | 87 | 313 |
| Caza | 20000 | 89 | 1.7 | 1.16 | 48 % | 144 | 0 |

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
