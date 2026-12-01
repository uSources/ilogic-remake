/**
 * El tiempo de la escena de combate, que se puede saltar: sus animaciones van con el reloj del mundo
 * y, al cortarla (saltada o acabada), las que quedaban dejan de mover nada y cortan lo que venia
 * detras (`Skipped`), para que no toquen la escena siguiente.
 */
import type { World } from '../core/world';

/** Lo que corta lo que quedaba de una escena saltada (o acabada). */
class Skipped extends Error {}

/** Un fallo que es solo que la escena se ha cortado no es nada; otro, sigue. */
export const ignoreSkipped = (error: unknown): void => {
  if (!(error instanceof Skipped)) throw error;
};

/** Lo que piden las partes de la escena para moverse: animar, esperar y soltar algo que va por su cuenta. */
export interface SceneTime {
  /** Una animacion de esa duracion; si la escena se corta antes, deja de moverse y corta lo que venia detras. */
  animate(seconds: number, step: (progress: number) => void): Promise<void>;
  wait(seconds: number): Promise<void>;
  /** Algo que va por su cuenta (no se espera): si la escena se corta, se corta sin mas. */
  loose(task: Promise<unknown>): void;
}

export class SceneTimer implements SceneTime {
  /** La escena que se ve ahora: cuenta una mas al cortarla, y lo que quede de las de antes se corta. */
  private scene = 0;

  constructor(private readonly world: Pick<World, 'animate'>) {}

  /** Corta lo que quedaba de la escena de ahora (se ha saltado o ha acabado). */
  cut(): void {
    this.scene++;
  }

  async animate(seconds: number, step: (progress: number) => void): Promise<void> {
    const scene = this.scene;
    await this.world.animate(seconds, (progress) => {
      if (this.scene === scene) step(progress);
    });
    if (this.scene !== scene) throw new Skipped('escena cortada');
  }

  wait(seconds: number): Promise<void> {
    return this.animate(seconds, () => undefined);
  }

  loose(task: Promise<unknown>): void {
    task.catch(ignoreSkipped);
  }
}
