/**
 * Los ajustes de una partida (`s.settings`; se guardan con ella; los de siempre, en settings.json): numeros
 * (dinero, puntos de captura...) e interruptores de las reglas nuevas.
 */
export interface MatchSettings {
  /** Dinero inicial de cada equipo. */
  initialFunds: number;
  /** Unidades maximas por equipo. */
  maxUnits: number;
  /**
   * [CAMBIO] Puntos de mando de base por equipo: cada unidad ocupa los de su `command` (null = sin
   * limite de puntos). El tope de cada equipo suma `commandPerBuilding` por edificio suyo.
   */
  commandPoints: number | null;
  /**
   * [CAMBIO] Puntos de mando de mas por cada edificio del equipo. Con un tope igual para todos, quien
   * conquistaba no podia tener mas ejercito que quien perdia, y el frente no se movia.
   */
  commandPerBuilding: number;
  /**
   * [CAMBIO] Cae quien se queda sin unidades y sin poder sacar ninguna (sin edificio libre que fabrique
   * o sin dinero, contando lo que cobra al acabar el dia). Antes habia que quitarle tambien todos los
   * edificios, y un bando ya vencido aguantaba sin ejercito hasta que alguien pisaba su Base.
   */
  routDefeat: boolean;
  /** [CAMBIO] Mantenimiento: cada ronda se paga este tanto por uno del precio de cada unidad (0 = sin mantenimiento). */
  upkeep: number;
  /** [CAMBIO] El defensor que sobrevive responde al ataque. */
  counterattack: boolean;
  /**
   * Como sale el daño (DAMAGE_MODELS, damage.ts): 'shotByShot' = la tirada original, un disparo por
   * punto de vida; 'spread' = el daño esperado +- `damageSpread`; 'steady' = el daño firme: el esperado
   * mas una pizca de suerte a favor (`damageLuck`), y la proteccion del terreno cuenta segun la vida
   * que le queda al defensor.
   */
  damageModel: DamageModelId;
  /** [CAMBIO] Con el modelo 'spread': cuanto se aparta el daño del esperado, en tanto por uno (0.1 = 10 %). */
  damageSpread: number;
  /** [CAMBIO] Con el modelo 'steady': el daño de mas que puede salir, como mucho, en tanto por uno de la vida del atacante (0.09 = hasta 9 de 100). */
  damageLuck: number;
  /** Puntos de captura de un edificio y de la Base. */
  capturePoints: number;
  hqCapturePoints: number;
  /** Multiplicador de los ingresos de los edificios. */
  incomeScale: number;
  /** Niebla de guerra. */
  fog: boolean;
  /** Limite de dias (null = sin limite): al acabar gana quien tenga mas puntos. */
  dayLimit: number | null;
  /** Veterania: las unidades que destruyen enemigos suben de rango (+acierto, +defensa). */
  veterancy: boolean;
  /** [CAMBIO] Veterania: acierto que gana (y defensa) cada rango, en tanto por uno. */
  vetBonus: number;
  /** [CAMBIO] Botin: al destruir una unidad se cobra este tanto por uno de su precio (0 = sin botin). */
  bounty: number;
  /** [CAMBIO] Flanqueo: acierto extra contra una unidad que ya ha recibido un ataque ese dia (0 = sin flanqueo). */
  flankBonus: number;
  /**
   * [CAMBIO] Criticos: daño de mas, en tanto por uno, al atacar con ventaja tactica: en pinza (una unidad
   * tuya o aliada al otro lado del enemigo) o desde dos niveles mas arriba (0 = sin criticos).
   */
  criticalBonus: number;
  /** [CAMBIO] Una unidad que ha recibido un ataque ese dia no se cura en los edificios al acabarlo. */
  noHealUnderFire: boolean;
  /** Se puede pasar por casillas de unidades propias (sin terminar en ellas). */
  passAllies: boolean;
  /** Emboscadas: el alcance no tiene en cuenta a los enemigos que no se ven; si el camino choca con uno, se para. */
  ambush: boolean;
  /** Con niebla, el bosque (y cactus, bosque nevado) solo se ve desde una casilla vecina. */
  forestHides: boolean;
  /** Cada terreno cuesta lo que diga terrain.json (si no, todo cuesta 1). */
  terrainCost: boolean;
  /** [CAMBIO] Clima que cambia cada pocos dias (weather.json): vision, movimiento y punteria. */
  weather: boolean;
  /** Habilidades de las unidades (units.json, "abilities"). */
  abilities: boolean;
  /**
   * [CAMBIO] Elevacion: cada casilla tiene una altura (`GameState.elevation`, de 0 a 2). Desde arriba
   * se acierta y se ve mas, y subir cuesta. El original era plano; la altura se lee en la vista 3D.
   */
  elevation: boolean;
  /** [CAMBIO] Con elevacion: lo que cambia el acierto por cada nivel que el atacante esta por encima (o por debajo) del objetivo. */
  elevationHit: number;
  /** [CAMBIO] Con elevacion: casillas de vision de mas por cada nivel de altura (las unidades de tierra). */
  elevationVision: number;
  /** [CAMBIO] Con elevacion: lo que cuesta de mas subir un nivel (bajar no cuesta). */
  elevationClimb: number;
  /**
   * [CAMBIO] Como salen los edificios neutrales del mapa al azar: 'scattered' = sueltos, como en el
   * original; 'complexes' = en complejos de edificios (mapgen.json, "complexes"), cada uno un sector
   * de la escaramuza de frente (docs/PLAN-FRENTE.md).
   */
  buildingLayout: BuildingLayoutId;
}

/** Los modelos de daño que hay (cada uno es una entrada de DAMAGE_MODELS, damage.ts). */
export type DamageModelId = 'shotByShot' | 'spread' | 'steady';

/** Como se reparten los edificios neutrales del mapa al azar (cada uno es una entrada de NEUTRAL_LAYOUTS, mapgen/steps.ts). */
export type BuildingLayoutId = 'scattered' | 'complexes';
