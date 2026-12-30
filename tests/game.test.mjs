// 게임 규칙 테스트:  node --test tests
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, S, SAFE_START, NUMBER_OF_MONSTERS } from '../web/game.js';

const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const none = { left: false, right: false, up: false, attack: false };
const keys = (k) => ({ ...none, ...k });

test('시작할 때 바리 옆 땅에는 몬스터가 없다', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const g = createGame(seeded(seed));
    assert.equal(g.mob.length, NUMBER_OF_MONSTERS);
    for (const m of g.mob) {
      if (m.y === g.bari.y) assert.ok(Math.abs(m.x - g.bari.x) >= SAFE_START, `seed ${seed}: x=${m.x}`);
    }
  }
});

test('오른쪽으로 걸으면 바리와 화면이 함께 움직인다', () => {
  const g = createGame(seeded(1));
  for (let i = 0; i < 5; i++) g.step(keys({ right: true }));
  assert.equal(g.bari.x, 620);
  assert.equal(g.map.sx, 300);
  assert.equal(g.bari.direction, 0);
});

test('발판 아래에서 점프하면 위층에 올라간다', () => {
  const g = createGame(seeded(1));
  g.mob.forEach((m) => { m.y = 2; m.x = 1500; }); // 방해 없이 이동만 본다
  for (let i = 0; i < 5; i++) g.step(keys({ right: true })); // x=620, 발판 320~700 아래
  g.step(keys({ up: true }));
  for (let i = 0; i < 20; i++) g.step(none);
  assert.equal(g.bari.y, 1);
  assert.equal(g.map.sy, 580 - 175);
});

test('발판 끝에서 걸어 나가면 아래로 떨어진다', () => {
  const g = createGame(seeded(1));
  g.mob.forEach((m) => { m.y = 2; m.x = 1500; });
  g.bari.x = 690; g.bari.y = 1; g.map.sy = 405;
  g.step(keys({ right: true }));
  for (let i = 0; i < 10; i++) g.step(none);
  assert.equal(g.bari.y, 0);
  assert.equal(g.map.sy, 580);
});

test('공격을 끊어 치면 몬스터를 쓰러뜨리고 경험치를 얻는다', () => {
  const g = createGame(seeded(7));
  const m = g.mob[0];
  g.mob.slice(1).forEach((o) => { o.y = 2; o.x = 1500; });
  m.y = 0; m.x = g.bari.x + 60; m.direction = 8;
  for (let t = 0; t < 400 && m.state !== S.Dead; t++) {
    const tap = g.bari.state === S.Stop || g.bari.state === S.Move;
    g.step(keys({ attack: tap }));
  }
  assert.equal(m.state, S.Dead);
  assert.equal(g.bari.exp, 20);
});

test('가만히 있으면 결국 쓰러지고 게임 오버가 된다', () => {
  const g = createGame(seeded(3));
  g.mob.forEach((m) => { m.y = 0; m.x = g.bari.x + 30; });
  let t = 0;
  while (!g.result && t < 20000) { g.step(none); t++; }
  assert.equal(g.result, 'over');
});

test('몬스터를 모두 쓰러뜨리면 클리어', () => {
  const g = createGame(seeded(5));
  g.mob.forEach((m) => { m.state = S.Dead; });
  g.step(none);
  assert.equal(g.result, 'clear');
});
