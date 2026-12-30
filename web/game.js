// 바리공주의 전설: 게임 규칙.
// original/PrincessBari 의 Bari, Monster, Map, Control 을 그대로 옮겼다. 화면, 소리, 입력은 web.js 가 맡는다.
// 원작은 한 번의 Input() → AI() → Render() 뒤 Sleep(40)을 했으므로, 여기서도 step() 한 번이 40ms 한 프레임이다.

export const TICK_MS = 40;
export const NUMBER_OF_MONSTERS = 20;
export const NEEDED_EXP_FOR_LEVEL_UP = 100;
export const SAFE_START = 250; // 시작할 때 바리 좌우로 몬스터가 없는 거리
export const RIGHT = 0;
export const LEFT = 8;
export const S = { Stop: 0, Move: 1, Stun: 2, Dead: 3, Combo1: 4, Combo2: 5, Jump: 6, Fall: 7 };

// [올라갈 수 있는 땅의 높이(층), 시작 x, 끝 x]
export const FOOTHOLD = [
  [1, 320, 700],
  [1, 880, 1280],
  [1, 1400, 1610],
  [2, 1200, 1600],
  [2, 460, 1040],
];

class Character {
  constructor() {
    this.x = 0; this.y = 0; this.mhp = 100; this.hp = 100; this.att = 0;
    this.state = S.Move; this.direction = RIGHT; this.index = 0;
    this.numberOfSprite = [0, 0, 0, 0, 0, 0, 0, 0];
  }
  get sprites() { return this.numberOfSprite[this.state] || 0; }
  hpMinus(n) { this.hp -= n; }
  changeState(s) { if (this.state !== s) { this.state = s; this.index = 0; } }
  increaseIndex() { this.index++; if (this.index >= this.numberOfSprite[this.state]) this.index = 0; }
  changeDirection(d) { this.direction = d; }
  changeX(n) { this.x += n; if (this.x < 320) this.x = 320; if (this.x > 1600) this.x = 1600; }
  changeY(n) { this.y += n; } // 화면 좌표가 아니라 몇 층인지
  turnAround() { this.direction ? this.changeDirection(RIGHT) : this.changeDirection(LEFT); }
}

class Bari extends Character {
  constructor() {
    super();
    this.x = 520; this.y = 0; this.mhp = 100; this.hp = this.mhp; this.att = 10;
    this.level = 1; this.exp = 0; this.state = S.Move; this.direction = RIGHT;
    // Stop, Move, Stun, Dead, Combo1, Combo2, Jump, (Fall: 1장)
    this.numberOfSprite = [4, 6, 3, 1, 5, 8, 2, 0];
  }
  expUp(n) {
    this.exp += n;
    if (this.exp > NEEDED_EXP_FOR_LEVEL_UP) {
      this.level++;
      this.mhp = Math.trunc(this.mhp * 1.2);
      this.hp = this.mhp;
      this.att = Math.trunc(this.att * 1.2);
      this.exp = 0;
    }
  }
}

class Monster extends Character {
  constructor(rand) {
    super();
    const rnd = rand(10);
    if (rnd < 5) {
      const f = FOOTHOLD[rnd];
      this.x = rand(f[2] - f[1]) + f[1];
      this.y = f[0];
    } else {
      this.x = rand(1000) + 500;
      this.y = 0;
    }
    this.mhp = 100; this.hp = this.mhp; this.att = 5; this.state = S.Move;
    this.direction = rand(2) ? RIGHT : LEFT;
    this.numberOfSprite = [0, 3, 2, 0, 3, 0, 0, 0];
  }
}

const onFoothold = (x, list) => list.some(i => x > FOOTHOLD[i][1] && x < FOOTHOLD[i][2]);

export function createGame(random = Math.random) {
  const rand = n => Math.floor(random() * n);
  const bari = new Bari();
  const mob = Array.from({ length: NUMBER_OF_MONSTERS }, () => new Monster(rand));
  // 원작은 몬스터를 아무 데나 놓아서, 시작하자마자 바리 바로 옆에 몇 마리가 겹쳐 1~2초 만에 쓰러지곤 했다.
  // 시작 위치 좌우 SAFE_START 안의 땅에는 몬스터를 놓지 않는다 (나머지 규칙은 원작 그대로)
  for (const m of mob) {
    while (m.y === bari.y && Math.abs(m.x - bari.x) < SAFE_START) m.x = rand(1000) + 500;
  }
  const map = { sx: 200, sy: 580 };
  const mobStep = new Array(NUMBER_OF_MONSTERS).fill(0);
  let bariStep = 0;
  let result = null; // 'clear' | 'over'

  const scrollX = n => { map.sx += n; if (map.sx < 0) map.sx = 0; if (map.sx > 1280) map.sx = 1280; };
  const scrollY = n => { map.sy += n; };

  function walk(dir, dx) {
    bari.changeDirection(dir);
    bari.changeState(S.Move);
    bari.increaseIndex();
    bari.changeX(dx);
    scrollX(dx);
    if (bari.y === 1 && !onFoothold(bari.x, [0, 1, 2])) bari.changeState(S.Fall);
    if (bari.y === 2 && !onFoothold(bari.x, [3, 4])) bari.changeState(S.Fall);
  }

  function hitMonsters(range) {
    for (const m of mob) {
      const ahead = (bari.x - m.x > 0 && bari.x - m.x < range && bari.direction === LEFT) ||
        (m.x - bari.x > 0 && m.x - bari.x < range && bari.direction === RIGHT);
      if (ahead && bari.y === m.y && m.state !== S.Dead && m.state !== S.Stun) {
        m.changeState(S.Stun);
        m.hpMinus(bari.att);
        if (m.hp < 1) {
          m.changeState(S.Dead);
          bari.expUp(NEEDED_EXP_FOR_LEVEL_UP / 5);
        }
        if (bari.direction === m.direction) m.turnAround();
      }
    }
  }

  // keys: { left, right, up, attack } 를 지금 누르고 있는지
  function input(keys) {
    const st = bari.state;
    if (st === S.Stop || st === S.Move) {
      if (keys.right) walk(RIGHT, 20);
      else if (keys.left) walk(LEFT, -20);
      else if (keys.up) bari.changeState(S.Jump);
      else if (keys.attack) bari.changeState(S.Combo1);
      else { bari.changeState(S.Stop); bari.increaseIndex(); }
    } else if (st === S.Stun) {
      bariStep++;
      if (bariStep === 2) bari.increaseIndex();
      if (bariStep === 4) bari.increaseIndex();
      if (bariStep === 16) { bari.changeState(S.Stop); bariStep = 0; }
    } else if (st === S.Jump) {
      if (bariStep < 7) {
        scrollY(-25);
        bariStep++;
      } else {
        if (bariStep === 7) bari.increaseIndex();
        for (const f of FOOTHOLD) {
          if (f[0] === bari.y + 1 && bari.x > f[1] && bari.x < f[2]) {
            bari.changeY(1);
            bari.changeState(S.Stop);
            scrollY(-25); // 아래에서 한 번 더 스크롤되므로
            bariStep = -1;
            break;
          }
        }
        scrollY(25);
        bariStep++;
        if (bariStep > 13) { bari.changeState(S.Stop); bariStep = 0; }
      }
    } else if (st === S.Combo1) {
      bari.increaseIndex();
      bariStep++;
      if (bariStep > bari.sprites) {
        hitMonsters(100);
        bari.changeState(S.Stop);
        if (keys.attack) bari.changeState(S.Combo2);
        bariStep = 0;
      }
    } else if (st === S.Combo2) {
      if (bariStep < bari.sprites - 1) {
        bari.increaseIndex();
        bariStep++;
      } else {
        if (bariStep === bari.sprites - 1) hitMonsters(175);
        bariStep++;
        // 이미 스턴 상태라 맞지 않은 몬스터가 이 시간 동안 깨어나 때릴 수 있다
        if (bariStep > bari.sprites + 10) { bari.changeState(S.Stop); bariStep = 0; }
      }
    } else if (st === S.Fall) {
      if (bariStep < 7) {
        scrollY(25);
        bariStep++;
      } else {
        bari.changeY(-1);
        bari.changeState(S.Stop);
        bariStep = 0;
      }
    } else {
      // Dead: 원작은 100프레임 뒤 창을 닫았다
      bariStep++;
      if (bariStep > 100) result = 'over';
    }
  }

  function ai() {
    if (mob.every(m => m.state === S.Dead)) { result = 'clear'; return; }

    mob.forEach((m, i) => {
      if (m.state === S.Stun) {
        mobStep[i]++;
        if (mobStep[i] === 2) m.increaseIndex();
        if (mobStep[i] === 20) { m.changeState(S.Move); mobStep[i] = 0; } // 스턴 후 마비 시간
      } else if (m.state === S.Dead) {
        // 그대로
      } else if (bari.x - m.x > -50 && bari.x - m.x < 50 && bari.y === m.y) {
        // 공격
        if (bari.state !== S.Stun && bari.state !== S.Dead && bari.state !== S.Jump && bari.state !== S.Fall) {
          if (mobStep[i] < 10) { // 공격 전 뜸 들이는 시간
            mobStep[i]++;
          } else {
            m.changeState(S.Combo1);
            m.increaseIndex();
            mobStep[i]++;
            if (mobStep[i] > 12) {
              bari.changeState(S.Stun);
              bari.hpMinus(m.att);
              if (bari.hp < 1) bari.changeState(S.Dead);
              if (m.direction === bari.direction) bari.turnAround();
              mobStep[i] = 0;
            }
          }
        }
      } else if (bari.x - m.x > -320 && bari.x - m.x < 320 && bari.y === m.y &&
        (FOOTHOLD.some(f => m.x > f[1] && m.x < f[2] && bari.x > f[1] && bari.x < f[2] && m.y === f[0]) || m.y === 0)) {
        // 접근: 왕복할 때보다 빠르게
        bari.x > m.x ? m.changeDirection(RIGHT) : m.changeDirection(LEFT);
        m.changeState(S.Move);
        m.increaseIndex();
        m.changeX(m.direction ? -7 : 7);
      } else {
        // 왕복
        m.changeState(S.Move);
        m.increaseIndex();
        m.changeX(m.direction ? -5 : 5);
        const turn = list => {
          for (const k of list) {
            const f = FOOTHOLD[k];
            if (m.x > f[1] && m.x < f[2]) {
              if (m.x < f[1] + 20) m.changeDirection(RIGHT);
              if (m.x > f[2] - 20) m.changeDirection(LEFT);
              return;
            }
          }
        };
        if (m.y === 0) {
          if (m.x < 320) m.changeDirection(RIGHT);
          if (m.x > 1600) m.changeDirection(LEFT);
        } else if (m.y === 1) turn([0, 1, 2]);
        else if (m.y === 2) turn([3, 4]);
      }
    });
  }

  return {
    bari, mob, map,
    get result() { return result; },
    step(keys) {
      if (result) return;
      input(keys);
      ai();
    },
  };
}
