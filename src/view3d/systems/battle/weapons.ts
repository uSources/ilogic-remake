/**
 * Las armas de la escena de combate (puro, sin three.js): como sale, vuela, se ve, suena y acaba el
 * disparo de cada una. Cada unidad dice la suya en units.json (`attack.weapon`); un arma nueva es una
 * entrada mas (y su nombre en units.schema.json). No cambian las reglas: el daño es el del ataque.
 */
import type { SoundName } from '../../../audio/sounds';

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
 * Por donde va (como lo vuela bulletFlight.ts): el angulo con el que sale de la boca y con el que llega
 * a su objetivo (radianes sobre el suelo; negativo, hacia abajo), si a esos angulos se les suma la
 * linea de una escuadra a la otra (`aims`: lo que va recto sube o baja lo que haya hasta un avion), lo
 * largo de cada tramo (`reach`, casillas: hasta fuera del cuadro) y lo que se dobla hacia abajo (`bend`,
 * casillas: el arco). Una forma de volar nueva es otra de estas, no codigo.
 */
export interface Flight {
  readonly launch: number;
  readonly arrival: number;
  readonly aims: boolean;
  readonly reach: number;
  readonly bend: number;
}

/** Como acaba al llegar: chispas (balas), una explosion (obuses, cohetes, bombas) o una nube negra en el aire (antiaereo). */
export type Arrival = 'sparks' | 'blast' | 'flak';

export interface Weapon {
  /** La pieza que vuela y lo grande que sale (1: como el modelo). */
  readonly piece: ShotPiece;
  readonly size: number;
  readonly flight: Flight;
  /** Las balas seguidas que suelta cada boca en cada disparo (una rafaga), con el daño de una. */
  readonly burst: number;
  /** Lo que tarda en cada mitad (en salir del cuadro, y en llegar desde fuera) y en pasar de una a la otra, en segundos. */
  readonly seconds: number;
  readonly crossing: number;
  /** Si sale despacio y acelera (cohetes, misiles; las bombas, al caer) y lo que culebrea de arriba abajo (casillas). */
  readonly accelerates: boolean;
  readonly wobble: number;
  /** El humo que suelta la boca al disparar (bocanadas) y si deja estela al volar. */
  readonly muzzleSmoke: number;
  readonly trail: boolean;
  readonly arrival: Arrival;
  /** Lo grande de la explosion al llegar (con `blast`; 1 es la de un vehiculo que cae). */
  readonly blast: number;
  /** Lo que se le oye antes de llegar (el silbido de lo que cae en arco o desde arriba); null, nada. */
  readonly incoming: SoundName | null;
}

/** Lo que cae lo recto por el camino (radianes): sale algo hacia arriba y llega algo hacia abajo, y asi la que falla da en el suelo en vez de ir rozandolo. */
const SAG = 0.03;
/** Los tramos de lo recto y de lo que sale por arriba o por abajo del cuadro (el arco y las bombas), y lo que se dobla el arco por lo largo. */
const REACH = { direct: 9, steep: 12 };
const ARC_BEND = 0.25;

/** Recta de una escuadra a la otra. */
const DIRECT: Flight = { launch: SAG, arrival: -SAG, aims: true, reach: REACH.direct, bend: 0 };
/** En arco alto: sale hacia arriba con `launch` y cae con `descent`. */
const lob = (launch: number, descent: number): Flight => ({
  launch,
  arrival: -descent,
  aims: false,
  reach: REACH.steep,
  bend: ARC_BEND * REACH.steep,
});
/** Cayendo (las bombas), casi rectas: algo hacia delante al soltarse y algo menos al llegar. */
const DROP: Flight = { launch: -1.3, arrival: -1.45, aims: false, reach: REACH.steep, bend: 0 };
/** Lo que silba al caer desde arriba (como en el tablero, en los disparos en arco). */
const WHISTLE: SoundName = 'shell_incoming';

/** Una bala: recta, rapida y sin humo; al llegar, chispas. */
const BULLET: Weapon = {
  piece: 'rifle_bullet',
  size: 1,
  flight: DIRECT,
  burst: 1,
  seconds: 0.22,
  crossing: 0.12,
  accelerates: false,
  wobble: 0,
  muzzleSmoke: 0,
  trail: false,
  arrival: 'sparks',
  blast: 0,
  incoming: null,
};
/** Un obus de cañon: recto, con humo en la boca, y explota. */
const SHELL: Weapon = { ...BULLET, piece: 'cannon_shell', muzzleSmoke: 3, arrival: 'blast', blast: 0.35 };
/** Un cohete: sale despacio y acelera, culebrea un poco y deja estela de humo. */
const ROCKET: Weapon = {
  ...SHELL,
  piece: 'rocket',
  seconds: 0.36,
  crossing: 0.16,
  accelerates: true,
  wobble: 0.05,
  muzzleSmoke: 4,
  trail: true,
  blast: 0.4,
};

export const WEAPONS = {
  rifle: BULLET,
  pistol: { ...BULLET, piece: 'pistol_bullet', seconds: 0.26 },
  machineGun: { ...BULLET, piece: 'tracer', burst: 3 },
  cannon: SHELL,
  heavyCannon: { ...SHELL, size: 1.25, blast: 0.45 },
  bazooka: ROCKET,
  mortar: { ...SHELL, piece: 'mortar_shell', flight: lob(1.35, 1.4), seconds: 0.45, crossing: 0.45, incoming: WHISTLE },
  howitzer: {
    ...SHELL,
    piece: 'howitzer_shell',
    flight: lob(0.8, 1),
    seconds: 0.42,
    crossing: 0.35,
    muzzleSmoke: 5,
    blast: 0.55,
    incoming: WHISTLE,
  },
  flak: { ...BULLET, piece: 'flak_shell', muzzleSmoke: 1, arrival: 'flak' },
  missile: { ...ROCKET, piece: 'missile', flight: lob(1.3, 1.15), seconds: 0.6, crossing: 0.4, wobble: 0.03, muzzleSmoke: 6, blast: 0.7 },
  airMissile: { ...ROCKET, piece: 'air_missile', seconds: 0.34, crossing: 0.14, muzzleSmoke: 2 },
  bomb: {
    ...SHELL,
    piece: 'bomb',
    flight: DROP,
    seconds: 0.5,
    crossing: 0.25,
    accelerates: true,
    muzzleSmoke: 0,
    blast: 0.65,
    incoming: WHISTLE,
  },
} as const satisfies Readonly<Record<string, Weapon>>;

export type WeaponId = keyof typeof WEAPONS;

/** Si ese nombre (de units.json) es un arma del catalogo. */
export const isWeaponId = (name: string): name is WeaponId => Object.hasOwn(WEAPONS, name);

/** Los nombres de todas las armas. */
export const WEAPON_IDS: readonly WeaponId[] = Object.keys(WEAPONS).filter(isWeaponId);

/** El arma de ese nombre; una que no esta en el catalogo (o ninguna) dispara como un fusil (lo vigila un test). */
export const weaponOf = (name: string | null): Weapon => (name !== null && isWeaponId(name) ? WEAPONS[name] : BULLET);
