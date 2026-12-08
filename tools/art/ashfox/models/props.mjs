// Las piezas sueltas para Ashfox que no son unidades, edificios, terreno ni disparos: lo que el juego
// enseña un momento. La caja de suministros que cae en paracaidas con el refuerzo de un sector (el modo
// frente): la misma caja que lleva el camion de suministros (madera con su marco y la cruz amarilla),
// grande, con sus cinchas, y el paracaidas en capas (un domo de bloques) con sus cuerdas. Dos huesos,
// `crate` y `chute`: el juego pliega el paracaidas al tocar suelo. A 32 unidades por casilla, apoyada en
// y = 0 y centrada. Lo escribe generate.mjs.

const DETAIL = 2;

const FACES_AROUND = ['north', 'south', 'east', 'west'];

/** Un dibujo de pixeles (`pixels`: filas separadas por `/`) en una cara, desde la esquina `at`. */
const mark = (name, face, pixels, colors, at) => ({ name, face, pixels, colors, at: [at] });

/** Las pinturas propias (la madera, `crate`, y la lona, `canvas`, son las de las unidades). */
export const PAINTS = {
  /** La tela del paracaidas: verde oliva en gajos, y los gajos claros. */
  chute: { ramp: ['#5e6b3a', '#6b7a42', '#78884a'] },
  chute_light: { ramp: ['#c8c4a8', '#d6d2b6', '#e2dec4'] },
  /** Las cinchas y las cuerdas. */
  strap: { ramp: ['#3e4a2a', '#485532', '#52603a'] },
};

/** Lado de la caja y su alto (unidades de 32 por casilla): mas de media casilla, que de ella sale una unidad. */
const CRATE = 18;
const HALF = CRATE / 2;
/** El marco de madera oscura y la cruz amarilla de suministros, en cada lado (18×18). */
const CRATE_FACE = [
  'dddddddddddddddddd',
  'dd..............dd',
  'd.d............d.d',
  'd..d....yy....d..d',
  'd...d...yy...d...d',
  'd....d..yy..d....d',
  'd.....d.yy.d.....d',
  'd....yyyyyyyy....d',
  'd....yyyyyyyy....d',
  'd....yyyyyyyy....d',
  'd....yyyyyyyy....d',
  'd.....d.yy.d.....d',
  'd....d..yy..d....d',
  'd...d...yy...d...d',
  'd..d....yy....d..d',
  'd.d............d.d',
  'dd..............dd',
  'dddddddddddddddddd',
].join('/');
const CRATE_COLORS = { d: '#6a3e1c', y: '#e8c020' };

/** Alto del borde del paracaidas y cuanto mide su capa de abajo de lado (una casilla). */
const CHUTE_RIM = 38;
const CHUTE_SPAN = 32;
/** Las capas del domo: de lado, alto, y si es de gajos claros (de abajo arriba). */
const CHUTE_LAYERS = [
  { span: CHUTE_SPAN, height: 3, paint: 'chute' },
  { span: 26, height: 3, paint: 'chute_light' },
  { span: 20, height: 3, paint: 'chute' },
  { span: 10, height: 2, paint: 'chute_light' },
];

/** Las costuras de los gajos vistas desde arriba: la cruz y las dos diagonales, en `span`×`span` pixeles. */
function goreSeams(span) {
  const middle = span / 2;
  const isSeam = (x, z) => x === middle - 1 || x === middle || z === middle - 1 || z === middle || x === z || x === span - 1 - z;
  const rows = Array.from({ length: span }, (_, z) => Array.from({ length: span }, (__, x) => (isSeam(x, z) ? 's' : '.')).join(''));
  return rows.join('/');
}
const SEAM_COLOR = { chute: { s: '#4c5730' }, chute_light: { s: '#aaa68c' } };

/** Una capa del domo, centrada, desde `y`, con las costuras de sus gajos encima. */
const chuteLayer = ({ span, height, paint }, index, y) => ({
  name: `chute_${index}`,
  bone: 'chute',
  origin: [-span / 2, y, -span / 2],
  size: [span, height, span],
  paint,
  stamps: [mark(`chute_seams_${span}`, 'up', goreSeams(span), SEAM_COLOR[paint], [0, 0])],
});

/** El faldon que cuelga del borde del paracaidas, por los cuatro lados (lo que hace que se lea como tela). */
const SKIRT = 3;
const CHUTE_SKIRT = [
  { name: 'skirt_north', origin: [-CHUTE_SPAN / 2, CHUTE_RIM - SKIRT, -CHUTE_SPAN / 2], size: [CHUTE_SPAN, SKIRT, 1] },
  { name: 'skirt_south', origin: [-CHUTE_SPAN / 2, CHUTE_RIM - SKIRT, CHUTE_SPAN / 2 - 1], size: [CHUTE_SPAN, SKIRT, 1] },
  { name: 'skirt_west', origin: [-CHUTE_SPAN / 2, CHUTE_RIM - SKIRT, -CHUTE_SPAN / 2 + 1], size: [1, SKIRT, CHUTE_SPAN - 2] },
  { name: 'skirt_east', origin: [CHUTE_SPAN / 2 - 1, CHUTE_RIM - SKIRT, -CHUTE_SPAN / 2 + 1], size: [1, SKIRT, CHUTE_SPAN - 2] },
].map((cube) => ({ ...cube, bone: 'chute', paint: 'chute_light' }));

/** Las capas, una encima de otra. */
const chuteLayers = () => {
  let y = CHUTE_RIM;
  return CHUTE_LAYERS.map((layer, index) => {
    const cube = chuteLayer(layer, index, y);
    y += layer.height;
    return cube;
  });
};

/** Las cuatro cuerdas, de las esquinas de arriba de la caja al borde del paracaidas. */
const CORDS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
].map(([sx, sz], index) => ({
  name: `cord_${index}`,
  bone: 'chute',
  origin: [sx * (HALF - 1) - 0.5, CRATE, sz * (HALF - 1) - 0.5],
  size: [1, CHUTE_RIM - CRATE, 1],
  paint: 'strap',
}));

/** La caja: madera con su marco y la cruz, y dos cinchas que la abrazan por arriba. */
const CRATE_CUBES = [
  {
    name: 'crate',
    bone: 'crate',
    origin: [-HALF, 0, -HALF],
    size: [CRATE, CRATE, CRATE],
    paint: 'crate',
    stamps: [
      ...FACES_AROUND.map((face) => mark('drop_crate_face', face, CRATE_FACE, CRATE_COLORS, [0, 0])),
      mark('drop_crate_top', 'up', CRATE_FACE, CRATE_COLORS, [0, 0]),
    ],
  },
  { name: 'strap_x', bone: 'crate', origin: [-HALF - 0.5, CRATE, -1], size: [CRATE + 1, 1, 2], paint: 'strap' },
  { name: 'strap_z', bone: 'crate', origin: [-1, CRATE + 1, -HALF - 0.5], size: [2, 1, CRATE + 1], paint: 'strap' },
];

const supplyDrop = {
  detail: DETAIL,
  bones: [
    { name: 'crate', parent: 'root', pivot: [0, 0, 0] },
    { name: 'chute', parent: 'root', pivot: [0, CRATE, 0] },
  ],
  cubes: [...CRATE_CUBES, ...CORDS, ...chuteLayers(), ...CHUTE_SKIRT],
};

export const MODELS = { supply_drop: supplyDrop };
