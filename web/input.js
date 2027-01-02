// 누른 것을 게임이 읽는 모양으로 바꾼다. 게임 규칙(game.js)은 원작 그대로 "지금 눌려 있는지"만 본다.
// 원작은 40ms마다 한 번만 키를 봐서, 그 사이에 짧게 누르거나 걸으면서 누른 공격과 점프를 놓쳤다. 폰에서는 특히 잘 안 먹었다.
// 그래서 공격과 점프는 누른 뒤 잠깐(KEEP 프레임) 기억해 두고, 그동안은 걷기보다 먼저 전한다.
import { S } from './game.js';
export const KEEP = 6;

export class Input {
  held = { left: false, right: false, up: false, attack: false };
  fresh = { left: 0, right: 0, up: 0, attack: 0 };

  press(k) { if (!this.held[k]) this.fresh[k] = k === 'up' || k === 'attack' ? KEEP : 1; this.held[k] = true; }
  release(k) { this.held[k] = false; }
  clear() { for (const k in this.held) { this.held[k] = false; this.fresh[k] = 0; } }

  /** 이번 프레임에 게임에 줄 키 */
  keys() {
    const { held, fresh } = this, act = fresh.up > 0 || fresh.attack > 0, jump = fresh.up > 0 && fresh.up >= fresh.attack;
    return {
      left: !act && (held.left || fresh.left > 0),
      right: !act && (held.right || fresh.right > 0),
      up: (held.up || fresh.up > 0) && !(act && !jump),
      attack: held.attack || fresh.attack > 0,
    };
  }

  /** 한 프레임이 지난 뒤: 쓴 입력은 지우고 나머지는 나이를 먹인다 */
  after(before, state) {
    for (const k in this.fresh) if (this.fresh[k]) this.fresh[k]--;
    if (before !== state && (state === S.Combo1 || state === S.Combo2)) this.fresh.attack = 0;
    if (before !== state && state === S.Jump) this.fresh.up = 0;
  }

  step(game) {
    const before = game.bari.state;
    game.step(this.keys());
    this.after(before, game.bari.state);
  }
}
