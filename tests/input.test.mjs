import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, S, RIGHT } from '../web/game.js';
import { Input } from '../web/input.js';

const quiet = () => { const g = createGame(() => 0.99); for (const m of g.mob) m.x = 1600; return g; };
const tap = (i, k) => { i.press(k); i.release(k); };

test('한 프레임보다 짧게 눌러도 공격한다', () => {
  const g = quiet(), i = new Input();
  i.step(g); tap(i, 'attack'); i.step(g);
  assert.equal(g.bari.state, S.Combo1);
});

test('한 번 누르면 한 번만 공격한다', () => {
  const g = quiet(), i = new Input(), seen = new Set();
  tap(i, 'attack');
  for (let n = 0; n < 40; n++) { i.step(g); seen.add(g.bari.state); }
  assert.ok(seen.has(S.Combo1)); assert.ok(!seen.has(S.Combo2)); assert.equal(g.bari.state, S.Stop);
});

test('공격 중에 한 번 더 누르면 연속 공격이 나온다', () => {
  for (const wait of [1, 2, 3, 4, 5]) {
    const g = quiet(), i = new Input(), seen = new Set();
    tap(i, 'attack');
    for (let n = 0; n < 12; n++) { if (n === wait) tap(i, 'attack'); i.step(g); seen.add(g.bari.state); }
    assert.ok(seen.has(S.Combo2), `${wait}프레임 뒤`);
  }
});

test('걸으면서 눌러도 점프와 공격이 나간다', () => {
  for (const [k, state] of [['up', S.Jump], ['attack', S.Combo1]]) {
    const g = quiet(), i = new Input();
    i.press('right'); i.step(g); i.step(g);
    assert.equal(g.bari.state, S.Move); assert.equal(g.bari.direction, RIGHT);
    i.press(k); i.step(g);
    assert.equal(g.bari.state, state);
  }
});

test('꾹 누르고 있으면 원작처럼 걷기가 먼저다', () => {
  const g = quiet(), i = new Input(), x = g.bari.x;
  i.press('attack'); for (let n = 0; n < 40; n++) i.step(g);
  i.press('right'); for (let n = 0; n < 60; n++) i.step(g);
  assert.ok(g.bari.x > x);
});

test('오래된 입력은 잊는다', () => {
  const g = quiet(), i = new Input();
  g.bari.changeState(S.Stun); tap(i, 'attack');
  for (let n = 0; n < 30; n++) { i.step(g); assert.notEqual(g.bari.state, S.Combo1); }
});
