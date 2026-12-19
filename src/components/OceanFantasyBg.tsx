/** Nền hiệu ứng Ocean Fantasy sống động: tia sáng hải đăng xoay, sóng biển chuyển động liên tục, cá heo nhảy ngang màn hình, sao lấp lánh */
export default function OceanFantasyBg() {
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
        {/* Quầng đèn ấm tỏa sáng tại buồng đèn */}
        <div className="lighthouse-core absolute -left-8 -top-8 h-16 w-16 rounded-full bg-yellow-200/75 blur-xl" />
        {/* Chùm tia sáng quét xoay liên tục */}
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
        {/* Lớp sóng xa (chậm, sáng xanh ngọc) */}
        <svg
          className="wave-layer wave-slow absolute bottom-8 left-0 h-20 w-[200%]"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
        >
          <path
            fill="rgba(56, 189, 248, 0.36)"
            d="M0,60 C180,10 360,110 540,60 C720,10 900,110 1080,60 C1260,10 1350,90 1440,60 L1440,120 L0,120 Z"
          />
          <path
            fill="rgba(186, 230, 253, 0.25)"
            d="M0,60 C180,10 360,110 540,60 C720,10 900,110 1080,60 C1260,10 1350,90 1440,60 L1440,68 C1350,98 1260,18 1080,68 C900,118 720,18 540,68 C360,118 180,18 0,68 Z"
          />
        </svg>

        {/* Lớp sóng giữa (vừa, xanh đại dương rực) */}
        <svg
          className="wave-layer wave-mid absolute bottom-3 left-0 h-20 w-[200%]"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
        >
          <path
            fill="rgba(2, 132, 199, 0.52)"
            d="M0,50 C160,105 320,5 480,50 C640,95 800,5 960,50 C1120,95 1280,5 1440,50 L1440,120 L0,120 Z"
          />
          <path
            fill="rgba(224, 242, 254, 0.32)"
            d="M0,50 C160,105 320,5 480,50 C640,95 800,5 960,50 C1120,95 1280,5 1440,50 L1440,58 C1280,13 1120,103 960,58 C800,13 640,103 480,58 C320,13 160,113 0,58 Z"
          />
        </svg>

        {/* Lớp sóng gần (nhanh, bọt trắng lấp lánh) */}
        <svg
          className="wave-layer wave-fast absolute bottom-0 left-0 h-16 w-[200%]"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
        >
          <path
            fill="rgba(3, 105, 161, 0.68)"
            d="M0,65 C120,25 240,105 360,65 C480,25 600,105 720,65 C840,25 960,105 1080,65 C1200,25 1320,105 1440,65 L1440,120 L0,120 Z"
          />
          <path
            fill="rgba(255, 255, 255, 0.38)"
            d="M0,65 C120,25 240,105 360,65 C480,25 600,105 720,65 C840,25 960,105 1080,65 C1200,25 1320,105 1440,65 L1440,72 C1320,112 1200,32 1080,72 C960,112 840,32 720,72 C600,112 480,32 360,72 C240,112 120,32 0,72 Z"
          />
        </svg>
      </div>
    </div>
  );
}

function DolphinSvg({ flipped = false, className = '' }: { flipped?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 60"
      className={className}
      style={flipped ? { transform: 'scaleX(-1)' } : undefined}
    >
      {/* Đuôi */}
      <path d="M18 32 Q6 18 2 16 Q10 29 4 44 Q11 40 20 34 Z" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.5" />
      {/* Vây lưng */}
      <path d="M52 20 Q58 4 44 6 Q46 15 41 21 Z" fill="#0369a1" stroke="#bae6fd" strokeWidth="1.3" />
      {/* Thân cong */}
      <path
        d="M108 32 Q94 16 62 18 Q34 20 16 32 Q34 42 64 41 Q88 40 100 35 L112 34 Z"
        fill="#38bdf8"
        stroke="#e0f2fe"
        strokeWidth="1.6"
      />
      {/* Bụng trắng sáng */}
      <path d="M98 34 Q72 43 44 37 Q66 31 94 31 Z" fill="#f0f9ff" opacity="0.9" />
      {/* Vây ngực */}
      <path d="M64 34 Q58 48 48 47 Q54 39 58 34 Z" fill="#0284c7" />
      {/* Mắt & miệng cười */}
      <circle cx="88" cy="28" r="2.6" fill="#0f172a" />
      <circle cx="89" cy="27.2" r="0.9" fill="#fff" />
      <path d="M92 34 Q99 35.5 107 33" fill="none" stroke="#0c4a6e" strokeWidth="1.6" strokeLinecap="round" />
      {/* Giọt nước bắn nhẹ quanh đuôi */}
      <circle cx="14" cy="44" r="2.2" fill="#e0f2fe" opacity="0.9" />
      <circle cx="24" cy="48" r="1.6" fill="#fff" opacity="0.85" />
    </svg>
  );
}
