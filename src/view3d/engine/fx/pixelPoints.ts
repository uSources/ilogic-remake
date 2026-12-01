/**
 * Muchas particulas cuadradas (pixeles de juguete) en una sola llamada de dibujo: copos, polvo,
 * motas. Cada una tiene su sitio, su tamaño (en casillas: de cerca se ve mas grande) y su opacidad,
 * que se cambian cada fotograma desde fuera; aqui solo se dibujan.
 */
import * as THREE from 'three';

const VERTEX = /* glsl */ `
attribute float aAlpha;
attribute float aSize;
attribute vec3 aColor;
uniform float uScale;
uniform float uNearest;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewPosition;
  gl_PointSize = aSize * uScale / max(-viewPosition.z, uNearest);
  vAlpha = aAlpha;
  vColor = aColor;
}
`;

/**
 * Con `uGlow`, la particula se apaga hacia el borde en tres anillos (un halo redondo de pixel, no un
 * cuadrado); sin el, es un cuadrado lleno.
 */
const FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uGlow;
varying float vAlpha;
varying vec3 vColor;
void main() {
  float ring = floor(length(gl_PointCoord - 0.5) * 6.0) / 3.0;
  float falloff = mix(1.0, 1.0 - ring, uGlow);
  if (falloff <= 0.0) discard;
  gl_FragColor = vec4(uColor * vColor, uOpacity * vAlpha * falloff);
  #include <colorspace_fragment>
}
`;

/** Sin tope de cerca: solo evita dividir por cero. */
const NO_NEAREST = 0.01;

export class PixelPoints {
  readonly object: THREE.Points;
  readonly positions: Float32Array;
  readonly alphas: Float32Array;
  readonly sizes: Float32Array;
  /** El color de cada una (por el de todas, `setLook`); sin tocar, blanco. */
  readonly colors: Float32Array;
  private readonly material: THREE.ShaderMaterial;

  /**
   * `nearest`: a menos de esa distancia de la camara (casillas) ya no crecen. Sin el, una particula que
   * pasa pegada a la camara (la nieve, con la camara baja) tapa media pantalla.
   */
  constructor(
    readonly count: number,
    nearest = NO_NEAREST,
  ) {
    this.positions = new Float32Array(count * 3);
    this.alphas = new Float32Array(count);
    this.sizes = new Float32Array(count);
    this.colors = new Float32Array(count * 3).fill(1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uColor: { value: new THREE.Color() },
        uOpacity: { value: 1 },
        uScale: { value: 1 },
        uNearest: { value: nearest },
        uGlow: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
    });
    this.object = new THREE.Points(geometry, this.material);
    // Las particulas se mueven por todo el mapa: su caja de recorte nunca se calcula bien.
    this.object.frustumCulled = false;
  }

  setLook(color: THREE.ColorRepresentation, opacity: number): void {
    (this.material.uniforms.uColor!.value as THREE.Color).set(color);
    this.material.uniforms.uOpacity!.value = opacity;
  }

  /** Que brillen: suman su luz a lo de detras en vez de taparlo y se apagan hacia el borde (las luciernagas). */
  glow(): void {
    this.material.blending = THREE.AdditiveBlending;
    this.material.uniforms.uGlow!.value = 1;
  }

  /** Suelta lo que tiene en la tarjeta grafica (las que duran lo que una escena). */
  dispose(): void {
    this.object.geometry.dispose();
    this.material.dispose();
  }

  /** Pasa de casillas a pixeles de pantalla segun la ventana y la camara (al cambiar de tamaño). */
  setScale(viewportHeight: number, camera: THREE.PerspectiveCamera): void {
    this.material.uniforms.uScale!.value = viewportHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }

  /** Avisa de que se han cambiado sitios, opacidades o tamaños. */
  commit(): void {
    const attributes = this.object.geometry.attributes;
    attributes.position!.needsUpdate = true;
    attributes.aAlpha!.needsUpdate = true;
    attributes.aSize!.needsUpdate = true;
    attributes.aColor!.needsUpdate = true;
  }
}
