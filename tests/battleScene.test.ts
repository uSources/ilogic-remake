import { describe, expect, it } from 'vitest';
import { newUnit } from '@core/measure';
import type { GameEventOf } from '@core/model';
import { seededRng } from '@core/util/random';
import type { PieceLookup, ShownPiece } from '../src/view3d/ports/stage';
import { battleScriptOf, figuresOf, wantsBattle, type BattleLookup } from '../src/view3d/systems/battle/battleScript';
import { stepsOf, type DayLookup } from '../src/view3d/systems/events/eventSteps';
import type { BattleScenes } from '../src/settings';
import { cameraSide, halfPose, inFrontOf, squadSlots } from '../src/view3d/systems/battle/battleShots';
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
const dayWith = (battleScenes: BattleScenes): DayLookup => ({ viewer: PLAYER, incomeSpots: () => [], battleScenes, battle: BATTLE });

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

describe('la escena de combate: como se filma en el tablero', () => {
  const own = { x: 0, y: 0, z: 0 };
  const enemy = { x: 1, y: 0, z: 0 };
  const TO_CAMERA = { x: 0, z: 1 };

  it('la escuadra cabe en su casilla, mirando al enemigo, en dos filas a lo largo de la linea del ataque', () => {
    const slots = squadSlots(10, own, enemy, TO_CAMERA);
    expect(slots).toHaveLength(10);
    for (const slot of slots) {
      expect(Math.abs(slot.x)).toBeLessThan(0.5);
      expect(Math.abs(slot.z)).toBeLessThan(0.5);
      expect(slot.heading).toBeCloseTo(Math.PI / 2);
    }
    // La primera fila, la mas cerca de la camara (las que caen, de la ultima).
    expect(slots[0]!.z).toBeGreaterThan(slots[4]!.z);
    expect(slots[4]!.z).toBeGreaterThan(slots[8]!.z);
    expect(squadSlots(3, own, enemy, TO_CAMERA).map((slot) => slot.z)).toEqual([0, 0, 0]);
    // Una fila, echada hacia atras (lejos del enemigo, que esta en +x).
    const row = squadSlots(3, own, enemy, TO_CAMERA).map((slot) => slot.x);
    expect(row[1]).toBeLessThan(0);
    expect(row[2]! - row[1]!).toBeCloseTo(row[1]! - row[0]!);
  });

  it('las dos camaras miran de lado a la linea del ataque (a la derecha, del atacante a quien recibe), cada una a su escuadra', () => {
    const line = { attacker: own, target: enemy };
    const framing = { closeness: 0, lean: 0, punch: 0, pitch: 0.2, otherSide: false };
    const left = halfPose(own, enemy, line, framing);
    const right = halfPose(enemy, own, line, framing);
    expect(left.yaw).toBeCloseTo(0);
    expect(right.yaw).toBeCloseTo(0);
    expect(left.target.x).toBeLessThan(0.5);
    expect(right.target.x).toBeGreaterThan(0.5);
    expect(halfPose(own, enemy, line, { ...framing, otherSide: true }).yaw).toBeCloseTo(Math.PI);
    // La camara de siempre, a la izquierda del ataque (+z si va hacia +x); desde el otro lado, a la derecha.
    expect(cameraSide(line, false)).toEqual({ x: -0, z: 1 });
    expect(cameraSide(line, true).z).toBe(-1);
    expect(inFrontOf(own, line, false).z).toBeGreaterThan(0);
  });

  it('se acerca con la escena y de golpe al recibir; al disparar mira hacia el enemigo', () => {
    const line = { attacker: own, target: enemy };
    const far = halfPose(own, enemy, line, { closeness: 0, lean: 0, punch: 0, pitch: 0.2, otherSide: false });
    const near = halfPose(own, enemy, line, { closeness: 1, lean: 0, punch: 0, pitch: 0.2, otherSide: false });
    const hit = halfPose(own, enemy, line, { closeness: 1, lean: 0, punch: 1, pitch: 0.2, otherSide: false });
    const leaning = halfPose(own, enemy, line, { closeness: 1, lean: 1, punch: 0, pitch: 0.2, otherSide: false });
    expect(near.distance).toBeLessThan(far.distance);
    expect(hit.distance).toBeLessThan(near.distance);
    expect(leaning.target.x).toBeGreaterThan(near.target.x);
  });
});
