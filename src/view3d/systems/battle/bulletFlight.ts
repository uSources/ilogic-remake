/**
 * Por donde vuela cada disparo de la escena de combate (puro, sin three.js). En cada mitad, un tramo:
 * el que sale de su boca hasta fuera del cuadro y el que llega desde fuera hasta su objetivo, rectos,
 * en arco alto o cayendo, segun el arma (weapons.ts). Cada tramo es una parabola en el espacio de la
 * escuadra de esa mitad (x hacia el enemigo, por `facing`; y arriba; z hacia la camara) y ninguno se
 * aparta en z: la bala va por el carril de su figura (battleShots.ts) y no cruza a nadie. Lo vuela
 * engine/battle/bullets.ts.
 */
import type { Flight, Weapon } from './weapons';

/** Un punto (o una direccion) en el espacio de una escuadra. */
export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Un tramo: a lo largo de el (de 0 a 1) la bala esta en `start + velocity·t + pull·t²` (sin `pull`,
 * recto), y culebrea `wobble` de arriba abajo; si `accelerates`, sale despacio y acelera.
 */
export interface FlightLeg {
  readonly start: Point3;
  readonly velocity: Point3;
  readonly pull: Point3;
  readonly wobble: number;
  readonly accelerates: boolean;
}

/** Un punto (o una direccion) que se reescribe: el de una bala que vuela, sin crear uno nuevo en cada fotograma. */
export interface MovingPoint {
  x: number;
  y: number;
  z: number;
}

/** Donde va la bala en un momento de su tramo y hacia donde (sin normalizar: lo que avanza). */
export interface FlightPoint {
  readonly at: MovingPoint;
  readonly heading: MovingPoint;
}

/** Un `FlightPoint` para ir reescribiendo con `legAt` mientras vuela la bala. */
export const newFlightPoint = (): FlightPoint => ({ at: { x: 0, y: 0, z: 0 }, heading: { x: 0, y: 0, z: 0 } });

/** Los tres ejes, para recorrerlos. */
const AXES = ['x', 'y', 'z'] as const;

/**
 * Los tramos: lo largos que son (casillas: hasta fuera del cuadro; los de arco y los que caen, mas,
 * que salen por arriba o por abajo), lo que se dobla hacia abajo el arco (por lo largo), lo que hay de
 * una escuadra a la otra (para lo que sube o baja un disparo recto entre alturas distintas), lo que
 * cae un disparo recto por el camino (radianes: sale algo hacia arriba y llega algo hacia abajo; asi
 * el que falla da en el suelo en vez de ir rozandolo) y las vueltas que da al culebrear.
 */
const LEG = { length: { direct: 9, lob: 12, drop: 12 }, bend: 0.25, span: 10, sag: 0.03, wiggles: 2 } as const;
/** Las bombas caen casi rectas: algo hacia delante al soltarse y algo menos al llegar (radianes bajo el suelo). */
const DROP = { release: 1.3, impact: 1.45 };

/** El angulo (sobre el suelo) con el que sale de su boca, segun como va y lo que sube hasta su objetivo. */
function launchAngle(flight: Flight, rise: number): number {
  switch (flight.kind) {
    case 'direct':
      return Math.atan2(rise, LEG.span) + LEG.sag;
    case 'lob':
      return flight.launch;
    case 'drop':
      return -DROP.release;
    default:
      return flight satisfies never;
  }
}

/** El angulo (sobre el suelo) con el que llega a su objetivo. */
function arrivalAngle(flight: Flight, rise: number): number {
  switch (flight.kind) {
    case 'direct':
      return Math.atan2(rise, LEG.span) - LEG.sag;
    case 'lob':
      return -flight.descent;
    case 'drop':
      return -DROP.impact;
    default:
      return flight satisfies never;
  }
}

/** Un paso de `length` hacia `toward` (1: +x) con ese angulo sobre el suelo. */
const stepOf = (toward: number, angle: number, length: number): Point3 => ({
  x: toward * Math.cos(angle) * length,
  y: Math.sin(angle) * length,
  z: 0,
});

/** Lo que se dobla hacia abajo un tramo de ese arma (solo el arco). */
const bendOf = (flight: Flight): number => (flight.kind === 'lob' ? LEG.bend * LEG.length.lob : 0);

const down = (amount: number): Point3 => ({ x: 0, y: -amount, z: 0 });

/**
 * La bala que sale de su boca (`muzzle`) hacia el enemigo de la escuadra que mira hacia `facing`,
 * hasta fuera del cuadro; `rise`: lo que sube hasta su objetivo (de una escuadra en tierra a una que
 * vuela, positivo).
 */
export function outgoingLeg(weapon: Weapon, muzzle: Point3, facing: 1 | -1, rise: number): FlightLeg {
  const { flight } = weapon;
  return {
    start: muzzle,
    velocity: stepOf(facing, launchAngle(flight, rise), LEG.length[flight.kind]),
    pull: down(bendOf(flight)),
    wobble: weapon.wobble,
    accelerates: weapon.accelerates,
  };
}

/** Hacia donde va la bala al llegar a una figura de la escuadra que mira hacia `facing` (viene de su enemigo). */
export const arrivalHeading = (weapon: Weapon, facing: 1 | -1, rise: number): Point3 =>
  stepOf(-facing, arrivalAngle(weapon.flight, rise), 1);

/**
 * La bala que llega a `to` desde fuera del cuadro, del lado del enemigo: la de salida al reves, que
 * acaba yendo hacia `arrivalHeading` (`to - paso·(1 - t) - doblez·(1 - t)²`, escrito desde el principio).
 */
export function incomingLeg(weapon: Weapon, to: Point3, facing: 1 | -1, rise: number): FlightLeg {
  const { flight } = weapon;
  const step = stepOf(-facing, arrivalAngle(flight, rise), LEG.length[flight.kind]);
  const bend = bendOf(flight);
  return {
    start: { x: to.x - step.x, y: to.y - step.y - bend, z: to.z },
    velocity: { x: step.x, y: step.y + 2 * bend, z: 0 },
    pull: down(bend),
    wobble: weapon.wobble,
    accelerates: false,
  };
}

/**
 * Donde va la bala cuando ha hecho `progress` (de 0 a 1) del tramo, y hacia donde: lo escribe en
 * `into` y lo devuelve. Al volar, el mismo `into` en cada fotograma (`newFlightPoint`); sin el, uno nuevo.
 */
export function legAt(leg: FlightLeg, progress: number, into: FlightPoint = newFlightPoint()): FlightPoint {
  const time = leg.accelerates ? progress * progress : progress;
  const { start, velocity, pull } = leg;
  for (const axis of AXES) {
    into.at[axis] = start[axis] + velocity[axis] * time + pull[axis] * time * time;
    into.heading[axis] = velocity[axis] + 2 * pull[axis] * time;
  }
  into.at.y += leg.wobble * Math.sin(time * Math.PI * 2 * LEG.wiggles) * Math.sin(time * Math.PI);
  return into;
}
