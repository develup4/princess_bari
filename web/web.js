// 바리공주의 전설: 그리기, 소리, 입력. 그리는 순서와 좌표는 원작 Control::Render() 를 따른다.
import { createGame, TICK_MS, S } from './game.js';

const W = 640, H = 480;
const BARI_W = 400, BARI_H = 200, MOB_W = 200, MOB_H = 100;

const cvs = document.getElementById('screen');
const ctx = cvs.getContext('2d');
const gate = document.getElementById('gate');
const startBtn = document.getElementById('start');
const message = document.getElementById('message');
const endBox = document.getElementById('end');
const endTitle = document.getElementById('end-title');
const endInfo = document.getElementById('end-info');
const bgm = document.getElementById('bgm');

const IMAGES = ['Map', 'HpGage', 'BariHpGage', 'MobHpGage',
  ...['Stop', 'Move', 'Stun', 'Dead', 'Combo1', 'Combo2', 'Jump', 'Fall'].flatMap(m => ['Right' + m, 'Left' + m]),
  ...['Move', 'Stun', 'Attack'].flatMap(m => ['MobRight' + m, 'MobLeft' + m])];
const img = {};

function load() {
  return Promise.all(IMAGES.map(name => new Promise((ok, fail) => {
    const i = new Image();
    i.onload = () => { img[name] = i; ok(); };
    i.onerror = () => fail(new Error(name));
    i.src = `assets/${name}.png`;
  })));
}

// 원작의 hMotion[state + direction] 순서
const BARI_MOTION = ['Stop', 'Move', 'Stun', 'Dead', 'Combo1', 'Combo2', 'Jump', 'Fall'];
const MOB_MOTION = { [S.Move]: 'Move', [S.Stun]: 'Stun', [S.Combo1]: 'Attack' };
const side = d => (d ? 'Left' : 'Right');

// ---------- 입력: 원작처럼 "지금 눌려 있는지"만 본다 (GetAsyncKeyState)
const keys = { left: false, right: false, up: false, attack: false };
const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', KeyZ: 'attack', Space: 'up', KeyX: 'attack' };
addEventListener('keydown', e => {
  const k = KEYMAP[e.code];
  if (k) { keys[k] = true; e.preventDefault(); }
  if ((e.code === 'Enter' || e.code === 'Space') && !endBox.hidden) restart();
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

for (const b of document.querySelectorAll('[data-key]')) {
  const k = b.dataset.key;
  const down = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); keys[k] = true; b.classList.add('on'); };
  const up = e => { e.preventDefault(); keys[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', down);
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- 그리기
function render(g) {
  const { bari, mob, map } = g;
  const sx = map.sx, sy = map.sy;
  const mobY = m => 1060 - sy - (m.y + 1) * 175;

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img.Map, -sx, -sy);

  // 체력 게이지 틀
  for (const m of mob) if (m.state !== S.Dead) ctx.drawImage(img.HpGage, m.x - sx - 30, mobY(m));
  ctx.drawImage(img.HpGage, 311 - bari.direction * 6, 286);

  // 체력 (BitBlt 로 앞부분만 잘라 그렸다)
  for (const m of mob) {
    if (m.state === S.Dead) continue;
    const w = Math.trunc(55 * m.hp / m.mhp);
    if (w > 0) ctx.drawImage(img.MobHpGage, 0, 0, w, 3, m.x - sx - 29, mobY(m) + 1, w, 3);
  }
  const bw = Math.trunc(55 * bari.hp / bari.mhp);
  if (bw > 0) ctx.drawImage(img.BariHpGage, 0, 0, bw, 3, 312 - bari.direction * 6, 287, bw, 3);

  for (const m of mob) {
    if (m.state === S.Dead) continue;
    const sheet = img['Mob' + side(m.direction) + (MOB_MOTION[m.state] || 'Move')];
    ctx.drawImage(sheet, m.index * MOB_W, 0, MOB_W, MOB_H, m.x - sx - 100, mobY(m) - 15, MOB_W, MOB_H);
  }

  const sheet = img[side(bari.direction) + BARI_MOTION[bari.state]];
  ctx.drawImage(sheet, bari.index * BARI_W, 0, BARI_W, BARI_H, 120, 200, BARI_W, BARI_H);

  // 캐릭터 정보 (원작 TextOut 은 흰 바탕에 검은 글씨)
  const info = `   LEVEL : ${bari.level}   MHP : ${bari.mhp}   HP : ${Math.max(bari.hp, 0)}   ATT : ${bari.att}   EXP : ${bari.exp}   `;
  ctx.font = '13px system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.textBaseline = 'top';
  const tw = ctx.measureText(info).width;
  ctx.fillStyle = '#fff';
  ctx.fillRect(250, 5, tw, 16);
  ctx.fillStyle = '#000';
  ctx.fillText(info, 250, 6);
  const left = mob.filter(m => m.state !== S.Dead).length;
  const tag = `남은 몬스터 ${left}`;
  const lw = ctx.measureText(tag).width + 12;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillRect(8, 5, lw, 16);
  ctx.fillStyle = '#000';
  ctx.fillText(tag, 14, 6);
}

// ---------- 화면 크기: 4:3 을 유지하며 창에 맞춘다
function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  cvs.style.width = `${Math.floor(W * scale)}px`;
  cvs.style.height = `${Math.floor(H * scale)}px`;
}
cvs.width = W;
cvs.height = H;
addEventListener('resize', fit);
fit();

// ---------- 게임 루프: 40ms 고정 프레임
let game = null, acc = 0, last = 0, running = false;
function frame(t) {
  if (!running) return;
  requestAnimationFrame(frame);
  acc += Math.min(t - last, 250);
  last = t;
  let n = 0;
  while (acc >= TICK_MS && n < 5) { game.step(keys); acc -= TICK_MS; n++; }
  if (n) render(game);
  if (game.result) finish(game);
}

function begin() {
  game = createGame();
  endBox.hidden = true;
  acc = 0;
  last = performance.now();
  running = true;
  render(game);
  requestAnimationFrame(frame);
}

function finish(g) {
  running = false;
  render(g);
  endTitle.textContent = g.result === 'clear' ? '클리어!' : '게임 오버';
  endInfo.textContent = `레벨 ${g.bari.level}, 쓰러뜨린 몬스터 ${g.mob.filter(m => m.state === S.Dead).length}마리`;
  endBox.hidden = false;
  document.getElementById('again').focus();
}

function restart() { if (!running) begin(); }
document.getElementById('again').addEventListener('click', restart);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { bgm.pause(); for (const k in keys) keys[k] = false; }
  else if (running || game) { bgm.play().catch(() => {}); last = performance.now(); }
});

startBtn.addEventListener('click', () => {
  gate.hidden = true;
  bgm.volume = 0.6;
  bgm.play().catch(() => {});
  begin();
});

load().then(() => {
  startBtn.disabled = false;
  message.textContent = '';
  startBtn.focus();
}).catch(e => { message.textContent = `그림을 불러오지 못했습니다 (${e.message})`; });

// 테스트용
window.__bari = { get game() { return game; }, keys };
