/**
 * El escenario de una mitad de la escena de combate: una escena 3D propia, con la luz y el cielo del
 * tablero (el mismo sol cartoon, las nubes de voxels y el clima del dia), un suelo grande del terreno de
 * la unidad que se pierde en la niebla del horizonte, su decorado alrededor (no delante de la camara ni
 * donde esta la escuadra), al fondo el decorado de lo que tiene cerca en el mapa (los arboles del bosque
 * de al lado) y, si esta encima de un edificio, el edificio detras de ella.
 */
import * as THREE from 'three';
import type { Pos } from '../../../core/model';
import type { SquadGround } from '../../systems/battle/battleShots';
import type { BuildingLook } from '../../systems/board/boardScene';
import { Sky } from '../core/sky';
import { GROUND_FILL, SUN_DIRECTION, type Mood } from '../core/world';
import type { GlbLibrary } from '../pieces/glbModels';
import { newBuildingPiece } from '../pieces/buildingPiece';
import { instanced, tileNoise } from '../terrain/placed';
import { tileTop, variantFiles, type TerrainPiece } from '../terrain/pieces';

/** Donde pelea la unidad: su terreno, su edificio (si esta encima de uno) y los terrenos con decorado que tiene cerca. */
export interface BattleSetting {
  readonly terrain: TerrainPiece;
  readonly building: BuildingLook | null;
  readonly nearby: readonly TerrainPiece[];
}

/** El suelo: de lado a lado y de atras (z negativa) hasta delante de la camara (casillas). */
const GROUND = { minX: -14, maxX: 14, minZ: -18, maxZ: 9 } as const;
/** Lo que se aparta el decorado de la escuadra y de delante de la camara, y a partir de donde es fondo (el de lo cercano). */
const CLEAR = { aroundSquad: 1.6, front: 1.5, backdropFrom: -6 } as const;
/** Lo que lleva decorado: algo mas de la mitad de las casillas (con el `decorShare` del terreno, si lo tiene). */
const DECOR_SHARE = 0.55;
const DECOR_SCALE = 0.85;
/** El edificio de detras, mas grande que en el tablero (la escuadra son muchas figuras). */
const BUILDING_SCALE = 2.2;
const BUILDING_GAP = 1.4;
/**
 * La niebla, para que el borde del suelo se funda con el horizonte: empieza algo detras de la
 * escuadra, que la camara mira siempre desde unas 22 casillas (encuadra siempre lo mismo,
 * `FRAME_WIDTH`), asi que la escuadra se ve limpia y lo del fondo se pierde.
 */
const FOG = { near: 20, far: 42 } as const;

export class BattleStage {
  readonly scene = new THREE.Scene();
  private readonly sky: Sky;
  private readonly disposables: { dispose(): void }[] = [];

  /** `squad`: lo que ocupa una escuadra entera (de punta a punta por x, y de fondo por z), para no taparla. */
  constructor(
    private readonly library: GlbLibrary,
    setting: BattleSetting,
    mood: Mood,
    squad: SquadGround,
  ) {
    this.sky = new Sky(new THREE.Vector3(), SUN_DIRECTION.clone(), mood.look);
    this.scene.add(this.sky.object);
    this.scene.background = this.sky.horizon;
    this.scene.fog = new THREE.Fog(this.sky.horizon, FOG.near, FOG.far);
    this.addLights(mood);
    this.addGround(setting, squad);
    if (setting.building) this.addBuilding(setting.building, setting.terrain, squad.depth);
  }

  /** Lo alto del suelo del terreno de la unidad (donde se ponen las figuras). */
  static groundOf(setting: BattleSetting): number {
    return tileTop(setting.terrain.tile);
  }

  update(seconds: number, camera: THREE.Camera): void {
    this.sky.update(seconds, camera.position);
  }

  dispose(): void {
    for (const item of this.disposables) item.dispose();
  }

  private addLights(mood: Mood): void {
    const sun = new THREE.DirectionalLight(mood.sun, mood.sunIntensity);
    sun.position.copy(SUN_DIRECTION).multiplyScalar(30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 70 });
    sun.shadow.camera.updateProjectionMatrix();
    this.scene.add(sun, sun.target, new THREE.HemisphereLight(mood.sky, GROUND_FILL, mood.skyIntensity));
  }

  private addGround(setting: BattleSetting, squad: SquadGround): void {
    const top = BattleStage.groundOf(setting);
    const tiles: Pos[] = [];
    for (let x = GROUND.minX; x <= GROUND.maxX; x++) for (let z = GROUND.minZ; z <= GROUND.maxZ; z++) tiles.push({ x, y: z });
    this.placeEach(
      tiles,
      (tile) => pick(variantFiles(setting.terrain.tile), tile, 7),
      (tile) => at(tile, 0, 1, false),
    );
    const decorated = tiles.filter((tile) => this.hasDecor(tile, setting, squad));
    this.placeEach(
      decorated,
      (tile) => decorOf(tile, setting),
      (tile) => at(tile, top, DECOR_SCALE, true),
    );
  }

  /** Lleva decorado: lejos de la escuadra, no delante de la camara y, de las que quedan, algo mas de la mitad. */
  private hasDecor(tile: Pos, setting: BattleSetting, squad: SquadGround): boolean {
    const nearSquad = Math.abs(tile.x) < squad.width / 2 + CLEAR.aroundSquad && tile.y > -squad.depth / 2 - CLEAR.aroundSquad;
    if (nearSquad || tile.y > CLEAR.front) return false;
    if (!decorOf(tile, setting)) return false;
    const share = tile.y <= CLEAR.backdropFrom ? DECOR_SHARE : (setting.terrain.decorShare ?? DECOR_SHARE);
    return tileNoise(tile, 4) < share;
  }

  /** Pone el modelo que diga `fileOf` en cada casilla, una copia por modelo (instanciado). */
  private placeEach(tiles: readonly Pos[], fileOf: (tile: Pos) => string | null, placeOf: (tile: Pos) => THREE.Matrix4): void {
    const byFile = new Map<string, Pos[]>();
    for (const tile of tiles) {
      const file = fileOf(tile);
      if (file) byFile.set(file, [...(byFile.get(file) ?? []), tile]);
    }
    for (const [file, where] of byFile) {
      for (const { mesh } of instanced(this.library, file, where, where.map(placeOf))) {
        this.scene.add(mesh);
        this.disposables.push(mesh);
      }
    }
  }

  private addBuilding(look: BuildingLook, terrain: TerrainPiece, squadDepth: number): void {
    const ground = new THREE.Vector3(0, tileTop(terrain.tile), -squadDepth / 2 - BUILDING_GAP);
    const piece = newBuildingPiece(look, ground, this.library);
    piece.captureBadge.visible = false;
    piece.object.scale.setScalar(BUILDING_SCALE);
    piece.object.traverse((part) => (part.castShadow = part.receiveShadow = true));
    this.scene.add(piece.object);
  }
}

const pick = <T>(list: readonly T[], tile: Pos, salt: number): T => list[Math.floor(tileNoise(tile, salt) * list.length)]!;

/** El decorado de esa casilla: el de su terreno o, al fondo, el de lo que tiene cerca (null: ninguno). */
function decorOf(tile: Pos, setting: BattleSetting): string | null {
  const own = setting.terrain.decor ?? [];
  const backdrop = tile.y <= CLEAR.backdropFrom ? setting.nearby.flatMap((piece) => piece.decor ?? []) : [];
  const choices = [...own, ...backdrop];
  return choices.length ? pick(choices, tile, 11) : null;
}

/** Donde va una copia en esa casilla (x, y: el suelo), a esa altura y ese tamaño; el decorado, girado segun la casilla. */
function at(tile: Pos, height: number, scale: number, turned: boolean): THREE.Matrix4 {
  const turn = turned ? Math.floor(tileNoise(tile, 3) * 4) * (Math.PI / 2) : 0;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(tile.x, height, tile.y),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn),
    new THREE.Vector3(scale, scale, scale),
  );
}
