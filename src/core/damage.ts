/**
 * Como sale el daño de un ataque: la tirada y la probabilidad de cada resultado, escritas una vez por
 * modelo (`DamageModel`) para que la tirada del combate y la prevision no se separen. La partida
 * elige el suyo con el ajuste `damageModel` (`DAMAGE_MODELS`); se construye una vez por partida, con
 * sus modulos de reglas (`damageModelOf`, ruleModules/ruleset.ts). Esta debajo de las reglas y de los
 * modulos (solo usa model/) para que ruleset.ts no tenga que importar rules/.
 */
import { MAX_LIFE } from './data';
import type { DamageModel, DamageModelId, MatchSettings } from './model';

/** La proteccion de la casilla, igual para todos (los modelos de siempre). */
const fullCover = (cover: number): number => cover;
/** El daño medio de los modelos de siempre: vida por acierto. */
const lifeTimesChance = (life: number, chance: number): number => life * chance;

/** El reparto despues de un disparo mas que acierta con probabilidad `chance`. */
function afterOneMoreShot(distribution: readonly number[], chance: number): number[] {
  // Con `hits` aciertos se llega acertando desde `hits - 1` (`arriving`) o fallando desde `hits`; se
  // suma en ese orden, el de siempre (0 + x da x exacto, asi que los bordes salen igual).
  const next = new Array<number>(distribution.length + 1).fill(0);
  let arriving = 0;
  for (let hits = 0; hits < distribution.length; hits++) {
    const probability = distribution[hits] ?? 0; // siempre esta (hits < length): el `?? 0` es para el tipo
    next[hits] = arriving + probability * (1 - chance);
    arriving = probability * chance;
  }
  next[distribution.length] = arriving;
  return next;
}

/** Original: cada punto de vida es un disparo que acierta con probabilidad `chance` (binomial). */
export const SHOT_BY_SHOT: DamageModel = {
  roll(life, chance, dice) {
    let hits = 0;
    for (let shot = 0; shot < life; shot++) if (dice.roll() < chance) hits++;
    return hits;
  },
  distribution(life, chance) {
    let distribution = [1];
    for (let shot = 0; shot < life; shot++) distribution = afterOneMoreShot(distribution, chance);
    return distribution;
  },
  mean: lifeTimesChance,
  cover: fullCover,
};

/** Puntos con los que se muestrea el reparto del daño con `spreadAround`. */
const SPREAD_SAMPLES = 401;

/** Un reparto con 0 en los daños que no salen nunca. */
const withoutHoles = (distribution: readonly (number | undefined)[]): number[] =>
  Array.from(distribution, (probability) => probability ?? 0);

/**
 * [CAMBIO] El daño esperado (vida × acierto) +- `spread` (en tanto por uno), uniforme. La prevision lo
 * muestrea con SPREAD_SAMPLES puntos repartidos.
 */
export function spreadAround(spread: number): DamageModel {
  const damageAt = (expected: number, offset: number) => Math.max(0, Math.round(expected * (1 + offset * spread)));
  return {
    roll: (life, chance, dice) => damageAt(life * chance, dice.roll() * 2 - 1),
    distribution(life, chance) {
      const distribution: (number | undefined)[] = [];
      for (let i = 0; i < SPREAD_SAMPLES; i++) {
        const damage = damageAt(life * chance, (i / (SPREAD_SAMPLES - 1)) * 2 - 1);
        distribution[damage] = (distribution[damage] ?? 0) + 1 / SPREAD_SAMPLES;
      }
      return withoutHoles(distribution);
    },
    mean: lifeTimesChance,
    cover: fullCover,
  };
}

/**
 * [CAMBIO] El daño firme: el esperado (vida × acierto, redondeado) y, encima, una pizca de suerte a
 * favor, de 0 a `luck` × la vida del atacante, cada cifra igual de probable (con 100 de vida y 0.09,
 * de 0 a 9). La prevision lo puede decir casi exacto: se juega calculando, no a la suerte. Y la
 * proteccion de la casilla cuenta segun la vida que le queda al defensor: entera protege del todo;
 * a punto de caer, casi nada (a una unidad tocada no la salva esconderse).
 */
export function steadyWithLuck(luck: number): DamageModel {
  const base = (life: number, chance: number) => Math.round(life * chance);
  const luckOf = (life: number) => Math.round(life * luck);
  return {
    roll: (life, chance, dice) => base(life, chance) + Math.floor(dice.roll() * (luckOf(life) + 1)),
    distribution(life, chance) {
      const extra = luckOf(life);
      const distribution = new Array<number>(base(life, chance) + extra + 1).fill(0);
      for (let bonus = 0; bonus <= extra; bonus++) distribution[base(life, chance) + bonus] = 1 / (extra + 1);
      return distribution;
    },
    mean: (life, chance) => base(life, chance) + luckOf(life) / 2,
    cover: (cover, defenderLife) => 1 - (1 - cover) * Math.min(1, Math.max(0, defenderLife) / MAX_LIFE),
  };
}

/** Cada modelo de daño por su nombre (el ajuste `damageModel`), construido con los ajustes de la partida. */
export const DAMAGE_MODELS: { readonly [Id in DamageModelId]: (settings: Readonly<MatchSettings>) => DamageModel } = {
  shotByShot: () => SHOT_BY_SHOT,
  spread: (settings) => spreadAround(settings.damageSpread),
  steady: (settings) => steadyWithLuck(settings.damageLuck),
};

/** Los nombres de los modelos de daño (los que valen en el ajuste `damageModel`). */
export const DAMAGE_MODEL_IDS = Object.keys(DAMAGE_MODELS) as readonly DamageModelId[];

/** El modelo de daño de unos ajustes. */
export const damageModelFor = (settings: Readonly<MatchSettings>): DamageModel => DAMAGE_MODELS[settings.damageModel](settings);

/** La probabilidad de cada daño con ese modelo, con `life` llevada a no negativa y `chance` a 0..1. */
export function boundedDistribution(model: DamageModel, life: number, chance: number): number[] {
  return model.distribution(Math.max(0, life), Math.min(1, Math.max(0, chance)));
}
