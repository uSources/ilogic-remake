/**
 * La pantalla partida de la escena de combate: cada mitad se pinta aparte (en su textura, con su camara)
 * y luego se juntan en la pantalla con un corte en diagonal: entre las dos, una raya oscura con el filo
 * del color de cada bando (azul lo tuyo, rojo lo enemigo). Apaisada, de lado a lado (el atacante a la
 * izquierda); de pie, de arriba abajo (el atacante arriba). Se abre desde el corte hacia fuera.
 */
import * as THREE from 'three';
import type { BattleHalf } from '../../ports/battle';

/** Lo que se inclina el corte: lo que se corre de punta a punta, por pixel de largo. */
const SLANT = 0.05;
/** La raya de en medio (media, en pixeles CSS) y el filo de color de cada lado. */
const GAP = 12;
const EDGE = 5;
const GAP_COLOR = 0x0e1118;

/** Un rectangulo de la pantalla en pixeles de dibujo (y desde abajo, como en WebGL). */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Como se parte una pantalla de `width` x `height` pixeles de dibujo: de pie o no, y lo que pinta cada mitad. */
export interface SplitLayout {
  readonly portrait: boolean;
  /** Lo que se corre el corte de punta a punta (a cada lado del centro), la raya y el filo, en pixeles de dibujo. */
  readonly slant: number;
  readonly gap: number;
  readonly edge: number;
  readonly views: Record<BattleHalf, Rect>;
}

export function splitLayout(width: number, height: number, pixelRatio: number): SplitLayout {
  const portrait = width < height;
  const along = portrait ? width : height;
  const slant = SLANT * along;
  const gap = GAP * pixelRatio;
  const edge = EDGE * pixelRatio;
  const reach = Math.ceil(slant + gap + edge);
  if (!portrait) {
    const middle = Math.round(width / 2);
    return {
      portrait,
      slant,
      gap,
      edge,
      views: {
        left: { x: 0, y: 0, w: middle + reach, h: height },
        right: { x: middle - reach, y: 0, w: width - middle + reach, h: height },
      },
    };
  }
  const middle = Math.round(height / 2);
  return {
    portrait,
    slant,
    gap,
    edge,
    views: { left: { x: 0, y: middle - reach, w: width, h: height - middle + reach }, right: { x: 0, y: 0, w: width, h: middle + reach } },
  };
}

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** Que se ve en cada pixel: la mitad de la izquierda (o de arriba), su filo, la raya, el otro filo o la otra mitad. */
const FRAGMENT = /* glsl */ `
uniform sampler2D uLeft;
uniform sampler2D uRight;
uniform vec2 uSize;
uniform float uSlant;
uniform float uGap;
uniform float uEdge;
uniform float uOpening;
uniform bool uPortrait;
uniform vec3 uLeftEdge;
uniform vec3 uRightEdge;
uniform vec3 uGapColor;
varying vec2 vUv;
void main() {
  vec2 p = vUv * uSize;
  float d;
  float reach;
  if (uPortrait) {
    d = uSize.y * 0.5 + uSlant * (2.0 * p.x / uSize.x - 1.0) - p.y;
    reach = uSize.y * 0.5 + uSlant;
  } else {
    d = p.x - (uSize.x * 0.5 + uSlant * (2.0 * p.y / uSize.y - 1.0));
    reach = uSize.x * 0.5 + uSlant;
  }
  if (abs(d) > uOpening * reach) discard;
  vec4 color;
  if (d < -uGap - uEdge) color = texture2D(uLeft, vUv);
  else if (d < -uGap) color = vec4(uLeftEdge, 1.0);
  else if (d <= uGap) color = vec4(uGapColor, 1.0);
  else if (d <= uGap + uEdge) color = vec4(uRightEdge, 1.0);
  else color = texture2D(uRight, vUv);
  gl_FragColor = color;
  #include <colorspace_fragment>
}`;

export class SplitComposite {
  private readonly targets: Record<BattleHalf, THREE.WebGLRenderTarget>;
  private readonly material: THREE.ShaderMaterial;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.Camera();
  private readonly size = new THREE.Vector2();
  /** El reparto de la pantalla, que solo cambia al cambiar su tamaño. */
  private layout: SplitLayout | null = null;
  private layoutRatio = 0;

  constructor() {
    const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.targets = { left: target(), right: target() };
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uLeft: { value: this.targets.left.texture },
        uRight: { value: this.targets.right.texture },
        uSize: { value: new THREE.Vector2() },
        uSlant: { value: 0 },
        uGap: { value: 0 },
        uEdge: { value: 0 },
        uOpening: { value: 0 },
        uPortrait: { value: false },
        uLeftEdge: { value: new THREE.Color() },
        uRightEdge: { value: new THREE.Color() },
        uGapColor: { value: new THREE.Color(GAP_COLOR) },
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  /** Como se parte ahora la pantalla del `renderer` (y deja las texturas a su tamaño). */
  layoutFor(renderer: THREE.WebGLRenderer): SplitLayout {
    renderer.getDrawingBufferSize(this.size);
    const ratio = renderer.getPixelRatio();
    const target = this.targets.left;
    if (this.layout && target.width === this.size.x && target.height === this.size.y && this.layoutRatio === ratio) return this.layout;
    for (const half of Object.values(this.targets)) half.setSize(this.size.x, this.size.y);
    this.layoutRatio = ratio;
    this.layout = splitLayout(this.size.x, this.size.y, ratio);
    return this.layout;
  }

  /** Pinta una mitad en su textura, en su sitio de la pantalla. */
  drawHalf(renderer: THREE.WebGLRenderer, half: BattleHalf, view: Rect, scene: THREE.Scene, camera: THREE.Camera): void {
    const target = this.targets[half];
    target.viewport.set(view.x, view.y, view.w, view.h);
    target.scissorTest = false;
    renderer.setRenderTarget(target);
    renderer.setClearColor(GAP_COLOR, 1);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
  }

  /** Junta las dos mitades en la pantalla, abiertas `opening` (0 a 1), con el filo de cada una de su color. */
  compose(renderer: THREE.WebGLRenderer, layout: SplitLayout, opening: number, edges: Record<BattleHalf, number>): void {
    const uniforms = this.material.uniforms;
    (uniforms.uSize!.value as THREE.Vector2).copy(this.size);
    uniforms.uSlant!.value = layout.slant;
    uniforms.uGap!.value = layout.gap;
    uniforms.uEdge!.value = layout.edge;
    uniforms.uOpening!.value = opening;
    uniforms.uPortrait!.value = layout.portrait;
    (uniforms.uLeftEdge!.value as THREE.Color).setHex(edges.left);
    (uniforms.uRightEdge!.value as THREE.Color).setHex(edges.right);
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(this.scene, this.camera);
    renderer.autoClear = autoClear;
  }
}
