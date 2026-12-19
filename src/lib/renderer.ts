import { CLIMB_START, SEA_END, type RaceEngine, type Racer } from './engine';

interface Particle {
  x: number; // toạ độ thế giới (đơn vị tiến độ)
  y: number; // px
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'fire' | 'smoke' | 'foam';
}

interface Dolphin {
  p: number; // vị trí thế giới 0..SEA_END
  vp: number; // vận tốc thế giới / s (âm = bơi sang trái, dương = bơi sang phải)
  baseY: number; // tỷ lệ dọc trong trackH (0.1..0.9)
  age: number;
  dur: number;
  amp: number; // độ cao nhảy (px)
  scale: number; // kích thước (0.65 cá heo con, 1.0 cá heo lớn)
  splashedOut: boolean;
  splashedIn: boolean;
}

/** Vẽ cá heo vui nhộn, hướng sang phải, tâm (0,0) */
function drawDolphin(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, dir: 1 | -1, scale: number, clock: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(angle);

  const wag = Math.sin(clock * 14) * 3;
  // vây đuôi
  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = '#0c4a6e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, wag * 0.4);
  ctx.quadraticCurveTo(-36, -12 + wag, -40, -14 + wag);
  ctx.quadraticCurveTo(-32, 0 + wag * 0.5, -40, 12 + wag);
  ctx.quadraticCurveTo(-34, 9 + wag, -24, wag * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // vây lưng
  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.quadraticCurveTo(-2, -24, -12, -21);
  ctx.quadraticCurveTo(-11, -12, -16, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // thân cong mượt
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(30, 3);
  ctx.quadraticCurveTo(22, -11, 2, -11);
  ctx.quadraticCurveTo(-18, -10, -28, wag * 0.4);
  ctx.quadraticCurveTo(-16, 10, 4, 10);
  ctx.quadraticCurveTo(18, 10, 26, 5);
  ctx.lineTo(31, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // bụng sáng
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(26, 5);
  ctx.quadraticCurveTo(10, 12, -12, 6);
  ctx.quadraticCurveTo(2, 3, 24, 3);
  ctx.closePath();
  ctx.fill();

  // vây ngực
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.moveTo(4, 6);
  ctx.quadraticCurveTo(-2, 18, -9, 17);
  ctx.quadraticCurveTo(-4, 11, -2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // mắt & nụ cười
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(17, -2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(17.8, -2.7, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0c4a6e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(20, 4);
  ctx.quadraticCurveTo(25, 5, 29, 3.5);
  ctx.stroke();

  // má hồng dễ thương
  ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
  ctx.beginPath();
  ctx.ellipse(13, 2, 2.6, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Vẽ phương tiện hướng sang phải, tâm ở (0,0), khung ~40 đơn vị */
function drawVehicle(ctx: CanvasRenderingContext2D, r: Racer, x: number, y: number, size: number, clock: number) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 40;
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const climbing = r.p >= SEA_END + 0.02;

  if (r.kind === 'emoji') {
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fillStyle = r.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.font = `26px ${EMOJI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    ctx.fillText(r.emoji, 0, 2);
  } else if (climbing) {
    // người leo cầu thang (nếu là theme người bơi thì giữ mũ bơi & kính bơi cho liền mạch)
    const sw = Math.sin(r.phase * 0.25);
    ctx.strokeStyle = r.kind === 'swim' ? '#fcd9b6' : '#1e3a8a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(-2 + sw * 9, 10);
    ctx.moveTo(-2, -4);
    ctx.lineTo(-2 - sw * 9, 10);
    ctx.stroke();
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(3, -17);
    ctx.stroke();
    ctx.strokeStyle = '#fcd9b6';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(3, -15);
    ctx.lineTo(11 + sw * 4, -9 - sw * 4);
    ctx.moveTo(3, -15);
    ctx.lineTo(11 - sw * 4, -9 + sw * 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5, -23, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#fcd9b6';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(5, -25, 6.5, Math.PI, Math.PI * 2);
    ctx.fillStyle = r.kind === 'swim' ? r.color : '#facc15';
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (r.kind === 'swim') {
      // kính bơi sáng màu
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, -25, 7, 3.5);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1;
      ctx.strokeRect(4, -25, 7, 3.5);
    }
  } else if (r.kind === 'swim') {
    // Người bơi tự do vui nhộn (quạt tay, đập chân, mũ bơi & kính bơi)
    const fast = r.turboT > 0 ? 2.4 : r.stallT > 0 ? 0.2 : 1;
    const stroke = (r.phase * 0.28 + clock * 4 * fast) * (r.stallT > 0 ? 0.5 : 1);
    const kick = Math.sin(clock * 18 * fast + r.lane * 2);
    const bob = Math.sin(clock * 5 + r.lane) * 1.8;
    ctx.translate(0, bob);

    // gợn nước phía sau
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-20, 4 + kick * 2, 5, Math.PI * 0.7, Math.PI * 1.4);
    ctx.stroke();

    // chân đập nước phía sau
    ctx.strokeStyle = '#fcd9b6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, 3);
    ctx.lineTo(-22, 3 + kick * 6);
    ctx.moveTo(-6, 5);
    ctx.lineTo(-21, 5 - kick * 6);
    ctx.stroke();
    // bàn chân
    ctx.fillStyle = '#fcd9b6';
    ctx.beginPath();
    ctx.arc(-23, 3 + kick * 6, 2.8, 0, Math.PI * 2);
    ctx.arc(-22, 5 - kick * 6, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // tay sau vung trong nước
    const aBack = stroke + Math.PI;
    ctx.strokeStyle = '#f5c396';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.lineTo(4 + Math.cos(aBack) * 15, 1 + Math.sin(aBack) * 10);
    ctx.stroke();

    // thân áo bơi màu riêng
    ctx.fillStyle = r.color;
    ctx.strokeStyle = '#1b1340';
    ctx.lineWidth = 1.6;
    rr(ctx, -12, -4, 24, 12, 6);
    ctx.fill();
    ctx.stroke();
    // sọc trắng thể thao
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fillRect(-5, -3, 4, 10);

    // mặt nước che nửa dưới thân
    ctx.strokeStyle = 'rgba(224,242,254,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.quadraticCurveTo(-4, 5, 8, 8);
    ctx.quadraticCurveTo(18, 10, 26, 7);
    ctx.stroke();

    // đầu
    ctx.fillStyle = '#fcd9b6';
    ctx.strokeStyle = '#1b1340';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(14, -4, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // mũ bơi màu riêng
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(14, -6, 9.8, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // kính bơi to ngộ nghĩnh
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#1b1340';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(19.5, -4.5, 4.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (r.stallT > 0) {
      // mắt hoảng hốt ><
      ctx.strokeStyle = '#1b1340';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(18, -6);
      ctx.lineTo(21, -3);
      ctx.moveTo(21, -6);
      ctx.lineTo(18, -3);
      ctx.stroke();
    } else {
      // mắt long lanh quyết tâm
      ctx.fillStyle = '#1b1340';
      ctx.beginPath();
      ctx.arc(20.6, -4.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(21.1, -5.1, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // miệng cười / há hốc khi thở dốc
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.4;
    if (r.stallT > 0) {
      ctx.beginPath();
      ctx.arc(18.5, 1, 2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(18.5, -0.5, 2.5, 0.1, Math.PI * 0.85);
      ctx.stroke();
    }

    // tay trước quạt vòng cung trên mặt nước
    const aFront = stroke;
    const handX = 6 + Math.cos(aFront) * 16;
    const handY = -1 + Math.sin(aFront) * 13;
    ctx.strokeStyle = '#fcd9b6';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.fillStyle = '#fcd9b6';
    ctx.strokeStyle = '#1b1340';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(handX, handY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // giọt nước bắn khi tay quạt xuống
    if (Math.sin(aFront) > 0.55) {
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(handX + 4, handY - 4, 2.2, 0, Math.PI * 2);
      ctx.arc(handX - 3, handY - 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (r.kind === 'sail') {
    const bob = Math.sin(clock * 3 + r.lane) * 1.5;
    ctx.translate(0, bob);
    ctx.fillStyle = '#7c4a1d';
    ctx.beginPath();
    ctx.moveTo(-24, 3);
    ctx.lineTo(25, 3);
    ctx.lineTo(16, 15);
    ctx.lineTo(-17, 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = r.color;
    ctx.fillRect(-22, 3, 46, 4);
    ctx.strokeStyle = '#3f2a14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(0, -28);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(2, -27);
    ctx.quadraticCurveTo(24, -14, 20, 0);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.moveTo(-1, -28);
    ctx.lineTo(-11, -25);
    ctx.lineTo(-1, -22);
    ctx.fill();
  } else if (r.kind === 'speed') {
    const bob = Math.sin(clock * 5 + r.lane) * 1.5;
    ctx.translate(0, bob - (r.speed > 0 ? 2 : 0));
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.moveTo(-24, -2);
    ctx.lineTo(18, -2);
    ctx.quadraticCurveTo(28, 0, 26, 4);
    ctx.lineTo(18, 14);
    ctx.lineTo(-22, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-22, 6, 42, 3);
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(2, -12);
    ctx.lineTo(12, -12);
    ctx.lineTo(14, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-1, -8, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fcd9b6';
    ctx.fill();
    ctx.fillStyle = '#374151';
    ctx.fillRect(-27, 0, 5, 8);
  }
  ctx.restore();
}

export class RaceRenderer {
  camLeft = -0.08;
  span = 0.3;
  private particles: Particle[] = [];
  private dolphins: Dolphin[] = [];
  private nextDolphin = 1.1;
  private clock = 0;

  reset() {
    this.camLeft = -0.08;
    this.span = 0.3;
    this.particles = [];
    this.dolphins = [];
    this.nextDolphin = 1.1;
  }

  private spawnDolphins(seaCenterP: number) {
    const dir: 1 | -1 = Math.random() < 0.65 ? 1 : -1;
    const startP = clamp(seaCenterP + (Math.random() - 0.5) * 0.14 - dir * 0.04, 0.03, SEA_END - 0.1);
    const baseY = 0.18 + Math.random() * 0.62;
    const dur = 2.0 + Math.random() * 1.1;
    const vp = dir * (0.035 + Math.random() * 0.02);
    const amp = 48 + Math.random() * 28;
    this.dolphins.push({
      p: startP,
      vp,
      baseY,
      age: 0,
      dur,
      amp,
      scale: 0.95 + Math.random() * 0.2,
      splashedOut: false,
      splashedIn: false,
    });
    // Lâu lâu có 1 cặp cá heo bơi cùng nhau cho vui mắt
    if (Math.random() < 0.45) {
      this.dolphins.push({
        p: clamp(startP - dir * 0.022, 0.02, SEA_END - 0.1),
        vp,
        baseY: clamp(baseY + 0.08, 0.18, 0.88),
        age: -0.25,
        dur,
        amp: amp * 0.82,
        scale: 0.66,
        splashedOut: false,
        splashedIn: false,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, engine: RaceEngine | null, dt: number, racing: boolean) {
    this.clock += dt;
    const top = 74;
    const bottom = h - 38;
    const trackH = Math.max(50, bottom - top);

    // ----- Camera bám nhóm dẫn đầu -----
    if (engine) {
      const order = engine.order;
      const lead = order[0].p;
      const fifth = order[Math.min(4, order.length - 1)].p;
      let tSpan = clamp((lead - fifth) * 1.5 + 0.16, 0.2, 0.55);
      if (!racing && engine.time === 0) tSpan = 0.3;
      const tLeft = clamp(lead - tSpan * 0.68, -0.08, 1.14 - tSpan);
      this.camLeft += (tLeft - this.camLeft) * Math.min(1, dt * 3);
      this.span += (tSpan - this.span) * Math.min(1, dt * 2);
    }
    const ppu = w / this.span;
    const X = (p: number) => (p - this.camLeft) * ppu;
    const worldPx = this.camLeft * ppu;
    const clock = this.clock;
    const climbH = clamp(trackH * 0.14, 24, 56);
    const climbOff = (p: number) => (p <= CLIMB_START ? 0 : -clamp((p - CLIMB_START) / (1 - CLIMB_START), 0, 1.05) * climbH);

    // ----- Trời & đường chân trời -----
    const sky = ctx.createLinearGradient(0, 0, 0, top);
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, top);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(w * 0.1, 24, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 5; i++) {
      const L = w + 300;
      const cx = ((((i * 330 + 80 - worldPx * 0.15 + clock * 6) % L) + L) % L) - 150;
      ctx.beginPath();
      ctx.ellipse(cx, 18 + (i % 3) * 12, 46, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 24, 12 + (i % 3) * 12, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, top - 22, w, 22);
    // buồm xa + hải âu
    const step = 140;
    const i0 = Math.floor((worldPx * 0.6) / step);
    for (let i = i0 - 1; i < i0 + w / step + 2; i++) {
      const sx = i * step - worldPx * 0.6 + hash(i) * 80;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(sx, top - 22);
      ctx.lineTo(sx, top - 40);
      ctx.lineTo(sx + 14, top - 22);
      ctx.fill();
      const gx = sx + 60 + Math.sin(clock * 2 + i) * 10;
      const gy = 20 + hash(i + 5) * 24 + Math.sin(clock * 3 + i) * 4;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx - 7, gy);
      ctx.quadraticCurveTo(gx - 3, gy - 6 + Math.sin(clock * 9 + i) * 3, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 6 + Math.sin(clock * 9 + i) * 3, gx + 7, gy);
      ctx.stroke();
    }

    // ----- Biển -----
    const sea = ctx.createLinearGradient(0, top, 0, bottom);
    sea.addColorStop(0, '#0ea5e9');
    sea.addColorStop(1, '#0369a1');
    ctx.fillStyle = sea;
    ctx.fillRect(0, top, w, trackH + (h - bottom));
    // sóng
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 2;
    for (let y = top + 10, k = 0; y < h; y += 22, k++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const wx = x + worldPx;
        const yy = y + Math.sin(wx * 0.03 + clock * 2 + k) * 3;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }

    const lanes = engine ? engine.lanes : 6;
    const laneH = trackH / lanes;
    if (laneH >= 11) {
      ctx.strokeStyle = 'rgba(255,255,255,.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([14, 14]);
      ctx.lineDashOffset = worldPx;
      for (let i = 1; i < lanes; i++) {
        ctx.beginPath();
        ctx.moveTo(0, top + i * laneH);
        ctx.lineTo(w, top + i * laneH);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // ----- Bến xuất phát (gỗ) -----
    const xs = X(0);
    if (xs > 0) {
      ctx.fillStyle = '#a16207';
      ctx.fillRect(0, top, xs, trackH);
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = 2;
      for (let y = top; y < bottom; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(xs, y);
        ctx.stroke();
      }
    }

    // ----- Bãi cát + bậc thang đá lên hải đăng -----
    const xb = X(SEA_END);
    const xc = X(CLIMB_START);
    if (xb < w) {
      const bx0 = Math.max(0, xb);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(bx0, top, Math.max(0, xc - bx0), trackH);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (let y = top; y < bottom; y += 14) {
        ctx.beginPath();
        ctx.arc(xb + 4 + Math.sin(y + clock * 2) * 3, y + 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // biển báo chuyển chặng: lên bờ leo hải đăng
      if (xb > -120 && xb < w + 120) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(xc - 2, top - 28, 4, 28);
        ctx.fillStyle = '#fef08a';
        rr(ctx, xc - 66, top - 52, 132, 24, 6);
        ctx.fill();
        ctx.strokeStyle = '#1b1340';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '700 12px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1b1340';
        ctx.fillText('🗼 LEO HẢI ĐĂNG ↑', xc, top - 40);
      }
    }
    const xEnd = X(1) + 400;
    if (xc < w) {
      const x0 = Math.max(0, xc);
      const rock = ctx.createLinearGradient(0, top, 0, bottom);
      rock.addColorStop(0, '#9ca3af');
      rock.addColorStop(1, '#6b7280');
      ctx.fillStyle = rock;
      ctx.fillRect(x0, top, xEnd - x0, trackH);
      // bậc thang chéo
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, top, xEnd - x0, trackH);
      ctx.clip();
      const slope = -climbH / ((1 - CLIMB_START) * ppu);
      ctx.strokeStyle = 'rgba(30,41,59,.45)';
      ctx.lineWidth = 3;
      for (let y = top - climbH; y < bottom + climbH; y += 16) {
        ctx.beginPath();
        ctx.moveTo(xc, y);
        ctx.lineTo(xc + (1 - CLIMB_START) * ppu, y + slope * (1 - CLIMB_START) * ppu);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,.25)';
      ctx.lineWidth = 1.5;
      const stepPx = 30;
      for (let x = xc; x < xEnd; x += stepPx) {
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();
      }
      ctx.restore();
    }

    // mốc %
    ctx.font = 'bold 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let m = 1; m < 10; m++) {
      const mx = X(m / 10);
      if (mx < -40 || mx > w + 40) continue;
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.fillText(`${m * 10}%`, mx, bottom + 6);
    }

    // vạch xuất phát
    this.line(ctx, X(0), top, trackH, 8);
    ctx.font = '700 16px Bungee, Fredoka, sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    const sx0 = X(0);
    if (sx0 > -200 && sx0 < w + 200) ctx.fillText('⚓ XUẤT PHÁT', sx0, top - 30);

    // ----- Hải đăng (đích) -----
    const fx = X(1);
    const tw = clamp(trackH * 0.4, 70, 170);
    if (fx > -tw - 100 && fx < w + 100) {
      const tx0 = fx;
      const tTop = 8;
      const tBot = bottom + 10;
      // thân tháp
      const topW = tw * 0.62;
      ctx.beginPath();
      ctx.moveTo(tx0, tBot);
      ctx.lineTo(tx0 + (tw - topW) / 2, tTop + 46);
      ctx.lineTo(tx0 + (tw + topW) / 2, tTop + 46);
      ctx.lineTo(tx0 + tw, tBot);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#fff';
      ctx.fillRect(tx0, tTop, tw, tBot - tTop);
      ctx.fillStyle = '#ef4444';
      const bandH = (tBot - tTop - 46) / 6;
      for (let i = 0; i < 6; i += 2) ctx.fillRect(tx0, tTop + 46 + i * bandH + bandH, tw, bandH);
      ctx.restore();
      ctx.strokeStyle = '#1b1340';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx0, tBot);
      ctx.lineTo(tx0 + (tw - topW) / 2, tTop + 46);
      ctx.lineTo(tx0 + (tw + topW) / 2, tTop + 46);
      ctx.lineTo(tx0 + tw, tBot);
      ctx.stroke();
      // ban công + đèn
      ctx.fillStyle = '#374151';
      ctx.fillRect(tx0 + (tw - topW) / 2 - 8, tTop + 40, topW + 16, 8);
      const lampX = tx0 + tw / 2;
      ctx.fillStyle = '#fde047';
      rr(ctx, lampX - topW * 0.3, tTop + 18, topW * 0.6, 24, 4);
      ctx.fill();
      ctx.strokeStyle = '#1b1340';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(lampX - topW * 0.38, tTop + 18);
      ctx.lineTo(lampX, tTop);
      ctx.lineTo(lampX + topW * 0.38, tTop + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // chùm sáng quét
      const beam = Math.sin(clock * 2);
      ctx.fillStyle = `rgba(253,224,71,${0.15 + Math.abs(beam) * 0.3})`;
      ctx.beginPath();
      const dir = beam > 0 ? 1 : -1;
      const len = 40 + Math.abs(beam) * 260;
      ctx.moveTo(lampX, tTop + 30);
      ctx.lineTo(lampX + dir * len, tTop + 6);
      ctx.lineTo(lampX + dir * len, tTop + 56);
      ctx.fill();
      // cửa + biển đích
      ctx.fillStyle = '#7c2d12';
      rr(ctx, tx0 + 4, bottom - 22, 22, 32, 11);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(tx0 + 6, tTop + 70, tw - 12, 26);
      ctx.strokeStyle = '#1b1340';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx0 + 6, tTop + 70, tw - 12, 26);
      ctx.fillStyle = '#1b1340';
      ctx.font = `700 ${clamp(tw * 0.13, 11, 18)}px Bungee, Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ĐÍCH 🏁', tx0 + tw / 2, tTop + 84);
      // 3 phần thưởng chờ ở đỉnh hải đăng
      ctx.font = `${clamp(tw * 0.22, 18, 30)}px ${EMOJI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const bobPrize = Math.sin(clock * 4) * 3;
      ctx.fillText('🍾', tx0 + tw * 0.25, tTop + 42 + bobPrize);
      ctx.fillText('🍺', tx0 + tw * 0.52, tTop + 40 - bobPrize);
      ctx.fillText('🍶', tx0 + tw * 0.78, tTop + 42 + bobPrize);
    }
    this.line(ctx, X(1), top, trackH, 12);

    if (!engine) return;

    // ----- Cá heo thi thoảng nhảy qua mặt biển -----
    this.nextDolphin -= dt;
    if (this.nextDolphin <= 0) {
      const seaVisible = this.camLeft < SEA_END - 0.06;
      if (seaVisible && this.dolphins.length < 4) {
        const viewLeft = Math.max(0.02, this.camLeft);
        const viewRight = Math.min(SEA_END - 0.06, this.camLeft + this.span);
        if (viewRight > viewLeft) this.spawnDolphins((viewLeft + viewRight) / 2);
      }
      this.nextDolphin = 3.2 + Math.random() * 2.6;
    }

    const activeDolphins: Dolphin[] = [];
    for (const d of this.dolphins) {
      d.age += dt;
      if (d.age > d.dur) continue;
      activeDolphins.push(d);
      if (d.age < 0) continue;
      d.p += d.vp * dt;
      if (d.p < 0 || d.p >= SEA_END - 0.015) continue;
      const t = d.age / d.dur; // 0..1
      const waterY = top + d.baseY * trackH;
      const dx = X(d.p);
      if (dx < -100 || dx > w + 100) continue;

      // bóng cá heo dưới nước
      ctx.fillStyle = 'rgba(3,105,161,.28)';
      ctx.beginPath();
      ctx.ellipse(dx, waterY + 6, 22 * d.scale, 5 * d.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // nhảy theo parabol
      const arc = Math.sin(t * Math.PI);
      const dy = waterY - arc * d.amp;
      // góc chúc mũi lên khi bật, chúi xuống khi lao vào nước
      const slope = Math.cos(t * Math.PI);
      const angle = -slope * 0.62;
      const dir: 1 | -1 = d.vp >= 0 ? 1 : -1;

      // bắn bọt nước lúc nhảy lên & đáp xuống
      if (t > 0.04 && !d.splashedOut) {
        d.splashedOut = true;
        for (let k = 0; k < 8; k++) {
          this.particles.push({
            x: d.p,
            y: waterY,
            vx: (Math.random() - 0.5) * 0.025,
            vy: -40 - Math.random() * 60,
            life: 0,
            max: 0.45 + Math.random() * 0.25,
            size: 3.5 + Math.random() * 3.5,
            color: k % 2 ? '#fff' : '#bae6fd',
            kind: 'foam',
          });
        }
      }
      if (t > 0.9 && !d.splashedIn) {
        d.splashedIn = true;
        for (let k = 0; k < 9; k++) {
          this.particles.push({
            x: d.p,
            y: waterY,
            vx: (Math.random() - 0.5) * 0.03,
            vy: -45 - Math.random() * 70,
            life: 0,
            max: 0.5 + Math.random() * 0.25,
            size: 4 + Math.random() * 4,
            color: k % 2 ? '#fff' : '#e0f2fe',
            kind: 'foam',
          });
        }
      }

      // mờ nhẹ sát lúc chui lên / lặn xuống
      ctx.save();
      ctx.globalAlpha = clamp(arc * 4.5, 0, 1);
      drawDolphin(ctx, dx, dy, angle, dir, d.scale, clock);
      ctx.restore();
    }
    this.dolphins = activeDolphins;

    // ----- Phương tiện -----
    const n = engine.racers.length;
    const size = clamp(laneH * 1.05, 16, 56);
    const showAll = n <= 50 && laneH >= 13;
    const tags = (r: Racer) => showAll || r.place <= 10;

    const drawOne = (r: Racer) => {
      const cx = X(r.p) - size * 0.6;
      if (cx < -120 || cx > w + 120) return;
      const y = top + (r.lane + 0.5) * laneH + r.stack * 3 + climbOff(r.p);
      const seaZone = r.p < SEA_END;
      const fancy = n <= 40 || r.place <= 10;
      if (fancy) {
        if (r.turboT > 0 && this.particles.length < 700) {
          for (let k = 0; k < 2; k++) {
            this.particles.push({
              x: r.p - 0.002, y: y + (Math.random() - 0.5) * size * 0.25,
              vx: -0.05 - Math.random() * 0.05, vy: (Math.random() - 0.5) * 30,
              life: 0, max: 0.35 + Math.random() * 0.2, size: size * (0.14 + Math.random() * 0.14),
              color: seaZone ? '#e0f2fe' : Math.random() < 0.5 ? '#f97316' : '#fde047', kind: seaZone ? 'foam' : 'fire',
            });
          }
          if (Math.random() < 0.5)
            this.particles.push({
              x: r.p - 0.004, y, vx: -0.02, vy: -20 - Math.random() * 20, life: 0, max: 0.8,
              size: size * 0.25, color: '#cbd5e1', kind: 'smoke',
            });
        }
        if (seaZone && r.speed > 0 && Math.random() < 0.35 && this.particles.length < 700) {
          this.particles.push({
            x: r.p - 0.004, y: y + size * 0.4, vx: -0.02, vy: 0, life: 0, max: 0.6,
            size: size * 0.16, color: '#fff', kind: 'foam',
          });
        }
        if (r.stallT > 0 && Math.random() < 0.3 && this.particles.length < 700) {
          this.particles.push({
            x: r.p - 0.003, y: y - size * 0.2, vx: -0.01, vy: -30, life: 0, max: 0.9,
            size: size * 0.28, color: '#d1d5db', kind: 'smoke',
          });
        }
      }
      // bóng
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.beginPath();
      ctx.ellipse(cx, y + size * 0.42, size * 0.6, size * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      const wob = r.stallT > 0 ? Math.sin(clock * 30) * 1.5 : 0;
      drawVehicle(ctx, r, cx + wob, y, size, clock);

      if (tags(r)) {
        const fs = clamp(size * 0.42, 10, 17);
        ctx.font = `700 ${fs}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw2 = ctx.measureText(r.code).width + 12;
        const th = fs + 6;
        const tx = cx - size * 0.75 - tw2 / 2;
        ctx.fillStyle = r.place <= 3 ? '#facc15' : r.color;
        rr(ctx, tx - tw2 / 2, y - th / 2, tw2, th, th / 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#111827';
        ctx.stroke();
        ctx.fillStyle = r.place <= 3 ? '#111' : '#fff';
        ctx.fillText(r.code, tx, y + 1);
      }
      if (r.stallT > 0 && (n <= 50 || r.place <= 10)) {
        ctx.font = `${clamp(size * 0.9, 18, 40)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(r.stallIcon, cx, y - size * 0.55 - Math.abs(Math.sin(clock * 8)) * 6);
      } else if (r.turboT > 0 && (n <= 50 || r.place <= 10)) {
        ctx.font = `${clamp(size * 0.7, 14, 30)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('🔥', cx - size * 0.1, y - size * 0.55);
      }
      if (r.place === 1 && !r.finished && racing) {
        ctx.font = `${clamp(size * 0.6, 14, 28)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('👑', cx + size * 0.2, y - size * 0.75);
      }
      if (r.finished && r.place <= 3) {
        ctx.font = `${clamp(size * 0.9, 20, 42)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const prizeIcon = r.place === 1 ? '🍾' : r.place === 2 ? '🍺' : '🍶';
        ctx.fillText(prizeIcon, cx + size * 0.55, y - size * 0.15 + Math.sin(clock * 6 + r.place) * 2);
      }
    };

    for (const r of engine.drawOrder) if (r.place > 3) drawOne(r);
    for (let i = Math.min(2, n - 1); i >= 0; i--) drawOne(engine.order[i]);

    // ----- Hạt -----
    const alive: Particle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.max) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = p.life / p.max;
      ctx.globalAlpha = (1 - t) * (p.kind === 'smoke' ? 0.6 : 0.95);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(X(p.x), p.y, p.size * (p.kind === 'smoke' ? 0.6 + t : 1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
      alive.push(p);
    }
    ctx.globalAlpha = 1;
    this.particles = alive;

    // ----- Minimap -----
    const mx0 = 24;
    const mx1 = w - 24;
    const my = h - 16;
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    rr(ctx, mx0 - 8, my - 9, mx1 - mx0 + 16, 18, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx0, my);
    ctx.lineTo(mx1, my);
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mx0 + SEA_END * (mx1 - mx0), my);
    ctx.lineTo(mx1, my);
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    const cl = mx0 + clamp(this.camLeft, 0, 1) * (mx1 - mx0);
    const cr = mx0 + clamp(this.camLeft + this.span, 0, 1.05) * (mx1 - mx0);
    ctx.strokeRect(cl, my - 7, Math.max(6, cr - cl), 14);
    ctx.font = '13px ' + EMOJI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText('🗼', mx1 + 4, my);
    const dotR = n > 100 ? 2 : 3.5;
    for (const r of engine.racers) {
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(mx0 + clamp(r.p, 0, 1) * (mx1 - mx0), my + ((r.lane % 3) - 1) * 0.5, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    const l = engine.order[0];
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx0 + clamp(l.p, 0, 1) * (mx1 - mx0), my, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private line(ctx: CanvasRenderingContext2D, x: number, top: number, hgt: number, sq: number) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - sq, top, sq * 2, hgt);
    ctx.fillStyle = '#111';
    const rows = Math.ceil(hgt / sq);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        if ((r + c) % 2 === 0) ctx.fillRect(x - sq + c * sq, top + r * sq, sq, Math.min(sq, hgt - r * sq));
      }
    }
  }
}
