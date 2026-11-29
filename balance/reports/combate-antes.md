# Informe de equilibrio: combate-antes

200 partidas (ai vs ai), semillas 1-200, maximo 60 dias. 2026-11-29 19:04.

**Cambios de esta variante:**

- `SETTINGS.damageModel`: "steady" → "spread"
- `SETTINGS.criticalBonus`: 0.5 → 0

## Avisos

- Duracion mediana 45 dias (objetivo 15-25).
- 88 % de partidas sin terminar en 60 dias.
- Jeep: rinde 0.39x la mediana (destruye 0.48 por cada 1 que cuesta).
- Tanque ligero: rinde 0.61x la mediana (destruye 0.75 por cada 1 que cuesta).
- Antiaéreo: rinde 1.50x la mediana (destruye 1.84 por cada 1 que cuesta).
- Motorizado: rinde 0.39x la mediana (destruye 0.48 por cada 1 que cuesta).
- Tanque anfibio: rinde 0.33x la mediana (destruye 0.40 por cada 1 que cuesta).

## Ajustes propuestos

Para probarlos: `npm run balance -- tune` o una variante con estos valores.

- `UNIT.cost.Car`: 4000 → **3000** (rinde poco para lo que cuesta)
- `UNIT.cost.LTank`: 7000 → **5500** (rinde poco para lo que cuesta)
- `UNIT.cost.Antiair`: 8000 → **10000** (rinde demasiado para lo que cuesta)
- `UNIT.cost.FSoldier`: 2500 → **2000** (rinde poco para lo que cuesta)
- `UNIT.cost.WTank`: 11000 → **9000** (rinde poco para lo que cuesta)

## Resultado

| | |
|---|---|
| Victorias bando 0 / bando 1 | 12 / 13 (6 % / 7 %) |
| Sin terminar | 175: con ventaja clara 79 / 77, igualadas 19 |
| Por Base / por quedarse sin nada / por puntos al limite de dias | 25 / 0 / 0 |
| Dias (mediana, p10-p90, media) | 45 (34-58), 45.4 |
| Gana (o va ganando al final) quien iba por delante el dia 5 | 58 % (180 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 10 | 66 % (181 partidas) |
| Gana (o va ganando al final) quien iba por delante el dia 20 | 76 % (181 partidas) |
| Dia 10: edificios / valor del ejercito | 8.8 vs 9.1 / 38889 vs 38944 |
| Unidades en el mapa por bando (dia 10 / dia 20) | 9.5 / 13.1 |

## Unidades

Eficiencia = valor destruido / dinero gastado en esa unidad (los dos bandos juntos).

| Unidad | Coste | Compradas | % compras | Eficiencia | Sobreviven | Bajas causadas | Capturas |
|---|---:|---:|---:|---:|---:|---:|---:|
| Jeep | 4000 | 2910 | 17.8 | 0.48 | 37 % | 1586 | 0 |
| Soldado | 1500 | 1404 | 8.6 | 1.47 | 0 % | 713 | 8966 |
| Mortero | 2500 | 1352 | 8.3 | 0.92 | 34 % | 309 | 1620 |
| Escudero | 2500 | 1331 | 8.1 | 1.26 | 48 % | 828 | 2914 |
| Bazuca | 2500 | 1326 | 8.1 | 1.24 | 32 % | 697 | 2197 |
| Transporte | 8000 | 936 | 5.7 | — | 24 % | 0 | 0 |
| Suministros | 6000 | 905 | 5.5 | — | 26 % | 0 | 0 |
| Tanque ligero | 7000 | 765 | 4.7 | 0.75 | 32 % | 812 | 0 |
| Helicóptero | 10000 | 763 | 4.7 | — | 28 % | 0 | 0 |
| Antiaéreo | 8000 | 759 | 4.6 | 1.84 | 44 % | 568 | 0 |
| Artillería | 8000 | 719 | 4.4 | 1.36 | 10 % | 686 | 0 |
| Barricada | 5000 | 562 | 3.4 | — | 54 % | 0 | 0 |
| Bombardero | 13000 | 520 | 3.2 | 1.80 | 39 % | 1941 | 0 |
| Motorizado | 2500 | 459 | 2.8 | 0.48 | 30 % | 130 | 750 |
| Caza ligero | 15000 | 430 | 2.6 | 1.37 | 48 % | 1446 | 0 |
| Lanzamisiles | 11000 | 369 | 2.3 | 1.22 | 40 % | 482 | 0 |
| Tanque anfibio | 11000 | 356 | 2.2 | 0.40 | 17 % | 313 | 0 |
| Tanque | 12000 | 300 | 1.8 | 0.84 | 36 % | 568 | 0 |
| Caza | 20000 | 167 | 1.0 | 1.14 | 51 % | 281 | 0 |

## Duelos (terreno Grass)

Entre unidades iguales, daño hecho / daño devuelto al atacar primero: 2.0. En un duelo a muerte gana quien empieza el 99 % de las veces.

Los cruces mas rentables para el atacante (valor quitado por cada 1000 de coste, en un ataque):

| Atacante | Defensor | Daño | Contraataque | Destruye | Valor/1000 |
|---|---|---:|---:|---:|---:|
| BSoldier | Missile_truck | 59.9 | 0.0 | 0 % | 2637 |
| MSoldier | Missile_truck | 59.6 | 0.0 | 0 % | 2621 |
| MSoldier | WTank | 50.1 | 0.0 | 0 % | 2207 |
| BSoldier | WTank | 49.9 | 19.9 | 0 % | 2194 |
| Antiair | Fighter | 80.2 | 0.0 | 0 % | 2005 |
| BSoldier | Transport | 60.5 | 0.0 | 0 % | 1934 |
| MSoldier | Transport | 60.0 | 0.0 | 0 % | 1919 |
| BSoldier | Tank | 39.8 | 27.0 | 0 % | 1910 |
