/**
 * [CAMBIO] La caja de suministros que cae en paracaidas con el refuerzo de un sector (el modo frente):
 * baja meciendose desde lo alto hasta la casilla, frena al llegar, el paracaidas se pliega y la caja se
 * abre (encoge y se va) para que salga la unidad. El modelo es de Ashfox
 * (tools/art/ashfox/models/props.mjs), con el hueso `chute` (lo que se pliega). Sin el modelo no pone nada.
 */
import type * as THREE from 'three';
import type { FxHost } from './fx';

/** El modelo, dentro de assets/models. */
export const SUPPLY_DROP_FILE = 'props/supply_drop';

/** Lo que necesita: donde ponerse, el reloj y una copia del modelo (null: no hay). */
export interface SupplyDropHost extends FxHost {
  supplyDropModel(): THREE.Group | null;
  /** El polvo que levanta al tocar el suelo. */
  dust(at: THREE.Vector3): void;
}

/** Desde cuantas casillas por encima del suelo cae, y en cuanto tiempo. */
const DROP_HEIGHT = 4;
const FALL_SECONDS = 1.3;
/** Lo que se mece al caer (radianes) y cuantas veces. */
const SWAY = 0.18;
const SWAYS = 2;
/** El paracaidas plegandose y la caja abriendose. */
const FOLD_SECONDS = 0.35;
const OPEN_SECONDS = 0.25;
/** Lo que se aplasta la caja al tocar el suelo (por uno). */
const SQUASH = 0.15;

/** Frena al final: rapido arriba y despacio al llegar. */
const easeOut = (progress: number): number => 1 - (1 - progress) ** 2;

/** Cae meciendose desde lo alto hasta `ground`. */
async function fall(host: FxHost, drop: THREE.Group, ground: THREE.Vector3): Promise<void> {
  await host.animate(FALL_SECONDS, (progress) => {
    drop.position.copy(ground);
    drop.position.y += DROP_HEIGHT * (1 - easeOut(progress));
    drop.rotation.z = Math.sin(progress * Math.PI * 2 * SWAYS) * SWAY * (1 - progress);
  });
  drop.rotation.z = 0;
}

/** El paracaidas se pliega (se aplasta y cae a un lado) y la caja se aplasta un poco y vuelve. */
async function fold(host: FxHost, drop: THREE.Group): Promise<void> {
  const chute = drop.getObjectByName('chute');
  await host.animate(FOLD_SECONDS, (progress) => {
    if (chute) {
      chute.scale.set(1 + progress * 0.3, Math.max(0.05, 1 - progress), 1 + progress * 0.3);
      chute.rotation.z = progress * 0.6;
    }
    drop.scale.set(1, 1 - Math.sin(progress * Math.PI) * SQUASH, 1);
  });
}

/** La caja se abre: encoge hasta desaparecer (la unidad sale en su sitio). */
async function open(host: FxHost, drop: THREE.Group): Promise<void> {
  await host.animate(OPEN_SECONDS, (progress) => drop.scale.setScalar(1 - progress));
}

/** La caja cae en `ground` (un punto del suelo) y se abre. */
export async function supplyDrop(host: SupplyDropHost, ground: THREE.Vector3): Promise<void> {
  const drop = host.supplyDropModel();
  if (!drop) return;
  drop.position.copy(ground).setY(ground.y + DROP_HEIGHT);
  host.layer.add(drop);
  await fall(host, drop, ground);
  host.dust(ground);
  await fold(host, drop);
  await open(host, drop);
  host.layer.remove(drop);
}
