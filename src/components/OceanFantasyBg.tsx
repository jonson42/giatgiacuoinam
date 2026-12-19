import type { UiSkin } from '../types';

/** Nền hiệu ứng sống động cho cả 2 giao diện: Ocean Fantasy & Thủy Cung San Hô */
export default function OceanFantasyBg({ skin = 'ocean' }: { skin?: UiSkin }) {
  if (skin === 'reef') return <ReefAmbientBg />;
  return <OceanAmbientBg />;
}

function OceanAmbientBg() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Sao & hạt sáng lơ lửng trên bầu trời */}
      <div className="absolute inset-x-0 top-0 h-[55%]">
        {[
          { left: '8%', top: '14%', d: '0s', s: 10 },
          { left: '19%', top: '28%', d: '0.9s', s: 8 },
          { left: '34%', top: '11%', d: '1.7s', s: 12 },
          { left: '49%', top: '20%', d: '0.4s', s: 9 },
          { left: '63%', top: '12%', d: '2.1s', s: 11 },
          { left: '72%', top: '26%', d: '1.3s', s: 7 },
          { left: '92%', top: '16%', d: '0.6s', s: 10 },
          { left: '26%', top: '44%', d: '2.5s', s: 8 },
          { left: '56%', top: '38%', d: '1.1s', s: 7 },
        ].map((st, i) => (
          <svg
            key={i}
            viewBox="0 0 24 24"
            width={st.s}
            height={st.s}
            className="fantasy-star absolute text-yellow-200"
            style={{ left: st.left, top: st.top, animationDelay: st.d }}
          >
            <path
              fill="currentColor"
              d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z"
            />
          </svg>
        ))}
      </div>

      {/* Tia sáng xoay từ ngọn hải đăng bên phải */}
      <div className="lighthouse-anchor absolute" style={{ right: '16.5%', top: '27.5%' }}>
        <div className="lighthouse-core absolute -left-8 -top-8 h-16 w-16 rounded-full bg-yellow-200/75 blur-xl" />
        <div className="lighthouse-beam-wrap absolute left-0 top-0 h-0 w-0">
          <div className="lighthouse-beam" />
          <div className="lighthouse-beam lighthouse-beam-back" />
        </div>
      </div>

      {/* Cá heo nhảy lên khỏi mặt nước và bơi ngang màn hình */}
      <div className="ocean-dolphin-1 absolute bottom-[12vh] left-0">
        <div className="ocean-dolphin-arc-1">
          <DolphinSvg className="h-12 w-24 drop-shadow-[0_4px_10px_rgba(3,105,161,0.5)] md:h-14 md:w-28" />
        </div>
      </div>
      <div className="ocean-dolphin-2 absolute bottom-[16vh] right-0">
        <div className="ocean-dolphin-arc-2">
          <DolphinSvg flipped className="h-10 w-20 drop-shadow-[0_4px_10px_rgba(3,105,161,0.45)] md:h-12 md:w-24" />
        </div>
      </div>

      {/* 3 lớp sóng biển chuyển động liên tục ở đáy màn hình */}
      <div className="absolute inset-x-0 bottom-0 h-32 md:h-40">
        <svg className="wave-layer wave-slow absolute bottom-8 left-0 h-20 w-[200%]" viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path fill="rgba(56, 189, 248, 0.36)" d="M0,60 C180,10 360,110 540,60 C720,10 900,110 1080,60 C1260,10 1350,90 1440,60 L1440,120 L0,120 Z" />
          <path fill="rgba(186, 230, 253, 0.25)" d="M0,60 C180,10 360,110 540,60 C720,10 900,110 1080,60 C1260,10 1350,90 1440,60 L1440,68 C1350,98 1260,18 1080,68 C900,118 720,18 540,68 C360,118 180,18 0,68 Z" />
        </svg>
        <svg className="wave-layer wave-mid absolute bottom-3 left-0 h-20 w-[200%]" viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path fill="rgba(2, 132, 199, 0.52)" d="M0,50 C160,105 320,5 480,50 C640,95 800,5 960,50 C1120,95 1280,5 1440,50 L1440,120 L0,120 Z" />
          <path fill="rgba(224, 242, 254, 0.32)" d="M0,50 C160,105 320,5 480,50 C640,95 800,5 960,50 C1120,95 1280,5 1440,50 L1440,58 C1280,13 1120,103 960,58 C800,13 640,103 480,58 C320,13 160,113 0,58 Z" />
        </svg>
        <svg className="wave-layer wave-fast absolute bottom-0 left-0 h-16 w-[200%]" viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path fill="rgba(3, 105, 161, 0.68)" d="M0,65 C120,25 240,105 360,65 C480,25 600,105 720,65 C840,25 960,105 1080,65 C1200,25 1320,105 1440,65 L1440,120 L0,120 Z" />
          <path fill="rgba(255, 255, 255, 0.38)" d="M0,65 C120,25 240,105 360,65 C480,25 600,105 720,65 C840,25 960,105 1080,65 C1200,25 1320,105 1440,65 L1440,72 C1320,112 1200,32 1080,72 C960,112 840,32 720,72 C600,112 480,32 360,72 C240,112 120,32 0,72 Z" />
        </svg>
      </div>
    </div>
  );
}

/** Giao diện Thủy Cung San Hô: tia nắng xuyên mặt nước, bong bóng ngọc trai bay lên, sứa tím lơ lửng, ánh đèn hải đăng vỏ sò */
function ReefAmbientBg() {
  const bubbles = [
    { left: '6%', s: 22, dur: '11s', d: '0s' },
    { left: '15%', s: 14, dur: '8.5s', d: '2.1s' },
    { left: '24%', s: 28, dur: '13s', d: '4.2s' },
    { left: '38%', s: 12, dur: '9.5s', d: '1.3s' },
    { left: '52%', s: 18, dur: '12s', d: '3.4s' },
    { left: '64%', s: 26, dur: '10.5s', d: '0.6s' },
    { left: '76%', s: 16, dur: '9s', d: '5s' },
    { left: '86%', s: 20, dur: '11.5s', d: '2.6s' },
    { left: '94%', s: 14, dur: '8s', d: '3.8s' },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Tia nắng dưới đáy biển đung đưa nhẹ */}
      <div className="reef-rays absolute inset-x-0 top-0 h-[75%] overflow-hidden">
        {[
          { left: '12%', w: '160px', d: '0s' },
          { left: '30%', w: '210px', d: '1.8s' },
          { left: '48%', w: '180px', d: '0.7s' },
          { left: '66%', w: '150px', d: '2.4s' },
        ].map((r, i) => (
          <div
            key={i}
            className="reef-ray absolute -top-10 h-[120%]"
            style={{ left: r.left, width: r.w, animationDelay: r.d }}
          />
        ))}
      </div>

      {/* Ánh sáng ấm phát ra từ hải đăng vỏ sò bên phải */}
      <div className="lighthouse-anchor absolute" style={{ right: '17.5%', top: '24%' }}>
        <div className="lighthouse-core absolute -left-14 -top-14 h-28 w-28 rounded-full bg-yellow-100/70 blur-2xl" />
        <div className="lighthouse-beam-wrap absolute left-0 top-0 h-0 w-0">
          <div className="lighthouse-beam" />
          <div className="lighthouse-beam lighthouse-beam-back" />
        </div>
      </div>

      {/* Sứa pastel lơ lửng dễ thương */}
      <div className="reef-jelly absolute left-[9%] top-[36%]">
        <JellySvg color="#c4b5fd" size={44} />
      </div>
      <div className="reef-jelly absolute right-[28%] top-[24%]" style={{ animationDelay: '1.6s' }}>
        <JellySvg color="#fbcfe8" size={32} />
      </div>

      {/* Bong bóng ngọc trai bay lên liên tục */}
      {bubbles.map((b, i) => (
        <div
          key={i}
          className="reef-bubble absolute -bottom-10 rounded-full"
          style={{
            left: b.left,
            width: b.s,
            height: b.s,
            animationDuration: b.dur,
            animationDelay: b.d,
          }}
        />
      ))}
    </div>
  );
}

function JellySvg({ color, size }: { color: string; size: number }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 60 72" className="opacity-85 drop-shadow-[0_0_12px_rgba(255,255,255,0.65)]">
      <path d="M18 34 Q14 50 20 66" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      <path d="M30 35 Q28 52 32 68" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      <path d="M42 34 Q46 50 40 66" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      <path d="M8 32 C8 12 20 6 30 6 C40 6 52 12 52 32 Q42 38 30 34 Q18 38 8 32 Z" fill={color} stroke="#fff" strokeWidth="2.2" />
      <ellipse cx="22" cy="18" rx="6" ry="3.2" transform="rotate(-25 22 18)" fill="#fff" opacity="0.6" />
    </svg>
  );
}

function DolphinSvg({ flipped = false, className = '' }: { flipped?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 60"
      className={className}
      style={flipped ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d="M18 32 Q6 18 2 16 Q10 29 4 44 Q11 40 20 34 Z" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.5" />
      <path d="M52 20 Q58 4 44 6 Q46 15 41 21 Z" fill="#0369a1" stroke="#bae6fd" strokeWidth="1.3" />
      <path
        d="M108 32 Q94 16 62 18 Q34 20 16 32 Q34 42 64 41 Q88 40 100 35 L112 34 Z"
        fill="#38bdf8"
        stroke="#e0f2fe"
        strokeWidth="1.6"
      />
      <path d="M98 34 Q72 43 44 37 Q66 31 94 31 Z" fill="#f0f9ff" opacity="0.9" />
      <path d="M64 34 Q58 48 48 47 Q54 39 58 34 Z" fill="#0284c7" />
      <circle cx="88" cy="28" r="2.6" fill="#0f172a" />
      <circle cx="89" cy="27.2" r="0.9" fill="#fff" />
      <path d="M92 34 Q99 35.5 107 33" fill="none" stroke="#0c4a6e" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="14" cy="44" r="2.2" fill="#e0f2fe" opacity="0.9" />
      <circle cx="24" cy="48" r="1.6" fill="#fff" opacity="0.85" />
    </svg>
  );
}
