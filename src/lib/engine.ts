import type { Entry, RankRow, Theme } from '../types';

export type Kind = 'swim' | 'sail' | 'speed' | 'emoji';

/** Hết biển (p < SEA_END), sau đó là bãi cát rồi leo cầu thang hải đăng (p > CLIMB_START) */
export const SEA_END = 0.72;
export const CLIMB_START = 0.76;

export interface Racer extends Entry {
  color: string;
  kind: Kind;
  emoji: string;
  lane: number;
  stack: number;
  /** tiến độ 0..1 (1 = vạch đích) */
  p: number;
  speed: number;
  form: number;
  stallT: number;
  stallIcon: string;
  turboT: number;
  turboMul: number;
  draftT: number;
  cool: number;
  finished: boolean;
  finishTime: number;
  place: number;
  phase: number;
}

export type EventType = 'start' | 'turbo' | 'stall' | 'draft' | 'flip' | 'lead' | 'finish';
export interface RaceEvent {
  type: EventType;
  code: string;
  text: string;
  important: boolean;
}

const EMOJIS = ['🦆', '🐢', '🐙', '🦈', '🐬', '🐳', '🦀', '🐟', '🐧', '🐸', '🦭', '🦑'];
const SEA_STALL = ['🌊', '🦈', '⚓', '😴'];
const CLIMB_STALL = ['🍌', '😵', '🥵', '🪨'];

const rand = Math.random;
const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function gauss() {
  let u = 0;
  while (u === 0) u = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}
export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const MAX_LANES = 50;

export class RaceEngine {
  racers: Racer[];
  /** Thứ tự vẽ (theo làn từ trên xuống) */
  drawOrder: Racer[];
  /** Thứ tự xếp hạng hiện tại */
  order: Racer[];
  lanes: number;
  time = 0;
  duration: number;
  need: number;
  finished: Racer[] = [];
  done = false;
  events: RaceEvent[] = [];
  private doneAt: number | null = null;
  private leaderCode = '';
  private lastLeadMsg = -10;
  private flips = [false, false];
  private rate: number;
  private v0: number;

  constructor(entries: Entry[], duration: number, need: number, theme: Theme) {
    this.duration = duration;
    this.need = Math.max(1, Math.min(need, entries.length));
    this.rate = clamp(20 / duration, 0.6, 1.8);
    this.v0 = 1 / (duration * 0.95);
    const n = entries.length;
    this.lanes = Math.min(n, MAX_LANES);
    this.racers = shuffle(entries).map((e, i) => ({
      ...e,
      color: `hsl(${Math.round((i * 137.508) % 360)}, 85%, 52%)`,
      kind: theme === 'random' ? 'emoji' : theme === 'speed' ? 'speed' : theme === 'swim' ? 'swim' : 'sail',
      emoji: theme === 'random' ? pick(EMOJIS) : '',
      lane: i % this.lanes,
      stack: Math.floor(i / this.lanes),
      p: 0,
      speed: 0,
      form: gauss() * 0.3,
      stallT: 0,
      stallIcon: '🍌',
      turboT: 0,
      turboMul: 2,
      draftT: 0,
      cool: 1 + rand() * 2,
      finished: false,
      finishTime: 0,
      place: i + 1,
      phase: rand() * 6,
    }));
    this.drawOrder = this.racers.slice().sort((a, b) => a.lane - b.lane || a.stack - b.stack);
    this.order = this.racers.slice();
    this.sortOrder();
  }

  private emit(type: EventType, r: Racer, text: string, important?: boolean) {
    this.events.push({ type, code: r.code, text, important: important ?? (r.place <= 10 || this.racers.length <= 20) });
  }

  private sortOrder() {
    this.order.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.p - a.p;
    });
    this.order.forEach((r, i) => (r.place = i + 1));
  }

  private turbo(r: Racer, mul: number, dur: number, flip = false) {
    r.turboT = dur;
    r.turboMul = mul;
    r.stallT = 0;
    r.cool = 2.5;
    if (flip) {
      this.emit('flip', r, pick([`LẬT KÈO! ${r.code} bứt phá phút chót! 🔥`, `${r.code} hút gió cực mạnh, leo tới cùng! 🌪️`, `Không thể tin nổi! ${r.code} phóng lên hải đăng như tên bắn! 🗼`]), true);
    } else {
      const sea = r.p < SEA_END;
      this.emit('turbo', r, pick(sea
        ? r.kind === 'swim'
          ? [`${r.code} quạt tay như cánh quạt trực thăng! 🏊💨`, `${r.code} được cá heo đẩy đi cực nhanh! 🐬`, `${r.code} sải tay thần tốc, bọt tung trắng xóa! 🌊`, `${r.code} bơi ếch hóa bơi bướm, vượt mặt đối thủ! 🔥`]
          : [`${r.code} gió thuận căng buồm, vượt mặt đối thủ! 💨`, `${r.code} nổ máy hết công suất, nước bắn tung tóe! 🌊`, `${r.code} nhấn nitro bứt tốc! 🚀`, `${r.code} lướt sóng như bay! 🏄`]
        : [`${r.code} leo cầu thang như bay! 🔥`, `${r.code} phóng vèo vèo lên đỉnh! 💨`, `${r.code} bật Turbo, bậc thang bốc khói! 🔥`]));
    }
  }

  private stall(r: Racer) {
    r.stallT = 0.5 + rand();
    r.stallIcon = pick(r.p < SEA_END ? SEA_STALL : CLIMB_STALL);
    r.turboT = 0;
    r.draftT = 0;
    r.cool = 2.5;
    const msgs: Record<string, string> = {
      '🌊': r.kind === 'swim' ? `${r.code} sặc nước biển, khụ khụ! 🌊` : `${r.code} bị sóng lớn đánh dạt! 🌊`,
      '🦈': r.kind === 'swim' ? `${r.code} thấy cá mập, đứng hình mất 5s! 🦈` : `${r.code} gặp cá mập, quay xe gấp! 🦈`,
      '⚓': r.kind === 'swim' ? `${r.code} bị chuột rút chân phải! 😖` : `${r.code} mắc neo giữa biển! ⚓`,
      '😴': r.kind === 'swim' ? `${r.code} nằm ngửa thả nổi ngủ gật... 😴` : `${r.code} ngủ gật giữa đường đua... 😴`,
      '🍌': `${r.code} trượt vỏ chuối trên bậc thang! 🍌`,
      '😵': `${r.code} choáng váng, hụt chân! 😵`,
      '🥵': `${r.code} hết hơi, thở dốc... 🥵`,
      '🪨': `${r.code} bị đá lăn cản đường! 🪨`,
    };
    this.emit('stall', r, msgs[r.stallIcon]);
  }

  step(dtRaw: number) {
    if (this.done) return;
    const dt = Math.min(dtRaw, 0.05);
    this.time += dt;
    const lead = this.order[0];
    const maxP = lead.p;
    if (this.time - dt === 0) this.emit('start', lead, 'Các tay đua đã xuất phát! 🏁', true);

    // Bộ điều tốc: giữ nhóm dẫn đầu về đích xấp xỉ đúng thời lượng đã chọn
    const k = clamp(1 + 2.5 * (this.time / this.duration - maxP), 0.5, 1.8);
    const late = maxP > 0.7 ? 1.6 : 1;

    // Lật kèo phút cuối: các xe phía sau bất ngờ hút gió, đối thủ dẫn đầu có thể hụt hơi
    const flipAt = [0.7, 0.88];
    flipAt.forEach((th, i) => {
      if (!this.flips[i] && maxP > th) {
        this.flips[i] = true;
        const pool = this.order.filter((r, idx) => idx > 0 && !r.finished && r.p < 0.995);
        const chosen = shuffle(pool.slice(0, Math.max(6, Math.ceil(this.racers.length * 0.3)))).slice(0, i === 0 ? 3 : 2);
        chosen.forEach((r) => this.turbo(r, 2.4, 1.6 + rand(), true));
        if (rand() < 0.5 && !lead.finished && lead.p < 0.97) {
          this.stall(lead);
        }
      }
    });

    for (const r of this.racers) {
      if (r.finished) {
        if (r.p < 1.07) r.p += this.v0 * 0.9 * dt;
        r.speed = this.v0;
        continue;
      }
      r.form += -0.9 * r.form * dt + 1.1 * Math.sqrt(dt) * gauss();
      let mult = clamp(1 + 0.22 * r.form, 0.65, 1.4);
      r.cool -= dt;
      if (r.stallT > 0) {
        r.stallT -= dt;
        mult = 0;
      } else {
        if (r.turboT > 0) {
          r.turboT -= dt;
          mult *= r.turboMul;
        }
        if (r.draftT > 0) {
          r.draftT -= dt;
          mult *= 1.4;
        }
        if (r.cool <= 0) {
          const u = rand();
          const rt = this.rate * late * dt;
          if (u < 0.07 * rt) this.turbo(r, 1.9 + rand() * 0.6, 1 + rand() * 1.2);
          else if (u < 0.14 * rt && r.p < 0.97) this.stall(r);
        }
      }
      r.speed = this.v0 * mult * k;
      r.p += r.speed * dt;
      r.phase += r.speed * dt * 120;
    }

    this.sortOrder();

    // Hút gió (slipstream) – xe sát đuôi xe trước sẽ được bám đà
    for (let i = 1; i < this.order.length; i++) {
      const r = this.order[i];
      if (r.finished || r.stallT > 0 || r.draftT > 0 || r.cool > 0) continue;
      const gap = this.order[i - 1].p - r.p;
      if (gap > 0.004 && gap < 0.05 && rand() < 0.35 * dt) {
        r.draftT = 1.2 + rand();
        r.cool = 2;
        this.emit('draft', r, pick([`${r.code} hút gió bám sát đối thủ! 🌬️`, `${r.code} núp sóng đuôi rồi bứt lên! 💨`]));
      }
    }

    // Cán đích
    for (const r of this.order) {
      if (!r.finished && r.p >= 1) {
        r.finished = true;
        r.finishTime = this.time;
        this.finished.push(r);
        this.sortOrder();
        if (this.finished.length <= this.need) {
          this.emit('finish', r, `${r.code} chạm đỉnh hải đăng hạng ${this.finished.length}! 🗼`, true);
        }
        if (this.finished.length >= this.need && this.doneAt == null) this.doneAt = this.time + 1.6;
      }
    }

    // Đổi ngôi dẫn đầu
    const nl = this.order[0];
    if (!nl.finished && nl.code !== this.leaderCode) {
      if (this.leaderCode && this.time - this.lastLeadMsg > 2) {
        this.emit('lead', nl, `${nl.code} vươn lên dẫn đầu! 👑`, true);
        this.lastLeadMsg = this.time;
      }
      this.leaderCode = nl.code;
    }

    if ((this.doneAt != null && this.time >= this.doneAt) || this.finished.length >= this.racers.length) {
      this.done = true;
    }
  }

  drainEvents(): RaceEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  /** Bảng xếp hạng đầy đủ: người đã về đích theo thời gian, còn lại theo vị trí */
  result(extra = 10): RankRow[] {
    return this.order.slice(0, Math.min(this.racers.length, this.need + extra)).map((r) => ({
      code: r.code,
      name: r.name,
      dept: r.dept,
      time: r.finished ? Math.round(r.finishTime * 100) / 100 : null,
    }));
  }
}
