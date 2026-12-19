import { useEffect, useRef } from 'react';

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
}

const COLORS = ['#ff5d8f', '#ffd23f', '#3ddc97', '#38bdf8', '#a78bfa', '#fb923c', '#fff'];

/** Pháo giấy: nổ liên tiếp từ hai bên màn hình */
export default function Confetti({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    const t0 = last;
    let nextBurst = 0;
    const parts: P[] = [];
    const resize = () => {
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const burst = (fromLeft: boolean) => {
      for (let i = 0; i < 70; i++) {
        const ang = (fromLeft ? -Math.PI / 3 : (-2 * Math.PI) / 3) + (Math.random() - 0.5) * 0.9;
        const sp = 600 + Math.random() * 700;
        parts.push({
          x: fromLeft ? 0 : cv.width,
          y: cv.height * 0.85,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          w: 8 + Math.random() * 8,
          h: 5 + Math.random() * 6,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 14,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = (now - t0) / 1000;
      if (el < 6 && now >= nextBurst) {
        burst(true);
        burst(false);
        nextBurst = now + 700;
      }
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vy += 900 * dt;
        p.vx *= 0.99;
        p.vy *= 0.99;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y > cv.height + 40) {
          parts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.rot * 2));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (el < 6 || parts.length) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, cv.width, cv.height);
    };
  }, [active]);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[60]" />;
}
