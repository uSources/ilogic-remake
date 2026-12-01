/**
 * Como se mueven las figuras de la escena de combate: entran a su sitio (por su carril:
 * systems/battle/battleShots.ts), retroceden al disparar, se sacuden si las tocan y aguantan, y caen.
 * Cada movimiento es por lo que mide la figura, y vuelve a su sitio (`home`).
 */
import * as THREE from 'three';
import type { BattleSounds } from '../../ports/battle';
import { enteringAt, entranceSeconds, smoothStep, squadEntrance } from '../../systems/battle/battleShots';
import { explosion } from '../fx/explosion';
import { fxOf, type Figure, type Side } from './battleSide';
import type { SceneTime } from './sceneTimer';

/** El retroceso al disparar (por lo que mide la figura), en segundos. */
const RECOIL = { size: 0.1, out: 0.06, back: 0.22 };
/** La sacudida: lo que va hacia atras, lo que se inclina, lo que dura y lo que se apaga al volver (que no rebote igual de fuerte). */
const FLINCH = { size: 0.14, tilt: 0.25, seconds: 0.3, damping: 0.3 };
/** Una figura que cae (por lo que mide): salta hacia atras, se tumba casi del todo y se hunde, con su explosion. */
const FALL = { seconds: 0.75, back: 0.35, hop: 0.2, sink: 0.5, tilt: 0.9, blastUp: 0.4, blast: 0.55 };

/** Hacia atras de una figura (lejos del enemigo), esa distancia. */
const backFrom = (side: Side, distance: number): THREE.Vector3 => new THREE.Vector3(-side.facing * distance, 0, 0);

/**
 * Las figuras de un lado entran a su sitio por su carril, con su motor o sus pasos: andan (o ruedan)
 * mientras van y, al llegar cada una, se quedan en reposo.
 */
export async function march(time: SceneTime, side: Side, sounds: BattleSounds): Promise<void> {
  const entrances = squadEntrance(
    side.figures.map(({ home }) => home),
    side.facing,
  );
  const seconds = entranceSeconds(entrances);
  const placeAll = (elapsed: number) =>
    side.figures.forEach((figure, index) => {
      const entrance = entrances[index];
      if (!entrance) return;
      const { at, arrived } = enteringAt(figure.home, entrance, elapsed);
      figure.model.object.position.set(at.x, 0, at.z);
      figure.model.glb?.play(arrived ? 'idle' : 'drive');
    });
  placeAll(0);
  side.fighter.sounds.enter.forEach((sound) => sounds.play(sound));
  await time.animate(seconds, (progress) => placeAll(progress * seconds));
}

/** Al disparar, la figura retrocede un poco y vuelve. */
export async function recoil(time: SceneTime, side: Side, figure: Figure): Promise<void> {
  const { object } = figure.model;
  const back = backFrom(side, RECOIL.size * side.height);
  await time.animate(RECOIL.out, (progress) => object.position.copy(figure.home).addScaledVector(back, progress));
  await time.animate(RECOIL.back, (progress) => object.position.copy(figure.home).addScaledVector(back, 1 - smoothStep(progress)));
}

/** Una figura tocada que aguanta se sacude hacia atras y vuelve. */
export async function flinch(time: SceneTime, side: Side, figure: Figure): Promise<void> {
  const { object } = figure.model;
  const back = backFrom(side, FLINCH.size * side.height);
  await time.animate(FLINCH.seconds, (progress) => {
    const push = Math.sin(progress * Math.PI) * (1 - progress * FLINCH.damping);
    object.position.copy(figure.home).addScaledVector(back, push);
    object.rotation.x = -FLINCH.tilt * push;
  });
  object.rotation.x = 0;
}

/** Una figura cae: salta un poco hacia atras, se tumba y se hunde, con una explosion. */
export async function fall(time: SceneTime, side: Side, figure: Figure, sounds: BattleSounds): Promise<void> {
  figure.alive = false;
  const { object } = figure.model;
  const { home } = figure;
  sounds.play(side.fighter.sounds.fall);
  time.loose(explosion(fxOf(time, side), home.clone().setY(FALL.blastUp * side.height), home.clone().setY(side.floor), FALL.blast));
  await time.animate(FALL.seconds, (progress) => {
    object.position.x = home.x - side.facing * FALL.back * side.height * smoothStep(progress);
    object.position.y = (Math.sin(progress * Math.PI) * FALL.hop - progress * progress * FALL.sink) * side.height;
    object.rotation.x = -smoothStep(progress) * (Math.PI / 2) * FALL.tilt;
  });
  object.visible = false;
}
