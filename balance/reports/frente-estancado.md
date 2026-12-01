# Por qué no avanzaba el frente (2026-12-01)

Síntoma (del usuario): cuesta ganar a la IA; pierdes la primera línea, vuelves a comprar y nadie avanza.
IA contra IA: el 88 % de las partidas seguía sin terminar el día 60 (`frente-antes`).

## Lo que no era

Quitando cada regla de combate una a una (100 partidas cada variante) no cambiaba nada (84-90 % sin
terminar): contraataque, curación en edificios, defensa del terreno y de los edificios, emboscadas,
veteranía, habilidades, flanqueo, botín, captura más rápida.

## La causa: un tope de mando igual para todos

Siguiendo partidas día a día, desde el día ~20 los dos ejércitos se quedaban en el mismo valor
(60-80k) pasara lo que pasara. Ejemplo (semilla 6, día 60): 29 edificios contra 7, 651.000 sin gastar
contra 3.000, y ejércitos de 61k contra 50k. El tope de 30 puntos de mando no dejaba gastar al que
ganaba y el que perdía reponía hasta el mismo tope.

Segundo freno: un bando sin unidades no perdía mientras le quedara un edificio. Hubo partidas con
un bando a cero unidades durante 10 días, con la Base rodeada por aviones y vehículos que no capturan.

## El cambio

- `commandPerBuilding`: el tope es `commandPoints` (10) más 3 por edificio propio.
- `routDefeat`: cae quien no tiene unidades ni edificio libre donde sacar una con su dinero y lo que
  cobra al acabar el día.

| Variante (100 partidas) | Sin terminar |
|---|---:|
| Antes (30 para todos) | 84 % |
| 10 + 2 por edificio | 63 % |
| 15 + 2 | 60 % |
| 5 + 3 | 51 % |
| 10 + 3 | 50 % |
| 10 + 4 | 50 % |
| 10 + 3 con 45 o 60 unidades máximas | 50 % (el tope de unidades no frena) |

Con 200 partidas (`comparar-frente-antes-vs-frente-que-avanza.md`): 88 % → 56 % sin terminar; en el
mapa de 20×20 (`frente-mapa-20-antes` → `frente-mapa-20`), 71 % → 24 %. La IA sigue ganando a un bando
pasivo siempre (`frente-contra-pasivo`).

## Lo que queda (IA, no reglas)

En las partidas que siguen sin acabar el que gana tiene 3-6 veces más ejército pero no remata: asedia
la Base con aviones y vehículos y sus soldados (movimiento 3) están lejos tomando ciudades. Impedir
que los que no capturan aparquen en edificios enemigos empeoró (55 % → 66 % sin terminar), porque
aparcar en las fábricas enemigas no deja producir al rival. Ver `docs/IDEAS.md`.
