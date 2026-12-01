import { describe, expect, it } from 'vitest';
import { newUnit } from '@core/measure';
import type { GameEventOf } from '@core/model';
import { seededRng } from '@core/util/random';
import { samePos } from '@core/geom';
import type { BattleScript } from '../src/view3d/ports/battle';
import type { PieceLookup, ShownPiece } from '../src/view3d/ports/stage';
import { battleScriptOf, figuresOf, FULL_SQUAD, wantsBattle, type BattleLookup } from '../src/view3d/systems/battle/battleScript';
import { stepsOf, type DayLookup } from '../src/view3d/systems/events/eventSteps';
import type { BattleScenes } from '../src/settings';
import { splitLayout } from '../src/view3d/engine/battle/splitComposite';
import {
  enteringAt,
  entranceSeconds,
  facingOf,
  FRAME_WIDTH,
  fullSquadGround,
  HALF_VIEWS,
  halfPose,
  halfViewOf,
  riseBetween,
  squadEntrance,
  squadSlots,
  squadWidth,
} from '../src/view3d/systems/battle/battleShots';
import type { FigureShape } from '../src/view3d/systems/battle/battleFire';
import { blankState, diceFrom, ENEMY, fight, PLAYER, unitTypeNamed } from './helpers';

const SHOOTER = 1;
const TARGET = 2;

/** Un ataque de un tanque azul a un soldado rojo, con el resultado que se le diga. */
function attackEvent(result: Partial<GameEventOf<'attack'>> = {}): GameEventOf<'attack'> {
  const s = blankState();
  const attacker = newUnit(s, unitTypeNamed('Tank'), PLAYER, { x: 5, y: 5 });
  const defender = newUnit(s, unitTypeNamed('Soldier'), ENEMY, { x: 6, y: 5 });
  const event = fight(s, attacker, defender, diceFrom(seededRng(1)));
  return { ...event, attacker: SHOOTER, target: TARGET, damage: 45, killed: false, counter: 12, attackerKilled: false, ...result };
}

const piece = (isVisible: boolean): ShownPiece => ({ unitType: 'Tank', motion: 'drive', isVisible });
const lookupOf = (visible: Record<number, boolean>): PieceLookup => ({
  pieceOf: (uid) => (uid in visible ? piece(visible[uid]!) : null),
  shotDistance: () => 1,
});
const BOTH_SEEN = lookupOf({ [SHOOTER]: true, [TARGET]: true });
/** Donde esta el tanque que dispara, en el tablero (el suceso no lo dice). */
const SHOOTER_TILE = { x: 5, y: 5 };
const BATTLE: BattleLookup = {
  sideOf: (team) => (team === PLAYER ? 'own' : 'enemy'),
  nameOf: (unitType) => unitType,
  weaponOf: (unitType) => (unitType === 'Tank' ? 'heavyCannon' : 'rifle'),
  motionOf: (unitType) => (unitType === 'Tank' ? 'drive' : 'march'),
  // El soldado esta en la arena; el tanque, en el barro.
  surfaceAt: (pos) => (samePos(pos, SHOOTER_TILE) ? 'mud' : 'sand'),
  tileOf: (uid) => (uid === SHOOTER ? SHOOTER_TILE : null),
};
const dayWith = (battleScenes: BattleScenes, battle = BATTLE): DayLookup => ({
  viewer: PLAYER,
  incomeSpots: () => [],
  battleScenes,
  battle,
});

/** El guion de ese ataque (que lo tiene: el tanque esta en el tablero). */
function scriptOf(event: GameEventOf<'attack'>): BattleScript {
  const script = battleScriptOf(event, SHOOTER, BATTLE);
  if (!script) throw new Error('el ataque no tiene guion');
  return script;
}

describe('la escena de combate: el guion', () => {
  it('una figura por cada 10 de vida (o lo que quede)', () => {
    expect([100, 95, 24, 10, 1, 0].map(figuresOf)).toEqual([10, 10, 3, 1, 1, 0]);
  });

  it('el atacante a la izquierda, quien recibe a la derecha, y los golpes: el ataque y el contraataque', () => {
    const event = attackEvent();
    const script = scriptOf(event);
    expect(script.left).toMatchObject({
      uid: SHOOTER,
      unitType: 'Tank',
      side: 'own',
      at: SHOOTER_TILE,
      lifeBefore: event.combat.attackerLife,
    });
    expect(script.right).toMatchObject({ uid: TARGET, unitType: 'Soldier', side: 'enemy', at: event.at });
    expect([script.left.weapon, script.right.weapon]).toEqual(['heavyCannon', 'rifle']);
    expect([script.left.flies, script.right.flies]).toEqual([false, false]);
    expect(script.blows.map((blow) => blow.from)).toEqual(['left', 'right']);
    const [attack, counter] = script.blows;
    expect(attack).toMatchObject({
      damage: 45,
      lifeAfter: event.combat.defenderLife - 45,
      figuresAfter: figuresOf(event.combat.defenderLife - 45),
    });
    expect(counter).toMatchObject({ damage: 12, lifeBefore: event.combat.attackerLife });
  });

  it('sin contraataque (o si cae), un solo golpe; y dice si fue critico', () => {
    expect(scriptOf(attackEvent({ counter: 0 })).blows).toHaveLength(1);
    const killed = scriptOf(attackEvent({ killed: true, damage: 100 }));
    expect(killed.blows).toHaveLength(1);
    expect(killed.blows[0]!.figuresAfter).toBe(0);
    const event = attackEvent();
    const critical = scriptOf({ ...event, combat: { ...event.combat, critical: 'pincer' } });
    expect(critical.blows[0]!.critical).toBe('pincer');
  });

  it('trae lo que suena: al entrar, por el suelo de su casilla; su disparo y su caida; y en cada golpe, segun a quien le da', () => {
    const { left, right, blows } = scriptOf(attackEvent());
    expect(left.sounds).toEqual({ enter: ['step_tracks', 'step_mud'], shot: 'shot_cannon_heavy', fall: 'explosion' });
    expect(right.sounds).toEqual({ enter: ['step_sand'], shot: 'shot_rifle', fall: 'unit_down_infantry' });
    expect(blows.map((blow) => blow.hitSound)).toEqual(['hit_infantry', 'hit_armor']);
    expect(scriptOf(attackEvent({ damage: 0 })).blows[0]!.hitSound).toBe('shot_miss');
  });

  it('sin saber donde esta el atacante no hay guion: el ataque se ve en el tablero', () => {
    const lost = { ...BATTLE, tileOf: () => null };
    expect(battleScriptOf(attackEvent(), SHOOTER, lost)).toBeNull();
    const steps = stepsOf(attackEvent(), BOTH_SEEN, dayWith('always', lost));
    expect(steps.map((step) => step.kind)).not.toContain('battle');
  });
});

describe('la escena de combate: cuando sale', () => {
  it('con «Siempre», en todo ataque en el que se ven las dos; con «Mis ataques», solo en los de quien mira; con «Nunca», no', () => {
    const mine = attackEvent();
    const theirs = attackEvent({ actor: ENEMY });
    expect(wantsBattle(mine, 'always', PLAYER, BOTH_SEEN)).toBe(true);
    expect(wantsBattle(theirs, 'always', PLAYER, BOTH_SEEN)).toBe(true);
    expect(wantsBattle(theirs, 'mine', PLAYER, BOTH_SEEN)).toBe(false);
    expect(wantsBattle(mine, 'mine', PLAYER, BOTH_SEEN)).toBe(true);
    expect(wantsBattle(mine, 'never', PLAYER, BOTH_SEEN)).toBe(false);
  });

  it('no sale si una de las dos no se ve (no se delata) o no se sabe quien dispara', () => {
    expect(wantsBattle(attackEvent(), 'always', PLAYER, lookupOf({ [SHOOTER]: false, [TARGET]: true }))).toBe(false);
    expect(wantsBattle(attackEvent({ attacker: null }), 'always', PLAYER, BOTH_SEEN)).toBe(false);
  });

  it('con escena, el ataque es la escena y luego, en el tablero, la vida que baja (sin disparos); sin ella, los disparos de siempre', () => {
    const event = attackEvent({ killed: true, counter: 0 });
    const withScene = stepsOf(event, BOTH_SEEN, dayWith('always'));
    expect(withScene[0]).toMatchObject({ kind: 'battle' });
    const kinds = withScene.flatMap((step) => (step.kind === 'together' ? step.steps : [step])).map((step) => step.kind);
    expect(kinds).toContain('lifeLoss');
    expect(kinds).toContain('fall');
    expect(kinds).not.toContain('projectile');
    const plain = stepsOf(event, BOTH_SEEN, dayWith('never')).flatMap((step) => (step.kind === 'together' ? step.steps : [step]));
    expect(plain.map((step) => step.kind)).toContain('projectile');
    expect(plain.map((step) => step.kind)).not.toContain('battle');
  });
});

/** Una figura cualquiera (en lo que mide): su caja, centrada, y la boca del arma delante. */
const SHAPE: FigureShape = {
  footprint: { ahead: 0, aside: 0, halfLength: 0.5, halfWidth: 0.4 },
  stature: { bottom: 0, top: 1 },
  muzzles: [{ ahead: 0.5, aside: 0 }],
};

describe('la escena de combate: como se filma', () => {
  it('la escuadra va en dos filas al tresbolillo, cada figura en su carril; la primera, la mas cerca de la camara', () => {
    const slots = squadSlots(10, SHAPE, 1);
    expect(slots).toHaveLength(10);
    slots.slice(1).forEach((slot, index) => expect(slot.z).toBeLessThan(slots[index]!.z));
    expect(new Set(slots.map((slot) => slot.x)).size).toBe(2);
    expect(slots[0]!.x).toBeGreaterThan(slots[1]!.x);
    expect(slots[2]!.x).toBe(slots[0]!.x);
    // La de la derecha mira al otro lado: la misma escuadra, de espejo.
    squadSlots(10, SHAPE, -1).forEach((mirrored, index) => expect(mirrored.x + slots[index]!.x).toBeCloseTo(0));
    expect(squadSlots(1, SHAPE, 1)).toEqual([{ x: 0, z: 0 }]);
  });

  it('al abrirse la escena, cada figura entra por su carril desde detras y acaba en su sitio', () => {
    for (const facing of [1, -1] as const) {
      const slots = squadSlots(10, SHAPE, facing);
      const entrances = squadEntrance(slots, facing);
      entrances.forEach((entrance, index) => {
        expect(entrance.from.z).toBe(slots[index]!.z);
        expect(facing * (entrance.from.x - slots[index]!.x)).toBeLessThan(0);
        expect(enteringAt(slots[index]!, entrance, entranceSeconds(entrances))).toEqual({ at: slots[index], arrived: true });
      });
      expect(entrances[0]!.delay).toBe(0);
    }
  });

  it('y, mientras entran, ninguna pisa a otra (las de detras van siempre detras de las de al lado)', () => {
    const { halfLength, halfWidth } = SHAPE.footprint;
    const slots = squadSlots(10, SHAPE, 1);
    const entrances = squadEntrance(slots, 1);
    for (let elapsed = 0; elapsed <= entranceSeconds(entrances); elapsed += 0.01) {
      const places = slots.map((slot, index) => enteringAt(slot, entrances[index]!, elapsed).at);
      const touching = places.flatMap((place, index) =>
        places
          .slice(index + 1)
          .filter((other) => Math.abs(other.x - place.x) < 2 * halfLength && Math.abs(other.z - place.z) < 2 * halfWidth),
      );
      expect({ elapsed, touching }).toEqual({ elapsed, touching: [] });
    }
  });

  it('el ancho de la escuadra es el que ve la camara, de punta a punta, con lo que mide una figura', () => {
    expect(squadWidth(squadSlots(1, SHAPE, 1), 1, 1)).toBe(1);
    expect(squadWidth(squadSlots(10, SHAPE, 1), 1, 1)).toBeGreaterThan(squadWidth(squadSlots(4, SHAPE, 1), 1, 1));
    expect(squadWidth(squadSlots(10, SHAPE, -1), 1, -1)).toBeCloseTo(squadWidth(squadSlots(10, SHAPE, 1), 1, 1));
  });

  it('la camara encuadra siempre lo mismo, tenga la escuadra las figuras que tenga: si le quedan pocas, se ven pocas', () => {
    const framing = { progress: 0, lean: 0, punch: 0 };
    expect(halfPose('left', 0.5, HALF_VIEWS.ground, framing).distance).toBe(halfPose('left', 1.2, HALF_VIEWS.ground, framing).distance);
    expect(squadWidth(squadSlots(FULL_SQUAD, SHAPE, 1), 1, 1)).toBeLessThan(FRAME_WIDTH);
    // Entran desde el mismo sitio (el borde de lo que se ve) y el escenario deja el hueco de la escuadra entera.
    const entering = (count: number) => squadEntrance(squadSlots(count, SHAPE, 1), 1).map((entrance) => entrance.from.x);
    expect(entering(2)).toEqual(entering(FULL_SQUAD).slice(0, 2));
    expect(fullSquadGround(SHAPE, 1, 1).width).toBe(squadWidth(squadSlots(FULL_SQUAD, SHAPE, 1), 1, 1));
  });

  it('la camara mira en tres cuartos, desde delante y hacia donde mira su escuadra: cada mitad, de espejo', () => {
    const framing = { progress: 0, lean: 0, punch: 0 };
    const left = halfPose('left', 1, HALF_VIEWS.ground, framing);
    const right = halfPose('right', 1, HALF_VIEWS.ground, framing);
    expect(left.yaw).toBeGreaterThan(0.3);
    expect(right.yaw).toBeCloseTo(-left.yaw);
    expect(facingOf('left')).toBe(1);
    expect(facingOf('right')).toBe(-1);
  });

  it('se acerca con la escena y de golpe al recibir; al disparar se adelanta hacia el enemigo', () => {
    const at = (framing: Partial<{ progress: number; lean: number; punch: number }>) =>
      halfPose('left', 1, HALF_VIEWS.ground, { progress: 0, lean: 0, punch: 0, ...framing });
    expect(at({ progress: 1 }).distance).toBeLessThan(at({}).distance);
    expect(at({ punch: 1 }).distance).toBeLessThan(at({}).distance);
    expect(at({ lean: 1 }).target.x).toBeGreaterThan(at({}).target.x);
    expect(halfPose('right', 1, HALF_VIEWS.ground, { progress: 0, lean: 1, punch: 0 }).target.x).toBeLessThan(0);
  });

  it('a las que vuelan se las filma altas y desde abajo, con el cielo detras; a las de tierra, desde arriba', () => {
    const framing = { progress: 0, lean: 0, punch: 0 };
    const sky = halfPose('left', 1, halfViewOf(true), framing);
    const ground = halfPose('left', 1, halfViewOf(false), framing);
    expect(sky.pitch).toBeLessThan(0);
    expect(ground.pitch).toBeGreaterThan(0);
    expect(sky.target.y - ground.target.y).toBe(HALF_VIEWS.sky.altitude);
    expect(sky.distance).toBe(ground.distance);
  });

  it('lo que va de tierra a un avion sube lo que este vuela, y al reves baja; y lo que falla a un avion, revienta en el aire', () => {
    const [ground, sky] = [halfViewOf(false), halfViewOf(true)];
    expect(riseBetween(ground, sky)).toBe(HALF_VIEWS.sky.altitude);
    expect(riseBetween(sky, ground)).toBe(-HALF_VIEWS.sky.altitude);
    expect(riseBetween(ground, ground)).toBe(0);
    expect([ground.inAir, sky.inAir]).toEqual([false, true]);
  });
});

describe('la escena de combate: el corte en diagonal', () => {
  it('apaisada, cada mitad pinta hasta pasado el centro (lo que se corre el corte, la raya y el filo)', () => {
    const layout = splitLayout(1280, 800, 1);
    expect(layout.portrait).toBe(false);
    expect(layout.slant).toBeCloseTo(40);
    expect(layout.views.left.x).toBe(0);
    expect(layout.views.left.x + layout.views.left.w).toBeGreaterThan(640 + layout.slant);
    expect(layout.views.right.x).toBeLessThan(640 - layout.slant);
    expect(layout.views.right.x + layout.views.right.w).toBe(1280);
  });

  it('de pie, el atacante arriba y quien recibe abajo; con mas pixeles por punto, la raya mas ancha', () => {
    const layout = splitLayout(390, 844, 2);
    expect(layout.portrait).toBe(true);
    expect(layout.views.left.y + layout.views.left.h).toBe(844);
    expect(layout.views.right.y).toBe(0);
    expect(layout.gap).toBe(2 * splitLayout(390, 844, 1).gap);
  });
});
