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
 * Lo que hay de una escuadra a la otra (casillas: para lo que sube o baja lo que va recto entre alturas
 * distintas) y las vueltas que da lo que culebrea.
 */
const LEG = { span: 10, wiggles: 2 };

/** Lo que se suma a sus angulos lo que apunta: la linea hasta su objetivo, que sube `rise`. */
const aimOf = (flight: Flight, rise: number): number => (flight.aims ? Math.atan2(rise, LEG.span) : 0);

/** Un paso de `length` hacia `toward` (1: +x) con ese angulo sobre el suelo. */
const stepOf = (toward: number, angle: number, length: number): Point3 => ({
  x: toward * Math.cos(angle) * length,
  y: Math.sin(angle) * length,
  z: 0,
});

/** Un tramo de ese vuelo hacia `toward`, con ese angulo (el de salida o el de llegada). */
const legStep = (flight: Flight, toward: number, angle: number, rise: number): Point3 =>
  stepOf(toward, angle + aimOf(flight, rise), flight.reach);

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
    velocity: legStep(flight, facing, flight.launch, rise),
    pull: down(flight.bend),
    wobble: weapon.wobble,
    accelerates: weapon.accelerates,
  };
}

/** Hacia donde va la bala al llegar a una figura de la escuadra que mira hacia `facing` (viene de su enemigo). */
export const arrivalHeading = ({ flight }: Weapon, facing: 1 | -1, rise: number): Point3 =>
  stepOf(-facing, flight.arrival + aimOf(flight, rise), 1);

/**
 * La bala que llega a `to` desde fuera del cuadro, del lado del enemigo: la de salida al reves, que
 * acaba yendo hacia `arrivalHeading` (`to - paso·(1 - t) - doblez·(1 - t)²`, escrito desde el principio).
 */
export function incomingLeg(weapon: Weapon, to: Point3, facing: 1 | -1, rise: number): FlightLeg {
  const { flight } = weapon;
  const step = legStep(flight, -facing, flight.arrival, rise);
  const { bend } = flight;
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
