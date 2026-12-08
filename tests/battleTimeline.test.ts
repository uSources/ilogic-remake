import { describe, expect, it } from 'vitest';
import type { BattleBlow, BattleFighter, BattleScript, FighterSounds } from '../src/view3d/ports/battle';
import type { SoundName } from '../src/audio/sounds';
import type { FigureShape, Shot } from '../src/view3d/systems/battle/battleFire';
import { figuresOf } from '../src/view3d/systems/battle/battleScript';
import { HALF_VIEWS } from '../src/view3d/systems/battle/battleShots';
import { battleSteps, type BattleStepOf } from '../src/view3d/systems/battle/battleTimeline';
import { HalfCamera } from '../src/view3d/systems/battle/halfCamera';
import { soundOf, type BulletMoment, type ShotMoment, type VolleyMoments } from '../src/view3d/systems/battle/shotMoments';
import { WEAPONS } from '../src/view3d/systems/battle/weapons';

const TANK: FigureShape = {
  footprint: { ahead: 0.1, aside: 0, halfLength: 0.5, halfWidth: 0.43 },
  stature: { bottom: 0, top: 1 },
  muzzles: [
    { ahead: 0.6, aside: 0.11 },
    { ahead: 0.6, aside: -0.11 },
  ],
};
const SOLDIER: FigureShape = {
  footprint: { ahead: 0.21, aside: 0, halfLength: 0.5, halfWidth: 0.325 },
  stature: { bottom: 0, top: 1 },
  muzzles: [{ ahead: 0.69, aside: -0.19 }],
};

/** Los que salen: su arma y si vuelan (como en units.json). */
const FIGHTERS: Readonly<Record<string, { weapon: string; flies: boolean }>> = {
  Tank: { weapon: 'heavyCannon', flies: false },
  Soldier: { weapon: 'rifle', flies: false },
  Car: { weapon: 'machineGun', flies: false },
  Bomber: { weapon: 'bomb', flies: true },
};

/** Lo que suena de cualquiera (la escena solo lo toca: aqui no cuenta). */
const SOUNDS: FighterSounds = { enter: ['step_grass'], shot: 'shot_rifle', fall: 'unit_down_infantry' };

function fighterOf(unitType: string, life: number): BattleFighter {
  const { weapon, flies } = FIGHTERS[unitType] ?? { weapon: 'rifle', flies: false };
  const at = { x: 0, y: 0 };
  return { uid: 1, unitType, side: 'own', name: unitType, at, lifeBefore: life, figures: figuresOf(life), weapon, flies, sounds: SOUNDS };
}

function blowOf(from: BattleBlow['from'], lifeBefore: number, lifeAfter: number, critical: BattleBlow['critical'] = null): BattleBlow {
  const damage = lifeBefore - lifeAfter;
  return { from, damage, lifeBefore, lifeAfter, figuresAfter: figuresOf(lifeAfter), critical, hitSound: 'hit_infantry' };
}

/** Un tanque entero ataca a un soldado entero (le deja con 55) y el soldado responde con un critico. */
const SCRIPT: BattleScript = {
  left: fighterOf('Tank', 100),
  right: fighterOf('Soldier', 100),
  blows: [blowOf('left', 100, 55), blowOf('right', 100, 90, 'pincer')],
};
const STEPS = battleSteps(SCRIPT, { left: TANK, right: SOLDIER });
const volleys = STEPS.filter((step): step is BattleStepOf<'volley'> => step.kind === 'volley');
const reactions = STEPS.filter((step): step is BattleStepOf<'react'> => step.kind === 'react');

const volleysOf = (script: BattleScript, shapes = { left: TANK, right: SOLDIER }): BattleStepOf<'volley'>[] =>
  battleSteps(script, shapes).filter((step): step is BattleStepOf<'volley'> => step.kind === 'volley');

/** Cada momento de una bala de ese disparo, como lo busca el motor (al llegar, segun como acaba). */
const MOMENT_OF: Readonly<Record<BulletMoment, (moments: VolleyMoments, shot: Shot) => ShotMoment>> = {
  muzzle: (moments) => moments.muzzle,
  crossing: (moments) => moments.crossing,
  landing: (moments, shot) => moments.landing[shot.impact],
};

/** Lo que suena en ese momento a lo largo de toda la andanada, una vez por cada bala que se oye. */
const heardAt = (volley: BattleStepOf<'volley'>, moment: BulletMoment): SoundName[] =>
  volley.shots.flatMap((shot) => shot.bullets.flatMap((_, bullet) => soundOf(MOMENT_OF[moment](volley.moments, shot), shot, bullet) ?? []));

describe('la escena de combate: sus pasos', () => {
  it('se abre, cada golpe (se adelanta la camara de quien dispara, disparos, vuelve, llega, reaccionan), y se cierra', () => {
    expect(STEPS.map((step) => step.kind)).toEqual([
      'open',
      'wait',
      ...['lean', 'volley', 'lean', 'hit', 'react', 'wait'],
      ...['lean', 'volley', 'lean', 'hit', 'freeze', 'react', 'wait'],
      'wait',
      'close',
    ]);
  });

  it('la camara que se adelanta es la de quien dispara, y el golpe llega a la otra mitad', () => {
    const halves = STEPS.flatMap((step) => (step.kind === 'lean' || step.kind === 'hit' ? [`${step.kind}:${step.half}`] : []));
    expect(halves).toEqual(['lean:left', 'lean:left', 'hit:right', 'lean:right', 'lean:right', 'hit:left']);
  });

  it('solo un critico para la escena', () => {
    const calm = battleSteps({ ...SCRIPT, blows: [blowOf('left', 100, 55)] }, { left: TANK, right: SOLDIER });
    expect(calm.some((step) => step.kind === 'freeze')).toBe(false);
  });

  it('cada golpe dispara con las figuras que le quedan: el soldado responde con las 6 que aguantan', () => {
    expect(volleys.map((volley) => volley.shots.length)).toEqual([10, 6]);
    expect(volleys[0]!.shots[0]!.bullets).toHaveLength(2);
    expect(volleys[1]!.shots[0]!.bullets).toHaveLength(1);
  });

  it('cada lado dispara con su arma, a la altura de cada uno: el bombardero, desde arriba, y el soldado, hacia arriba', () => {
    expect(volleys.map((volley) => volley.weapon)).toEqual([WEAPONS.heavyCannon, WEAPONS.rifle]);
    expect(volleys.map((volley) => [volley.rise, volley.missesInAir])).toEqual([
      [0, false],
      [0, false],
    ]);
    const bombing = { ...SCRIPT, left: fighterOf('Bomber', 100) };
    const [drop, answer] = battleSteps(bombing, { left: TANK, right: SOLDIER }).filter(
      (step): step is BattleStepOf<'volley'> => step.kind === 'volley',
    );
    expect([drop!.weapon, drop!.rise, drop!.missesInAir]).toEqual([WEAPONS.bomb, -HALF_VIEWS.sky.altitude, false]);
    expect([answer!.rise, answer!.missesInAir]).toEqual([HALF_VIEWS.sky.altitude, true]);
  });

  it('en cada momento de la bala suena lo suyo: el disparo al salir y el golpe al llegar (un cañon no silba al cruzar)', () => {
    const [cannon, rifle] = volleys;
    expect(heardAt(cannon!, 'muzzle')).toEqual(['shot_rifle', 'shot_rifle']);
    expect(heardAt(cannon!, 'crossing')).toEqual([]);
    expect(heardAt(cannon!, 'landing')).toEqual(['hit_infantry']);
    expect(heardAt(rifle!, 'landing')).toEqual(['hit_infantry']);
  });

  it('lo que cae desde arriba silba al cruzar, una vez por disparo que se oye (aunque suelte dos)', () => {
    const [drop] = volleysOf({ ...SCRIPT, left: fighterOf('Bomber', 100) });
    expect(heardAt(drop!, 'muzzle')).toHaveLength(TANK.muzzles.length);
    expect(heardAt(drop!, 'crossing')).toEqual([WEAPONS.bomb.incoming]);
  });

  it('si falla, al llegar suena el fallo (lo que diga el guion), tambien una sola vez', () => {
    const [missed] = volleysOf({ ...SCRIPT, blows: [{ ...blowOf('left', 100, 100), hitSound: 'shot_miss' }] });
    expect(missed!.shots.every((shot) => shot.impact === 'miss')).toBe(true);
    expect(heardAt(missed!, 'landing')).toEqual(['shot_miss']);
  });

  it('con rafagas, al salir suena cada bala (ra-ta-ta por boca), pero el golpe, una vez por disparo que se oye', () => {
    const [strafing] = volleysOf({ ...SCRIPT, left: fighterOf('Car', 100) }, { left: TANK, right: SOLDIER });
    const bullets = TANK.muzzles.length * WEAPONS.machineGun.burst;
    expect(strafing!.shots[0]!.bullets).toHaveLength(bullets);
    expect(heardAt(strafing!, 'muzzle')).toHaveLength(bullets);
    expect(heardAt(strafing!, 'landing')).toEqual(['hit_infantry']);
  });

  it('con varias rondas, el golpe suena una vez por ronda, como el disparo de su primera figura', () => {
    const [rounds] = volleysOf(
      { ...SCRIPT, left: fighterOf('Soldier', 20), blows: [blowOf('left', 100, 40)] },
      { left: SOLDIER, right: SOLDIER },
    );
    expect(new Set(rounds!.shots.map((shot) => shot.round)).size).toBe(3);
    expect(heardAt(rounds!, 'muzzle')).toHaveLength(3);
    expect(heardAt(rounds!, 'landing')).toEqual(['hit_infantry', 'hit_infantry', 'hit_infantry']);
  });

  it('con ametralladora, rafagas: tres balas por boca', () => {
    const strafing = battleSteps({ ...SCRIPT, left: fighterOf('Car', 100) }, { left: SOLDIER, right: SOLDIER });
    const volley = strafing.find((step): step is BattleStepOf<'volley'> => step.kind === 'volley');
    expect(volley!.shots[0]!.bullets).toHaveLength(WEAPONS.machineGun.burst);
  });

  it('y reaccionan las que pierden vida: caen 4 soldados y se sacude 1; del tanque (de 100 a 90), cae el ultimo', () => {
    expect(reactions.map((step) => step.reactions)).toEqual([
      { falling: [6, 7, 8, 9], flinching: [5] },
      { falling: [9], flinching: [] },
    ]);
  });
});

describe('la escena de combate: la camara de cada mitad', () => {
  /** Una camara de la mitad izquierda, tras `seconds` y lo que se le pida antes. */
  function cameraAfter(seconds: number, before: (camera: HalfCamera) => void = () => undefined): HalfCamera {
    const camera = new HalfCamera('left', 1, HALF_VIEWS.ground);
    before(camera);
    camera.update(seconds);
    return camera;
  }

  it('se acerca despacio mientras dura la escena', () => {
    expect(cameraAfter(5).pose.distance).toBeLessThan(cameraAfter(0).pose.distance);
  });

  it('se adelanta hacia el enemigo mientras su escuadra dispara y luego vuelve', () => {
    const leaning = cameraAfter(1, (camera) => camera.leanTowardEnemy(true));
    expect(leaning.pose.target.x).toBeGreaterThan(cameraAfter(1).pose.target.x);
    leaning.leanTowardEnemy(false);
    leaning.update(1);
    expect(leaning.pose.target.x).toBeCloseTo(cameraAfter(2).pose.target.x);
  });

  it('al recibir se acerca de golpe y se le pasa; solo con un critico tiembla', () => {
    const calm = cameraAfter(0.05);
    const hit = cameraAfter(0.05, (camera) => camera.takeHit(false));
    const critical = cameraAfter(0.05, (camera) => camera.takeHit(true));
    expect(hit.pose.distance).toBeLessThan(calm.pose.distance);
    expect(hit.pose.target).toEqual(calm.pose.target);
    expect(critical.pose.target).not.toEqual(calm.pose.target);
    hit.update(3);
    expect(hit.pose.distance).toBeCloseTo(cameraAfter(3.05).pose.distance);
  });
});
