/**
 * Las armas de la escena de combate (puro, sin three.js): como sale, vuela, se ve, suena y acaba el
 * disparo de cada una. Cada unidad dice la suya en units.json (`attack.weapon`); un arma nueva es una
 * entrada mas (y su nombre en units.schema.json). No cambian las reglas: el daño es el del ataque.
 */
import type { SoundName } from '../../../audio/sounds';
import { OFF_FRAME } from './battleShots';

/** Las piezas que vuelan: los modelos de tools/art/ashfox/models/shots.mjs (`shots/<pieza>.glb`). */
export const SHOT_PIECES = [
  'rifle_bullet',
  'pistol_bullet',
  'tracer',
  'rocket',
  'mortar_shell',
  'cannon_shell',
  'howitzer_shell',
  'flak_shell',
  'missile',
  'air_missile',
  'bomb',
] as const;
export type ShotPiece = (typeof SHOT_PIECES)[number];

/**
 * Como vuela (lo calcula bulletFlight.ts), un tramo en cada mitad: el angulo con el que sale de la boca
 * (`launch`, radianes sobre el suelo) y con el que cae sobre su objetivo (`descent`, radianes bajo el
 * suelo), si a los dos se les suma la linea de una escuadra a la otra (`aims`: lo recto sube o baja lo
 * que haya hasta un avion), lo largo del tramo (`reach`, casillas: hasta fuera del cuadro) y lo que se
 * dobla hacia abajo (`bend`, casillas: el arco); lo que tarda en cada tramo y en pasar de una mitad a
 * la otra (`seconds`, `crossing`), si sale despacio y acelera, y lo que culebrea de arriba abajo
 * (`wobble`, casillas). Una forma de volar nueva es otra de estas, no codigo.
 */
export interface Flight {
  readonly launch: number;
  readonly descent: number;
  readonly aims: boolean;
  readonly reach: number;
  readonly bend: number;
  readonly seconds: number;
  readonly crossing: number;
  readonly accelerates: boolean;
  readonly wobble: number;
}

/** La estela de humo de lo que vuela: una bocanada cada `spacing` casillas. */
export interface Trail {
  readonly spacing: number;
}

/** Como se ve: la pieza que vuela y lo grande que sale (1: como el modelo), el humo de la boca al disparar (bocanadas) y su estela. */
export interface ShotLook {
  readonly piece: ShotPiece;
  readonly size: number;
  readonly muzzleSmoke: number;
  readonly trail: Trail | null;
}

/**
 * Como acaba al llegar: chispas (las balas), una explosion de ese tamaño (1: la de un vehiculo que
 * cae; obuses, cohetes y bombas) o una nube negra en el aire (el antiaereo). Que se ve con cada una:
 * shotEffects.ts.
 */
export type Arrival = { readonly kind: 'sparks' } | { readonly kind: 'blast'; readonly size: number } | { readonly kind: 'flak' };

export interface Weapon {
  readonly look: ShotLook;
  readonly flight: Flight;
  /** Las balas seguidas que suelta cada boca en cada disparo (una rafaga), con el daño de una. */
  readonly burst: number;
  readonly arrival: Arrival;
  /** Lo que se le oye antes de llegar (el silbido de lo que cae en arco o desde arriba); null, nada. */
  readonly incoming: SoundName | null;
}

/** Lo que cae lo recto por el camino (radianes): sale algo hacia arriba y llega algo hacia abajo, y asi la que falla da en el suelo en vez de ir rozandolo. */
const SAG = 0.03;
/** Lo largo del tramo de lo que sale por arriba o por abajo del cuadro (el arco y las bombas), y lo que se dobla el arco por lo largo. */
const STEEP_REACH = 12;
const ARC_BEND = 0.25;

/** Recto de una escuadra a la otra, rapido. */
const STRAIGHT: Flight = {
  launch: SAG,
  descent: SAG,
  aims: true,
  reach: OFF_FRAME,
  bend: 0,
  seconds: 0.22,
  crossing: 0.12,
  accelerates: false,
  wobble: 0,
};
/** Lo que sale despacio y acelera, culebreando un poco (cohetes y misiles). */
const ROCKET_FLIGHT: Flight = { ...STRAIGHT, seconds: 0.36, crossing: 0.16, accelerates: true, wobble: 0.05 };

/** Un arco alto: sale hacia arriba con `launch`, cae con `descent` y tarda lo que diga. */
interface ArcOf {
  readonly launch: number;
  readonly descent: number;
  readonly seconds: number;
  readonly crossing: number;
}

/** Ese arco, con lo demas de como vuela `base` (acelera o no, culebrea o no). */
const arc = (shape: ArcOf, base: Flight = STRAIGHT): Flight => ({
  ...base,
  ...shape,
  aims: false,
  reach: STEEP_REACH,
  bend: ARC_BEND * STEEP_REACH,
});

/** Cayendo (las bombas), casi rectas: algo hacia delante al soltarse y algo menos al llegar, y acelerando. */
const DROP: Flight = {
  ...STRAIGHT,
  launch: -1.3,
  descent: 1.45,
  aims: false,
  reach: STEEP_REACH,
  seconds: 0.5,
  crossing: 0.25,
  accelerates: true,
};

/** Como acaban: chispas, una explosion de ese tamaño o la nube negra del antiaereo. */
const SPARKS: Arrival = { kind: 'sparks' };
const blast = (size: number): Arrival => ({ kind: 'blast', size });
const FLAK: Arrival = { kind: 'flak' };
/** Lo que silba al caer desde arriba (como en el tablero, en los disparos en arco). */
const WHISTLE: SoundName = 'shell_incoming';
const TRAIL: Trail = { spacing: 0.3 };

/** El aspecto de `weapon` con lo que se cambie (otra pieza, otro humo...). */
const lookLike = (weapon: Weapon, changes: Partial<ShotLook>): ShotLook => ({ ...weapon.look, ...changes });

/** Una bala: recta, rapida, sin humo ni estela; al llegar, chispas. */
const BULLET: Weapon = {
  look: { piece: 'rifle_bullet', size: 1, muzzleSmoke: 0, trail: null },
  flight: STRAIGHT,
  burst: 1,
  arrival: SPARKS,
  incoming: null,
};
/** Un obus de cañon: recto, con humo en la boca, y explota. */
const SHELL: Weapon = { ...BULLET, look: lookLike(BULLET, { piece: 'cannon_shell', muzzleSmoke: 3 }), arrival: blast(0.35) };
/** Un cohete: sale despacio y acelera, culebrea y deja estela. */
const ROCKET: Weapon = {
  ...SHELL,
  look: lookLike(SHELL, { piece: 'rocket', muzzleSmoke: 4, trail: TRAIL }),
  flight: ROCKET_FLIGHT,
  arrival: blast(0.4),
};

export const WEAPONS = {
  rifle: BULLET,
  pistol: { ...BULLET, look: lookLike(BULLET, { piece: 'pistol_bullet' }), flight: { ...STRAIGHT, seconds: 0.26 } },
  machineGun: { ...BULLET, look: lookLike(BULLET, { piece: 'tracer' }), burst: 3 },
  cannon: SHELL,
  heavyCannon: { ...SHELL, look: lookLike(SHELL, { size: 1.25 }), arrival: blast(0.45) },
  bazooka: ROCKET,
  mortar: {
    ...SHELL,
    look: lookLike(SHELL, { piece: 'mortar_shell' }),
    flight: arc({ launch: 1.35, descent: 1.4, seconds: 0.45, crossing: 0.45 }),
    incoming: WHISTLE,
  },
  howitzer: {
    ...SHELL,
    look: lookLike(SHELL, { piece: 'howitzer_shell', muzzleSmoke: 5 }),
    flight: arc({ launch: 0.8, descent: 1, seconds: 0.42, crossing: 0.35 }),
    arrival: blast(0.55),
    incoming: WHISTLE,
  },
  flak: { ...BULLET, look: lookLike(BULLET, { piece: 'flak_shell', muzzleSmoke: 1 }), arrival: FLAK },
  missile: {
    ...ROCKET,
    look: lookLike(ROCKET, { piece: 'missile', muzzleSmoke: 6 }),
    flight: { ...arc({ launch: 1.3, descent: 1.15, seconds: 0.6, crossing: 0.4 }, ROCKET_FLIGHT), wobble: 0.03 },
    arrival: blast(0.7),
  },
  airMissile: {
    ...ROCKET,
    look: lookLike(ROCKET, { piece: 'air_missile', muzzleSmoke: 2 }),
    flight: { ...ROCKET_FLIGHT, seconds: 0.34, crossing: 0.14 },
  },
  bomb: { ...SHELL, look: lookLike(SHELL, { piece: 'bomb', muzzleSmoke: 0 }), flight: DROP, arrival: blast(0.65), incoming: WHISTLE },
} as const satisfies Readonly<Record<string, Weapon>>;

export type WeaponId = keyof typeof WEAPONS;

/** Si ese nombre (de units.json) es un arma del catalogo. */
export const isWeaponId = (name: string): name is WeaponId => Object.hasOwn(WEAPONS, name);

/** Los nombres de todas las armas. */
export const WEAPON_IDS: readonly WeaponId[] = Object.keys(WEAPONS).filter(isWeaponId);

/** El arma de ese nombre; una que no esta en el catalogo (o ninguna) dispara como un fusil (lo vigila un test). */
export const weaponOf = (name: string | null): Weapon => (name !== null && isWeaponId(name) ? WEAPONS[name] : BULLET);
