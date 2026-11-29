import { describe, expect, it } from 'vitest';
import { newUnit } from '@core/measure';
import type { GameEventOf } from '@core/model';
import { seededRng } from '@core/util/random';
import type { PieceLookup, ShownPiece } from '../src/view3d/ports/stage';
import { battleScriptOf, figuresOf, wantsBattle, type BattleLookup } from '../src/view3d/systems/battle/battleScript';
import { stepsOf, type DayLookup } from '../src/view3d/systems/events/eventSteps';
import type { BattleScenes, BattleStyle } from '../src/settings';
import { blendPose, closeupPose } from '../src/view3d/systems/battle/closeup';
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
const BATTLE: BattleLookup = { sideOf: (team) => (team === PLAYER ? 'own' : 'enemy'), nameOf: (unitType) => unitType };
const dayWith = (battleScenes: BattleScenes, battleStyle: BattleStyle = 'split'): DayLookup => ({
  viewer: PLAYER,
  incomeSpots: () => [],
  battleScenes,
  battleStyle,
  battle: BATTLE,
});

describe('la escena de combate: el guion', () => {
  it('una figura por cada 10 de vida (o lo que quede)', () => {
    expect([100, 95, 24, 10, 1, 0].map(figuresOf)).toEqual([10, 10, 3, 1, 1, 0]);
  });

  it('el atacante a la izquierda, quien recibe a la derecha, y los golpes: el ataque y el contraataque', () => {
    const event = attackEvent();
    const script = battleScriptOf(event, SHOOTER, BATTLE);
    expect(script.left).toMatchObject({ uid: SHOOTER, unitType: 'Tank', side: 'own', lifeBefore: event.combat.attackerLife });
    expect(script.right).toMatchObject({ uid: TARGET, unitType: 'Soldier', side: 'enemy', at: event.at });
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
    expect(battleScriptOf(attackEvent({ counter: 0 }), SHOOTER, BATTLE).blows).toHaveLength(1);
    const killed = battleScriptOf(attackEvent({ killed: true, damage: 100 }), SHOOTER, BATTLE);
    expect(killed.blows).toHaveLength(1);
    expect(killed.blows[0]!.figuresAfter).toBe(0);
    const event = attackEvent();
    const critical = battleScriptOf({ ...event, combat: { ...event.combat, critical: 'pincer' } }, SHOOTER, BATTLE);
    expect(critical.blows[0]!.critical).toBe(true);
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

describe('la escena de combate de cerca', () => {
  it('con «De cerca», el ataque de siempre entre la camara que se acerca y la que vuelve', () => {
    const steps = stepsOf(attackEvent(), BOTH_SEEN, dayWith('always', 'closeup'));
    expect(steps[0]).toEqual({ kind: 'closeup', attacker: SHOOTER, target: TARGET });
    expect(steps.at(-1)).toEqual({ kind: 'closeupEnd' });
    const inner = steps.flatMap((step) => (step.kind === 'together' ? step.steps : [step])).map((step) => step.kind);
    expect(inner).toContain('projectile');
  });

  it('la camara mira al punto medio, de lado: la direccion del atacante al blanco es su derecha', () => {
    const pose = closeupPose({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    expect(pose.target.x).toBeCloseTo(0.5);
    // De lado a una linea a lo largo de x: la camara se pone en z (yaw 0 = delante, sin girar).
    expect(Math.abs(pose.yaw)).toBeCloseTo(0);
    expect(closeupPose({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }).yaw).toBeCloseTo(-Math.PI / 2);
  });

  it('pasa de una pose a otra por el giro corto', () => {
    const from = { target: { x: 0, y: 0, z: 0 }, distance: 10, yaw: 3, pitch: 1 };
    const to = { target: { x: 2, y: 0, z: 2 }, distance: 4, yaw: -3, pitch: 0.3 };
    const half = blendPose(from, to, 0.5);
    expect(half.distance).toBe(7);
    expect(half.target.x).toBe(1);
    expect(Math.abs(half.yaw)).toBeGreaterThan(3);
  });
});
