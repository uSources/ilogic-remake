// Los disparos para Ashfox: la pieza que vuela de cada arma en la escena de combate (la bala del
// fusil, la trazadora de la ametralladora, el cohete del bazuca, el misil del camion...). Se parecen a
// lo que ya llevan las unidades (el misil del camion, los de las alas del caza, las bombas del
// bombardero, el cohete del bazuca y las granadas del mortero): mismas pinturas y medidas. A 32
// unidades por casilla, como las unidades, que en la escena salen a su tamaño. Miran al norte (-z),
// hacia donde vuelan, y van centradas en su origen: el juego las mueve y las gira sobre ese punto.
// Cada tramo de color es su propio cubo (la punta, las bandas, el culote): asi se ven desde todos los
// lados sin pintar bandas cara a cara. Lo escribe generate.mjs.

const DETAIL = 2;

/** Las pinturas propias (las demas, `gun`, `steel`, `missile`, `warhead`, `brass`, `canteen`, `lamp`, `tread`, son las de las unidades). */
export const PAINTS = {
  /** La camisa de cobre de las balas y la banda de cobre de los obuses. */
  copper: { ramp: ['#b0602c', '#c46e36', '#d47e44'] },
  /** Lo que arde detras de una bala trazadora, y su cabeza, mas clara. */
  tracer: { ramp: ['#f2701c', '#ff8428', '#ff9a42'] },
  tracer_hot: { ramp: ['#ffe27a', '#fff0a4', '#fffad6'] },
};

/** Una pieza a lo largo de z: `[desde, hasta]` en z y su seccion (ancho por alto), centrada en el eje. */
const segment = (name, [front, back], [width, height], paint) => ({
  name,
  origin: [-width / 2, -height / 2, front],
  size: [width, height, back - front],
  paint,
});

/** Dos aletas en cruz, de `span` de punta a punta y `thickness` de grueso, de `front` a `back` en z. */
const crossFins = (name, [front, back], span, paint, thickness = 1) => [
  segment(`${name}_flat`, [front, back], [span, thickness], paint),
  segment(`${name}_up`, [front, back], [thickness, span], paint),
];

/** Del fusil: camisa de laton con la punta de cobre y la trazadora encendida detras. */
const rifleBullet = {
  detail: DETAIL,
  cubes: [
    segment('nose', [-3, -2], [1, 1], 'copper'),
    segment('jacket', [-2, 1], [2, 2], 'brass'),
    segment('tracer', [1, 2], [2, 2], 'tracer'),
  ],
};

/** De la pistola: pequeña y de cobre, la punta redonda. */
const pistolBullet = {
  detail: DETAIL,
  cubes: [segment('nose', [-2, -1], [1, 1], 'copper'), segment('jacket', [-1, 1], [2, 2], 'copper')],
};

/** De la ametralladora: la cabeza clara y la estela larga de la trazadora. */
const tracer = {
  detail: DETAIL,
  cubes: [segment('head', [-4, -2], [2, 2], 'tracer_hot'), segment('streak', [-2, 4], [1, 1], 'tracer')],
};

/** Del bazuca: el cohete de repuesto de su bolsa, con la cabeza roja, la espoleta, las aletas y la tobera. */
const rocket = {
  detail: DETAIL,
  cubes: [
    segment('fuze', [-5, -4], [1, 1], 'brass'),
    segment('warhead', [-4, -2], [2, 2], 'warhead'),
    segment('body', [-2, 3], [2, 2], 'gun'),
    ...crossFins('fins', [1, 3], 4, 'steel'),
    segment('nozzle', [3, 4], [2, 2], 'tread'),
  ],
};

/** Del mortero: la granada de su caja, la punta roja, la banda amarilla y las aletas. */
const mortarShell = {
  detail: DETAIL,
  cubes: [
    segment('tip', [-4, -3], [2, 2], 'warhead'),
    segment('front', [-3, -2], [3, 3], 'canteen'),
    segment('band', [-2, -1], [3, 3], 'lamp'),
    segment('body', [-1, 1], [3, 3], 'canteen'),
    segment('tail', [1, 3], [1, 1], 'gun'),
    ...crossFins('fins', [2, 4], 3, 'gun'),
  ],
};

/** De los cañones (tanques): obus de acero con la banda de cobre y la trazadora en el culote. */
const cannonShell = {
  detail: DETAIL,
  cubes: [
    segment('tip', [-5, -4], [1, 1], 'steel'),
    segment('nose', [-4, -3], [2, 2], 'steel'),
    segment('body', [-3, 1], [3, 3], 'steel'),
    segment('band', [1, 2], [3, 3], 'copper'),
    segment('base', [2, 3], [3, 3], 'tracer'),
  ],
};

/** De la artilleria: el obus grande, oliva, con la ojiva, la espoleta, la banda amarilla y la de cobre. */
const howitzerShell = {
  detail: DETAIL,
  cubes: [
    segment('fuze', [-7, -6], [1, 1], 'brass'),
    segment('ogive_tip', [-6, -5], [2, 2], 'canteen'),
    segment('ogive', [-5, -4], [3, 3], 'canteen'),
    segment('front', [-4, -2], [4, 4], 'canteen'),
    segment('band', [-2, -1], [4, 4], 'lamp'),
    segment('body', [-1, 2], [4, 4], 'canteen'),
    segment('driving_band', [2, 3], [4, 4], 'copper'),
    segment('base', [3, 4], [4, 4], 'canteen'),
  ],
};

/** Del antiaereo: pequeño, de acero, con la espoleta roja y la banda de cobre. */
const flakShell = {
  detail: DETAIL,
  cubes: [
    segment('fuze', [-4, -3], [1, 1], 'warhead'),
    segment('nose', [-3, -2], [2, 2], 'steel'),
    segment('body', [-2, 1], [2, 2], 'steel'),
    segment('band', [1, 2], [2, 2], 'copper'),
  ],
};

/** Del camion: el mismo misil que lleva en la rampa (blanco con la banda roja, cabeza, tobera y aletas rojas). */
const missile = {
  detail: DETAIL,
  cubes: [
    segment('warhead', [-12, -9], [3, 3], 'warhead'),
    segment('front', [-9, -5], [4, 4], 'missile'),
    segment('band', [-5, -3], [4, 4], 'warhead'),
    segment('body', [-3, 10], [4, 4], 'missile'),
    ...crossFins('fins', [6, 9], 9, 'warhead'),
    segment('nozzle', [10, 11], [3, 3], 'gun'),
  ],
};

/** Del caza: el misil de la punta del ala (blanco con la punta roja), con sus aletas. */
const airMissile = {
  detail: DETAIL,
  cubes: [
    segment('tip', [-6, -4], [2, 2], 'warhead'),
    segment('body', [-4, 6], [2, 2], 'missile'),
    ...crossFins('fins', [3, 5], 5, 'steel'),
    segment('nozzle', [6, 7], [1, 1], 'gun'),
  ],
};

/** Del bombardero: la bomba de debajo del ala (la punta roja), con la banda amarilla y las aletas de la cola. */
const bomb = {
  detail: DETAIL,
  cubes: [
    segment('tip', [-5, -3], [2, 3], 'warhead'),
    segment('front', [-3, -1], [2, 3], 'gun'),
    segment('band', [-1, 0], [2, 3], 'lamp'),
    segment('body', [0, 3], [2, 3], 'gun'),
    ...crossFins('fins', [3, 5], 5, 'gun'),
  ],
};

/** Cada disparo, por el nombre de su pieza (`shots/<nombre>.glb`); el arma de cada unidad dice cual lleva (systems/battle/weapons.ts). */
export const MODELS = {
  rifle_bullet: rifleBullet,
  pistol_bullet: pistolBullet,
  tracer,
  rocket,
  mortar_shell: mortarShell,
  cannon_shell: cannonShell,
  howitzer_shell: howitzerShell,
  flak_shell: flakShell,
  missile,
  air_missile: airMissile,
  bomb,
};
