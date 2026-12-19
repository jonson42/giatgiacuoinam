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
  const climbing = r.p >= SEA_END;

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
    // Nhân vật chibi dễ thương chạy lên bãi cát & leo bậc thang hải đăng
    const fast = r.turboT > 0 ? 1.8 : r.stallT > 0 ? 0 : 1;
    const sw = fast ? Math.sin(r.phase * 0.3 + clock * 11 * fast) : 0;
    const bounce = fast ? -Math.abs(sw) * 2.5 : 0;
    ctx.translate(0, bounce);
    if (fast) ctx.rotate(0.08);

    // Tay sau
    ctx.strokeStyle = '#fcd9b6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-sw * 8, 1);
    ctx.stroke();
    ctx.fillStyle = '#fcd9b6';
    ctx.beginPath();
    ctx.arc(-sw * 8, 1, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Chân sau (quần xanh + giày trắng đỏ)
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-1, 2);
    ctx.lineTo(-1 - sw * 8, 11);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    rr(ctx, -5 - sw * 8, 9.5, 8.5, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-4 - sw * 8, 12.2, 6.5, 1.8);

    // Chân trước (quần xanh + giày trắng đỏ)
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(1 + sw * 8, 11);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    rr(ctx, -3 + sw * 8, 9.5, 8.5, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-2 + sw * 8, 12.2, 6.5, 1.8);

    // Thân áo thun màu riêng của tay đua
    ctx.fillStyle = r.color;
    ctx.strokeStyle = '#122048';
    ctx.lineWidth = 1.5;
    rr(ctx, -7, -11, 14, 15, 5);
    ctx.fill();
    ctx.stroke();
    // Cổ áo trắng nhỏ xinh
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, -10.5, 3.8, 0, Math.PI);
    ctx.fill();

    // Tay trước vung khỏe
    ctx.strokeStyle = '#fcd9b6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(1, -8);
    ctx.lineTo(2 + sw * 9, 1);
    ctx.stroke();
    ctx.fillStyle = '#fcd9b6';
    ctx.strokeStyle = '#122048';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(2 + sw * 9, 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Đầu chibi to dễ thương
    ctx.fillStyle = '#fde2c4';
    ctx.strokeStyle = '#122048';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(1, -20.5, 9.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (r.kind === 'swim') {
      // Giữ mũ bơi & kính bơi cho liền mạch khi từ dưới biển chạy lên bờ
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(1, -22, 10, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.ellipse(6.5, -21, 3.8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Tóc đen bồng bềnh dễ thương
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, -22.5, 10.2, Math.PI * 0.78, Math.PI * 2.08);
      ctx.quadraticCurveTo(8, -24, 5, -21);
      ctx.quadraticCurveTo(1, -25, -4, -21);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(-2, -28, 4, 1.8, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mắt long lanh & má hồng
    ctx.fillStyle = 'rgba(251,113,133,0.55)';
    ctx.beginPath();
    ctx.ellipse(1.5, -17.5, 2.1, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (r.stallT > 0) {
      ctx.strokeStyle = '#122048';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4, -22);
      ctx.lineTo(7, -19);
      ctx.moveTo(7, -22);
      ctx.lineTo(4, -19);
      ctx.stroke();
    } else if (r.kind !== 'swim') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(5.5, -20.2, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(6.1, -20.8, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nụ cười tươi
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(5, -16.8, 2.3, 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else if (r.kind === 'swim') {
    // Người bơi tự do vui nhộn (quạt tay, đập chân, mũ bơi & kính bơi)
    const fast = r.turboT > 0 ? 2.4 : r.stallT > 0 ? 0.2 : 1;
    const stroke = (r.phase * 0.28 + clock * 4 * fast) * (r.stallT > 0 ? 0.5 : 1);
    const kick = Math.sin(clock * 18 * fast + r.lane * 2);
    const bob = Math.sin(clock * 5 + r.lane) * 1.8;
    ctx.translate(0, bob);

    // chùm bọt nước tung trắng xóa phía sau giống ảnh mẫu
    ctx.fillStyle = 'rgba(224,242,254,0.85)';
    ctx.beginPath();
    ctx.ellipse(-20, 7 + kick * 1.2, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(-16, 5 - kick * 1.2, 11, 3.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-28, 2 + kick * 3, 2.5, 0, Math.PI * 2);
    ctx.arc(-24, -1 - kick * 2, 2, 0, Math.PI * 2);
    ctx.fill();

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

    // mũ bơi màu riêng có ánh bóng
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(14, -6, 10.2, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(11, -11, 4.5, 2, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // má hồng dễ thương
    ctx.fillStyle = 'rgba(251,113,133,0.6)';
    ctx.beginPath();
    ctx.ellipse(16.5, 0.5, 2.4, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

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
    // Ca nô du thuyền thể thao sang xịn (thân màu riêng, mui trắng, kính tối phản chiếu, phao cam & lan can mũi)
    const bob = Math.sin(clock * 5 + r.lane) * 1.4;
    const moving = r.speed > 0;
    ctx.translate(0, bob - (moving ? 1.5 : 0));
    if (moving) ctx.rotate(-0.045);

    // Bọt nước trắng xóa phía đuôi & dọc mạn thuyền
    if (moving) {
      const sp = Math.sin(clock * 14 + r.lane) * 2;
      ctx.fillStyle = 'rgba(224,242,254,0.85)';
      ctx.beginPath();
      ctx.ellipse(-28, 12, 17 + sp * 0.6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.ellipse(-20, 12.5, 16, 3.8, -0.05, 0, Math.PI * 2);
      ctx.ellipse(2, 13.5, 18, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-40 - sp * 0.5, 9, 2.4, 0, Math.PI * 2);
      ctx.arc(-36, 6 + sp * 0.3, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ăng-ten & radar nhỏ trên nóc cabin
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(-18, -22);
    ctx.moveTo(-6, -15);
    ctx.lineTo(-7, -21);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    rr(ctx, -11, -18, 9, 3.5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Boong trắng trên & phần mui khí động học
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-29, 2);
    ctx.lineTo(-27, -3);
    ctx.lineTo(-14, -4);
    ctx.quadraticCurveTo(-8, -14, 1, -14);
    ctx.lineTo(13, -12);
    ctx.quadraticCurveTo(21, -7, 25, -2);
    ctx.lineTo(31, -1);
    ctx.lineTo(29, 4);
    ctx.lineTo(-28, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đường viền màu đồng bộ trên nóc cabin
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, -11.5);
    ctx.quadraticCurveTo(-2, -14.5, 8, -12.5);
    ctx.stroke();

    // Kính chắn gió & cửa sổ bên tối màu có vệt phản chiếu
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(-4, -10.5);
    ctx.lineTo(7, -10);
    ctx.quadraticCurveTo(13, -7, 15, -3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(186,230,253,0.68)';
    ctx.beginPath();
    ctx.moveTo(-3, -9.8);
    ctx.lineTo(2, -9.8);
    ctx.lineTo(-1, -4);
    ctx.lineTo(-5.5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6.5, -9.2);
    ctx.lineTo(10.5, -7.2);
    ctx.lineTo(12, -3.5);
    ctx.lineTo(7.5, -3.6);
    ctx.closePath();
    ctx.fill();

    // Thân dưới sơn màu riêng của từng tay đua
    ctx.fillStyle = r.color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-29, 4);
    ctx.lineTo(31, 0);
    ctx.quadraticCurveTo(28, 10, 18, 13.5);
    ctx.lineTo(-26, 12.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bóng chìm đáy mạn thuyền tạo khối 3D
    ctx.fillStyle = 'rgba(15,23,42,0.34)';
    ctx.beginPath();
    ctx.moveTo(-27, 9);
    ctx.lineTo(24, 7.5);
    ctx.quadraticCurveTo(21, 12, 16, 13.5);
    ctx.lineTo(-26, 12.5);
    ctx.closePath();
    ctx.fill();

    // Dải trắng mảnh ngăn cách boong & thân + cửa sổ mạn thuyền
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-29, 3.8);
    ctx.lineTo(30.5, 0.2);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(2, 5.6, 4.2, 1.3, -0.05, 0, Math.PI * 2);
    ctx.ellipse(11, 4.9, 2.8, 1.1, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Lan can inox phía mũi
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(14, -4);
    ctx.lineTo(28, -5.5);
    ctx.lineTo(30, -1);
    ctx.moveTo(19, -4.5);
    ctx.lineTo(19, -1);
    ctx.moveTo(24.5, -5);
    ctx.lineTo(24.5, -1);
    ctx.stroke();

    // Phao cứu sinh cam trắng đặc trưng ở mạn sau
    ctx.save();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(-20, 4.5, 3.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    for (let a = 0; a < 4; a++) {
      ctx.beginPath();
      ctx.arc(-20, 4.5, 3.7, a * (Math.PI / 2) + 0.25, a * (Math.PI / 2) + 0.65);
      ctx.stroke();
    }
    ctx.restore();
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

  draw(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    engine: RaceEngine | null,
    dt: number,
    racing: boolean,
    skin: 'ocean' | 'reef' = 'ocean',
  ) {
    this.clock += dt;
    const isReef = skin === 'reef';
    const top = 86;
    const bottom = h - 62;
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

    // ----- Trời nhiệt đới / mặt nước thủy cung nhìn từ dưới -----
    const sky = ctx.createLinearGradient(0, 0, 0, top);
    if (isReef) {
      sky.addColorStop(0, '#0ea5e9');
      sky.addColorStop(0.55, '#67e8f9');
      sky.addColorStop(1, '#cffafe');
    } else {
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.55, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, top);

    // Mặt trời ấm áp
    const sunGrad = ctx.createRadialGradient(w * 0.14, 18, 6, w * 0.14, 18, 90);
    sunGrad.addColorStop(0, 'rgba(255,250,205,0.95)');
    sunGrad.addColorStop(0.4, 'rgba(253,224,71,0.35)');
    sunGrad.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.14, 18, 90, 0, Math.PI * 2);
    ctx.fill();

    // Mây trắng bồng bềnh
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (let i = 0; i < 6; i++) {
      const L = w + 340;
      const cx = ((((i * 290 + 90 - worldPx * 0.12 + clock * 5) % L) + L) % L) - 170;
      ctx.beginPath();
      ctx.ellipse(cx, 26 + (i % 3) * 14, 52, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 22, 22 + (i % 3) * 14, 26, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22, 18 + (i % 3) * 14, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Đảo xanh xa mờ ở đường chân trời
    const islStep = 340;
    const isl0 = Math.floor((worldPx * 0.18) / islStep);
    for (let i = isl0 - 1; i < isl0 + w / islStep + 2; i++) {
      const ix = i * islStep - worldPx * 0.18 + hash(i + 2) * 110;
      const iw = 65 + hash(i + 9) * 65;
      const ih = 20 + hash(i + 4) * 20;
      ctx.fillStyle = i % 2 ? 'rgba(14,165,233,0.42)' : 'rgba(56,189,248,0.48)';
      ctx.beginPath();
      ctx.moveTo(ix - iw, top);
      ctx.quadraticCurveTo(ix, top - ih * 1.6, ix + iw, top);
      ctx.closePath();
      ctx.fill();
    }

    // Hải âu trắng
    const step = 180;
    const i0 = Math.floor((worldPx * 0.5) / step);
    for (let i = i0 - 1; i < i0 + w / step + 2; i++) {
      const gx = i * step - worldPx * 0.5 + hash(i) * 80 + Math.sin(clock * 1.6 + i) * 12;
      const gy = 22 + hash(i + 5) * 32 + Math.sin(clock * 2.8 + i) * 5;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(gx - 9, gy);
      ctx.quadraticCurveTo(gx - 4, gy - 8 + Math.sin(clock * 8 + i) * 3, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 8 + Math.sin(clock * 8 + i) * 3, gx + 9, gy);
      ctx.stroke();
    }

    // ----- Biển xanh pha lê / Thủy cung san hô pastel -----
    const sea = ctx.createLinearGradient(0, top, 0, h);
    if (isReef) {
      sea.addColorStop(0, '#22d3ee');
      sea.addColorStop(0.45, '#0ea5e9');
      sea.addColorStop(0.85, '#67e8f9');
      sea.addColorStop(1, '#fde68a');
    } else {
      sea.addColorStop(0, '#0ea5e9');
      sea.addColorStop(0.28, '#0284c7');
      sea.addColorStop(0.75, '#0369a1');
      sea.addColorStop(1, '#075985');
    }
    ctx.fillStyle = sea;
    ctx.fillRect(0, top, w, h - top);

    // Tia nắng chiếu xuyên nước & san hô pastel cho chế độ Thủy Cung
    if (isReef) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const rx = w * (0.14 + i * 0.22) + Math.sin(clock * 0.7 + i) * 18;
        const rg = ctx.createLinearGradient(rx, 0, rx + 70, bottom);
        rg.addColorStop(0, 'rgba(255,255,255,0.34)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 90, 0);
        ctx.lineTo(rx + 170, bottom);
        ctx.lineTo(rx + 30, bottom);
        ctx.closePath();
        ctx.fill();
      }
      // San hô hồng/tím/cam pastel dọc đáy cát
      const coralColors = ['#f9a8d4', '#c4b5fd', '#fda4af', '#67e8f9', '#fdba74'];
      const cStep = 130;
      const c0 = Math.floor(worldPx / cStep);
      for (let i = c0 - 1; i < c0 + w / cStep + 2; i++) {
        const cx = i * cStep - worldPx + hash(i + 7) * 50;
        const col = coralColors[Math.abs(i) % coralColors.length];
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(cx, bottom + 6, 18, 26, -0.2, Math.PI, Math.PI * 2);
        ctx.ellipse(cx + 14, bottom + 6, 14, 20, 0.25, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      // Bong bóng nước trôi lên nhẹ nhàng
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) {
        const bx = (((hash(i * 11) * 1600 - worldPx * 0.4) % w) + w) % w;
        const by = bottom - (((clock * 28 + hash(i * 17) * trackH) % trackH) + trackH) % trackH;
        const br = 3 + hash(i * 23) * 6;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Đường sáng mặt trời lấp lánh trên đường chân trời
    ctx.fillStyle = 'rgba(186,230,253,0.45)';
    ctx.fillRect(0, top, w, 4);

    // Sóng & vệt nước lấp lánh kiểu hoạt hình
    for (let y = top + 12, k = 0; y < h; y += 26, k++) {
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(186,230,253,0.28)' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = k % 2 === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 18) {
        const wx = x + worldPx;
        const yy = y + Math.sin(wx * 0.025 + clock * 2.1 + k) * 3.5;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Lấp lánh nắng trên sóng
    ctx.fillStyle = 'rgba(224,242,254,0.45)';
    for (let i = 0; i < 18; i++) {
      const sx = (((hash(i * 19) * 1400 - worldPx * 0.9 + clock * 14) % w) + w) % w;
      const sy = top + 14 + hash(i * 31) * (trackH - 10);
      const sw = 12 + Math.sin(clock * 4 + i * 2) * 8;
      ctx.beginPath();
      ctx.ellipse(sx, sy, Math.max(4, sw), 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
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

    // ----- Bến xuất phát (cầu gỗ vàng ấm có trụ & dây thừng + phao cứu sinh) -----
    const xs = X(0);
    if (xs > 0) {
      // bóng nước dưới cầu gỗ
      ctx.fillStyle = 'rgba(7,40,86,0.4)';
      ctx.fillRect(0, bottom - 2, xs + 10, 14);
      const wood = ctx.createLinearGradient(0, top, xs, top);
      wood.addColorStop(0, '#b45309');
      wood.addColorStop(0.65, '#d97706');
      wood.addColorStop(1, '#f59e0b');
      ctx.fillStyle = wood;
      ctx.fillRect(0, top, xs, trackH);
      // ván gỗ ngang
      for (let y = top, idx = 0; y < bottom; y += 20, idx++) {
        if (idx % 2) {
          ctx.fillStyle = 'rgba(120,53,15,0.12)';
          ctx.fillRect(0, y, xs, Math.min(20, bottom - y));
        }
        ctx.strokeStyle = 'rgba(92,38,8,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(xs, y);
        ctx.stroke();
      }
      // lan can trụ gỗ & dây thừng phía trên
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let px = 14; px < xs - 6; px += 76) {
        const nx = Math.min(xs - 8, px + 76);
        ctx.moveTo(px, top - 16);
        ctx.quadraticCurveTo((px + nx) / 2, top - 6, nx, top - 16);
      }
      ctx.stroke();
      for (let px = 14; px < xs; px += 76) {
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        rr(ctx, px - 6, top - 28, 12, 32, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(px, top - 28, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // phao cứu sinh trắng-đỏ ở góc cầu gỗ
      if (xs > 60) {
        const lx = Math.max(28, xs - 46);
        const ly = top + 20;
        ctx.save();
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#fff';
        ctx.beginPath();
        ctx.arc(lx, ly, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        for (let a = 0; a < 4; a++) {
          ctx.beginPath();
          ctx.arc(lx, ly, 12, a * (Math.PI / 2) + 0.15, a * (Math.PI / 2) + 0.72);
          ctx.stroke();
        }
        ctx.restore();
      }
      // biển "XUẤT PHÁT" gọn gàng
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      const bw = Math.min(148, xs - 16);
      if (bw > 70) {
        rr(ctx, Math.max(8, xs - bw - 12), top - 56, bw, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.font = '700 12px Bungee, Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText('🏁 XUẤT PHÁT', Math.max(8, xs - bw - 12) + bw / 2, top - 42);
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

    // vạch xuất phát kẻ caro sắc nét
    this.line(ctx, X(0), top, trackH, 9);

    // ----- Hải đăng (đích) -----
    const fx = X(1);
    const tw = clamp(trackH * 0.4, 70, 170);
    if (fx > -tw - 100 && fx < w + 100) {
      const tx0 = fx;
      const tTop = 8;
      const tBot = bottom + 10;
      // đồi cỏ xanh mướt dưới chân hải đăng
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(tx0 - 46, top + 6);
      ctx.quadraticCurveTo(tx0 - 14, top - 28, tx0 + tw * 0.5, top - 16);
      ctx.quadraticCurveTo(tx0 + tw + 24, top - 30, tx0 + tw + 68, top + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(tx0 - 18, top + 4, 18, Math.PI, Math.PI * 2);
      ctx.arc(tx0 + tw + 18, top + 4, 22, Math.PI, Math.PI * 2);
      ctx.fill();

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
      ctx.fillStyle = isReef ? '#fef3c7' : '#fff';
      ctx.fillRect(tx0, tTop, tw, tBot - tTop);
      ctx.fillStyle = isReef ? '#d8b4fe' : '#ef4444';
      const bandH = (tBot - tTop - 46) / 6;
      for (let i = 0; i < 6; i += 2) ctx.fillRect(tx0, tTop + 46 + i * bandH + bandH, tw, bandH);
      ctx.restore();
      ctx.strokeStyle = isReef ? '#7e22ce' : '#1b1340';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx0, tBot);
      ctx.lineTo(tx0 + (tw - topW) / 2, tTop + 46);
      ctx.lineTo(tx0 + (tw + topW) / 2, tTop + 46);
      ctx.lineTo(tx0 + tw, tBot);
      ctx.stroke();
      // ban công + đèn
      ctx.fillStyle = isReef ? '#c084fc' : '#374151';
      ctx.fillRect(tx0 + (tw - topW) / 2 - 8, tTop + 40, topW + 16, 8);
      const lampX = tx0 + tw / 2;
      ctx.fillStyle = '#fde047';
      rr(ctx, lampX - topW * 0.3, tTop + 18, topW * 0.6, 24, 4);
      ctx.fill();
      ctx.strokeStyle = isReef ? '#7e22ce' : '#1b1340';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = isReef ? '#d8b4fe' : '#dc2626';
      ctx.beginPath();
      ctx.moveTo(lampX - topW * 0.38, tTop + 18);
      ctx.lineTo(lampX, tTop);
      ctx.lineTo(lampX + topW * 0.38, tTop + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (isReef) {
        // viên ngọc trai trên đỉnh hải đăng vỏ sò
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(lampX, tTop, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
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
    const size = clamp(laneH * 1.65, 30, 68);
    const showAll = n <= 50 && laneH >= 13;
    const tags = (r: Racer) => showAll || r.place <= 10;

    const drawOne = (r: Racer) => {
      const cx = X(r.p) - size * 0.6;
      if (cx < -120 || cx > w + 120) return;
      const y = top + (r.lane + 0.5) * laneH + r.stack * 3 + climbOff(r.p);
      const seaZone = r.p < SEA_END;
      const fancy = n <= 40 || r.place <= 10;
      if (fancy) {
        if (r.turboT > 0 && this.particles.length < 500) {
          this.particles.push({
            x: r.p - 0.002,
            y: y + (Math.random() - 0.5) * size * 0.22,
            vx: -0.04 - Math.random() * 0.04,
            vy: (Math.random() - 0.5) * 18,
            life: 0,
            max: 0.24 + Math.random() * 0.14,
            size: size * (seaZone ? 0.09 : 0.075),
            color: seaZone ? '#e0f2fe' : Math.random() < 0.5 ? '#fde047' : '#fb923c',
            kind: seaZone ? 'foam' : 'fire',
          });
          if (Math.random() < 0.35)
            this.particles.push({
              x: r.p - 0.004, y, vx: -0.015, vy: -14 - Math.random() * 14, life: 0, max: 0.45,
              size: size * 0.1, color: seaZone ? '#e0f2fe' : '#e2e8f0', kind: 'smoke',
            });
        }
        if (seaZone && r.speed > 0 && Math.random() < 0.28 && this.particles.length < 500) {
          this.particles.push({
            x: r.p - 0.004, y: y + size * 0.36, vx: -0.02, vy: 0, life: 0, max: 0.45,
            size: size * 0.09, color: '#fff', kind: 'foam',
          });
        }
        if (r.stallT > 0 && Math.random() < 0.22 && this.particles.length < 500) {
          this.particles.push({
            x: r.p - 0.003, y: y - size * 0.2, vx: -0.01, vy: -22, life: 0, max: 0.55,
            size: size * 0.12, color: '#e2e8f0', kind: 'smoke',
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
        const fs = clamp(size * 0.36, 10, 15);
        ctx.font = `700 ${fs}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw2 = ctx.measureText(r.code).width + 16;
        const th = fs + 8;
        // Nhãn trắng viền màu nổi bật ngay phía trên đầu xe/người bơi
        const tx = cx;
        const ty = y - size * 0.62 - th / 2;
        ctx.fillStyle = 'rgba(255,255,255,0.96)';
        rr(ctx, tx - tw2 / 2, ty - th / 2, tw2, th, th / 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = r.place === 1 ? '#dc2626' : r.color;
        ctx.stroke();
        ctx.fillStyle = '#122048';
        ctx.fillText(r.code, tx, ty + 0.5);
      }
      const tagFs = clamp(size * 0.36, 10, 15);
      const tagH = tagFs + 8;
      const iconBaseY = y - size * 0.62 - (tags(r) ? tagH + 3 : 2);
      if (r.stallT > 0 && (n <= 50 || r.place <= 10)) {
        ctx.font = `${clamp(size * 0.65, 16, 30)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(r.stallIcon, cx, iconBaseY - Math.abs(Math.sin(clock * 8)) * 5);
      } else if (r.turboT > 0 && (n <= 50 || r.place <= 10)) {
        ctx.font = `${clamp(size * 0.52, 14, 24)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('🔥', r.place === 1 && !r.finished && racing ? cx - 22 : cx, iconBaseY);
      }
      if (r.place === 1 && !r.finished && racing) {
        ctx.font = `${clamp(size * 0.58, 14, 26)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('👑', cx, iconBaseY);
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

    // ----- Minimap được vẽ trực tiếp bằng thanh HUD bóng bẩy phía dưới -----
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
