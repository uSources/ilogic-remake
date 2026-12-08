/**
 * [CAMBIO] Las fronteras de los sectores (escaramuza de frente) pintadas en el propio suelo: el shader
 * de las casillas y del relieve mira de que sector es su casilla y las de alrededor, y donde da a
 * otro sector pinta una banda por dentro, del color de quien tiene el suyo (apagado si esta cortado;
 * gris si es de nadie). Las dos bandas de una frontera se tocan en el lado de las casillas, y como es
 * el suelo el que se pinta, la linea sigue el relieve sin cortes, tambien por las laderas.
 * Se ve como si se proyectara desde arriba: las caras que miran de frente a la frontera (la pared de
 * un escalon justo en el lado) no se pintan. Que sector es de quien lo dice
 * systems/board/sectorBorders.ts; aqui solo se pinta.
 */
import * as THREE from 'three';
import type { OwnerSide } from '../../../ui/sides';
import type { SectorView } from '../../systems/board/sectorBorders';
import { CAPTURE_COLOR } from '../pieces/sidePaint';
import { glslFloat } from './surface';

/** Lo ancho de cada banda (casillas); las dos de una frontera, juntas, el doble. */
const BAND_WIDTH = 0.07;
/** Lo que brilla la banda por si sola, para que se lea tambien en la cara en sombra. */
const BAND_GLOW = 0.35;
/** Gris de lo que no es de nadie: se lee sobre la hierba, la arena y la nieve sin parecer de un bando. */
const NEUTRAL_GREY = '#9ea4ad';
const BAND_COLORS: Readonly<Record<OwnerSide, string>> = { ...CAPTURE_COLOR, neutral: NEUTRAL_GREY };
/** Lo que queda del color en un sector cortado (sin suministro): el mismo bando, apagado. */
const CUT_OFF_SHADE = 0.45;
/** En el alfa de la textura va el sector mas uno: 0 es ninguno, y caben 255. */
const NO_SECTOR = 0;

const VERTEX_HEAD = /* glsl */ `
varying vec3 vSectorWorld;
varying vec3 vSectorNormal;
`;

const VERTEX_WORLD = /* glsl */ `
mat4 sectorModel = modelMatrix;
#ifdef USE_INSTANCING
sectorModel = modelMatrix * instanceMatrix;
#endif
vSectorWorld = (sectorModel * vec4(transformed, 1.0)).xyz;
vSectorNormal = normalize(mat3(sectorModel) * objectNormal);
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D uSectors;
uniform vec2 uSectorSize;
varying vec3 vSectorWorld;
varying vec3 vSectorNormal;

vec4 sectorAt(vec2 tile) {
  if (any(lessThan(tile, vec2(0.0))) || any(greaterThanEqual(tile, uSectorSize))) return vec4(0.0);
  return texture2D(uSectors, (tile + 0.5) / uSectorSize);
}

/** Si la casilla de al lado (hacia dir) es de otro sector. */
bool otherSector(vec2 tile, vec2 dir, float sector) {
  float there = sectorAt(tile + dir).a;
  return there > 0.0 && abs(there - sector) > 0.001;
}

/** 1 dentro de la banda (a menos de su ancho del lado) y 0 fuera, con el borde suavizado en soft. */
float band(float toSide, float soft) {
  return 1.0 - smoothstep(${glslFloat(BAND_WIDTH)} - soft, ${glslFloat(BAND_WIDTH)} + soft, toSide);
}

/** Cuanto de este punto es banda: hacia cada lado que da a otro sector, y en las esquinas hacia dentro. */
float sectorBand(vec2 tile, vec2 inTile, float sector, vec2 facing, float soft) {
  float mask = 0.0;
  vec2 sides[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
  for (int i = 0; i < 4; i++) {
    vec2 dir = sides[i];
    // La cara que mira de frente a ese lado (la pared de un escalon en el lado) no se pinta.
    if (abs(dot(facing, dir)) > 0.5 || !otherSector(tile, dir, sector)) continue;
    mask = max(mask, band(0.5 - dot(inTile, dir), soft));
  }
  vec2 corners[4] = vec2[4](vec2(1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0), vec2(-1.0, -1.0));
  for (int i = 0; i < 4; i++) {
    vec2 corner = corners[i];
    if (!otherSector(tile, corner, sector)) continue;
    mask = max(mask, min(band(0.5 - inTile.x * corner.x, soft), band(0.5 - inTile.y * corner.y, soft)));
  }
  return mask;
}
`;

const FRAGMENT_PAINT = /* glsl */ `
vec3 sectorBandColor = vec3(0.0);
float sectorMask = 0.0;
{
  // Un poco hacia dentro de la cara, para que la de un lado de casilla sea de la casilla que la tiene.
  vec2 point = vSectorWorld.xz - vSectorNormal.xz * 0.001;
  // Fuera de las ramas: las derivadas solo valen donde todos los pixeles vecinos pasan por el mismo sitio.
  float soft = max(fwidth(point.x), fwidth(point.y));
  vec2 tile = floor(point + 0.5);
  vec4 here = sectorAt(tile);
  if (here.a > 0.0) {
    sectorMask = sectorBand(tile, point - tile, here.a, vSectorNormal.xz, soft);
    sectorBandColor = here.rgb;
  }
}
diffuseColor.rgb = mix(diffuseColor.rgb, sectorBandColor, sectorMask);
`;

const FRAGMENT_GLOW = /* glsl */ `
totalEmissiveRadiance += sectorBandColor * sectorMask * ${glslFloat(BAND_GLOW)};
`;

function bandColor(look: SectorView['looks'][number]): THREE.Color {
  const color = new THREE.Color(BAND_COLORS[look.owner]);
  return look.cutOff ? color.multiplyScalar(CUT_OFF_SHADE) : color;
}

/** Las fronteras en el suelo de un tablero: una textura con el sector y el color de cada casilla. */
export class SectorPaint {
  private readonly texture: THREE.DataTexture;
  private readonly uniforms: { uSectors: THREE.IUniform<THREE.Texture>; uSectorSize: THREE.IUniform<THREE.Vector2> };
  private readonly painted = new Map<THREE.Material, THREE.Material>();

  constructor(width: number, height: number) {
    this.texture = new THREE.DataTexture(new Uint8Array(width * height * 4), width, height, THREE.RGBAFormat);
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.needsUpdate = true;
    this.uniforms = { uSectors: { value: this.texture }, uSectorSize: { value: new THREE.Vector2(width, height) } };
  }

  /**
   * Una copia de `material` que pinta las fronteras (una por material: las mallas que lo compartian
   * siguen compartiendo la copia). Sin tocar el original, que usan otras piezas.
   */
  paintedOf(material: THREE.Material): THREE.Material {
    const known = this.painted.get(material);
    if (known) return known;
    const painted = material.clone();
    const baseKey = material.customProgramCacheKey();
    painted.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_WORLD}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_PAINT}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAGMENT_GLOW}`);
    };
    painted.customProgramCacheKey = () => `ilogic-sectors-${baseKey}`;
    this.painted.set(material, painted);
    return painted;
  }

  /** Pinta estos sectores (null: ninguno). */
  show(view: SectorView | null): void {
    const data = this.texture.image.data as Uint8Array;
    data.fill(NO_SECTOR);
    const colors = view?.looks.map(bandColor) ?? [];
    for (const { pos, value: sector } of view?.tiles.cells() ?? []) {
      if (sector === null) continue;
      const color = colors[sector]!;
      data.set(
        [...color.toArray().map((channel) => Math.round(channel * 255)), sector + 1],
        (pos.y * this.texture.image.width + pos.x) * 4,
      );
    }
    this.texture.needsUpdate = true;
  }
}
