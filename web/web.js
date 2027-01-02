// 바리공주의 전설: 그리기, 소리, 입력. 그리는 순서와 좌표는 원작 Control::Render() 를 따른다.
import { createGame, TICK_MS, S } from './game.js';
import { Input } from './input.js';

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
const againBtn = document.getElementById('again');
const tools = document.getElementById('tools');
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

// ---------- 입력 (짧게 누른 것도 놓치지 않게 input.js 가 잠깐 기억한다)
const input = new Input();
const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', KeyZ: 'attack', Space: 'up', KeyX: 'attack' };
addEventListener('keydown', e => {
  const k = KEYMAP[e.code];
  if (running && !paused) {
    if (k) { if (!e.repeat) input.press(k); e.preventDefault(); }
    else if (e.code === 'Escape' || e.code === 'KeyP') setPaused(true);
  } else if (paused && !e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) setPaused(false);
  if (e.code === 'KeyM' && !e.repeat) setMuted(!muted);
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) input.release(k); });
addEventListener('blur', () => input.clear());

for (const b of document.querySelectorAll('[data-key]')) {
  const k = b.dataset.key;
  const down = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ } input.press(k); b.classList.add('on'); };
  const up = e => { e.preventDefault(); input.release(k); b.classList.remove('on'); };
  b.addEventListener('pointerdown', down);
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- 기기에 남기는 것: 최고 기록, 소리 끄기
const store = {
  get(k) { try { return localStorage.getItem('bari_' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('bari_' + k, v); } catch { /* 저장할 수 없어도 게임은 된다 */ } },
};
const clock = s => `${Math.floor(s / 60) ? `${Math.floor(s / 60)}분 ` : ''}${Math.floor(s % 60)}초`;
const muteBtn = document.getElementById('mute'), pauseBtn = document.getElementById('pause'), pauseBox = document.getElementById('paused');
let muted = store.get('mute') === '1', paused = false;
function setMuted(v) {
  muted = v; bgm.muted = v; store.set('mute', v ? '1' : '0');
  muteBtn.textContent = v ? '소리 켜기' : '소리 끄기';
}
muteBtn.addEventListener('click', () => { setMuted(!muted); muteBtn.blur(); });
setMuted(muted);

function setPaused(v) {
  if (!running || paused === v) return;
  paused = v; pauseBox.hidden = !v; input.clear();
  if (v) { bgm.pause(); document.getElementById('resume').focus(); }
  else { bgm.play().catch(() => {}); last = performance.now(); acc = 0; }
}
pauseBtn.addEventListener('click', () => { pauseBtn.blur(); setPaused(true); });
document.getElementById('resume').addEventListener('click', () => setPaused(false));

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
let game = null, acc = 0, last = 0, running = false, ticks = 0;
function frame(t) {
  if (!running) return;
  requestAnimationFrame(frame);
  if (paused) { last = t; return; }
  acc += Math.min(t - last, 250);
  last = t;
  let n = 0;
  while (acc >= TICK_MS && n < 5) { input.step(game); acc -= TICK_MS; n++; ticks++; }
  if (n) render(game);
  if (game.result) finish(game);
}

function begin() {
  game = createGame();
  endBox.hidden = true;
  acc = ticks = 0;
  last = performance.now();
  running = true;
  input.clear();
  tools.hidden = false;
  render(game);
  requestAnimationFrame(frame);
}

function finish(g) {
  running = false;
  tools.hidden = true;
  render(g);
  endTitle.textContent = g.result === 'clear' ? '클리어!' : '게임 오버';
  const sec = ticks * TICK_MS / 1000, dead = g.mob.filter(m => m.state === S.Dead).length;
  const best = Number(store.get('best')) || 0, most = Number(store.get('most')) || 0;
  const lines = [`레벨 ${g.bari.level}, 쓰러뜨린 몬스터 ${dead}마리, ${clock(sec)}`];
  if (g.result === 'clear') {
    if (!best || sec < best) { store.set('best', sec); lines.push(best ? `신기록! 이전 기록은 ${clock(best)}` : '첫 클리어 기록이에요'); } else lines.push(`최고 기록 ${clock(best)}`);
  } else if (!best) lines.push(dead > most && most ? `지금까지 가장 많이 쓰러뜨렸어요 (이전 ${most}마리)` : most ? `가장 많이 쓰러뜨린 기록 ${Math.max(most, dead)}마리` : '공격하는 중에 한 번 더 누르면 연속 공격이 나가요');
  if (dead > most) store.set('most', dead);
  endInfo.textContent = lines.join('\n');
  endBox.hidden = false;
  // 공격하거나 뛰던 손가락이 그대로 다시 하기를 누르지 않게 잠깐 막아 둔다
  againBtn.disabled = true;
  setTimeout(() => { againBtn.disabled = false; againBtn.focus(); }, 500);
}

function restart() { if (!running) begin(); }
againBtn.addEventListener('click', restart);
// 다른 앱이나 탭에 다녀와도 그사이에 맞지 않게, 돌아오면 일시정지 화면에서 기다린다
document.addEventListener('visibilitychange', () => { if (document.hidden) { setPaused(true); bgm.pause(); } else if (!running && game) bgm.play().catch(() => {}); });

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
window.__bari = { get game() { return game; }, input };
