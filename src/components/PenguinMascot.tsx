import { useState } from 'react';
import { sfx } from '../lib/audio';

const QUOTES = [
  'Cố lên nhé! 🏁',
  'Lên đỉnh hải đăng thôi! 🗼',
  'Ôm chai rượu quý nào! 🍾',
  'Thùng bia Heineken đang chờ! 🍺',
  'Rượu gạo thơm lừng! 🍶',
  'Chúc bạn may mắn! ✨',
  'Cạch cạch~ 🐧',
];

/** Chú chim cánh cụt dễ thương lắc lư đi qua lại ở góc dưới màn hình chính (bấm vào để nhảy & nói chuyện!) */
export default function PenguinMascot() {
  const [quote, setQuote] = useState<string | null>(null);
  const [jumping, setJumping] = useState(false);

  const onTap = () => {
    sfx.unlock();
    sfx.overtake();
    setJumping(true);
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    window.setTimeout(() => setJumping(false), 550);
    window.setTimeout(() => setQuote(null), 2400);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-28 overflow-hidden" aria-hidden="true">
      <div className="penguin-track absolute bottom-1 left-0">
        <button
          type="button"
          onClick={onTap}
          className="pointer-events-auto relative flex flex-col items-center focus:outline-none"
          title="Bấm vào mình đi! 🐧"
        >
          {/* Bong bóng thoại khi bấm vào */}
          {quote && (
            <div className="penguin-bubble animate-pop absolute -top-9 left-1/2 whitespace-nowrap rounded-full border-2 border-[#122048] bg-white px-3 py-0.5 text-xs font-bold text-[#122048] shadow-[0_3px_10px_rgba(8,22,66,0.3)]">
              {quote}
            </div>
          )}

          {/* Wrapper lật hướng khi quay đầu */}
          <div className={`penguin-face ${jumping ? 'animate-bounce' : ''}`}>
            <svg
              width="74"
              height="74"
              viewBox="0 0 80 84"
              className="penguin-waddle drop-shadow-[0_4px_6px_rgba(8,22,66,0.45)]"
            >
              {/* Bóng dưới chân */}
              <ellipse cx="40" cy="79" rx="20" ry="4" fill="rgba(8,22,66,0.32)" />

              {/* Chân cam lạch bạch */}
              <ellipse cx="30" cy="74" rx="8" ry="4.2" fill="#f97316" stroke="#122048" strokeWidth="2" className="penguin-foot-l" />
              <ellipse cx="50" cy="74" rx="8" ry="4.2" fill="#f97316" stroke="#122048" strokeWidth="2" className="penguin-foot-r" />

              {/* Cánh vẫy trái/phải */}
              <path
                d="M17 44 Q6 52 13 63 Q20 60 22 48 Z"
                fill="#1e293b"
                stroke="#122048"
                strokeWidth="2.2"
                className="penguin-wing-l"
              />
              <path
                d="M63 44 Q74 52 67 63 Q60 60 58 48 Z"
                fill="#1e293b"
                stroke="#122048"
                strokeWidth="2.2"
                className="penguin-wing-r"
              />

              {/* Thân đen xanh bóng */}
              <path
                d="M40 12 C21 12 16 32 16 52 C16 69 27 75 40 75 C53 75 64 69 64 52 C64 32 59 12 40 12 Z"
                fill="#1e293b"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
              {/* Ánh bóng nhẹ trên đầu */}
              <ellipse cx="31" cy="21" rx="6" ry="3" transform="rotate(-25 31 21)" fill="rgba(255,255,255,0.22)" />

              {/* Bụng trắng tròn trịa */}
              <path
                d="M40 31 C28 31 23 42 23 55 C23 68 31 73 40 73 C49 73 57 68 57 55 C57 42 52 31 40 31 Z"
                fill="#f8fafc"
              />

              {/* Mặt trắng hình trái tim */}
              <circle cx="33" cy="29" r="9" fill="#f8fafc" />
              <circle cx="47" cy="29" r="9" fill="#f8fafc" />

              {/* Mắt long lanh có chớp mắt */}
              <g className="penguin-eyes">
                <circle cx="33" cy="29" r="3.4" fill="#0f172a" />
                <circle cx="47" cy="29" r="3.4" fill="#0f172a" />
                <circle cx="34.2" cy="27.8" r="1.2" fill="#fff" />
                <circle cx="48.2" cy="27.8" r="1.2" fill="#fff" />
              </g>

              {/* Má hồng phúng phính */}
              <ellipse cx="26" cy="34" rx="3.4" ry="2" fill="#fda4af" opacity="0.85" />
              <ellipse cx="54" cy="34" rx="3.4" ry="2" fill="#fda4af" opacity="0.85" />

              {/* Mỏ cam xinh xắn */}
              <path
                d="M35 33 Q40 31 45 33 Q42 39.5 40 40 Q38 39.5 35 33 Z"
                fill="#fb923c"
                stroke="#c2410c"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />

              {/* Khăn choàng đỏ vàng bay phất phơ */}
              <path
                d="M23 41 Q40 48 57 41 Q58 46 55 48 Q40 54 25 48 Q22 46 23 41 Z"
                fill="#ef4444"
                stroke="#991b1b"
                strokeWidth="1.5"
              />
              <rect x="47" y="45" width="7" height="14" rx="3" transform="rotate(-14 47 45)" fill="#ef4444" stroke="#991b1b" strokeWidth="1.4" />
              <rect x="48" y="54" width="7" height="3" rx="1" transform="rotate(-14 47 45)" fill="#fde047" />
              {/* Sọc vàng trên khăn */}
              <path d="M26 44.5 Q40 50.5 54 44.5" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />

              {/* Chóp mũ thủy thủ mini cho hợp chủ đề biển */}
              <path d="M29 15 Q40 7 51 15 Z" fill="#fff" stroke="#122048" strokeWidth="1.8" />
              <rect x="29" y="13.5" width="22" height="3.8" rx="1.8" fill="#1d4ed8" stroke="#122048" strokeWidth="1.4" />
              <circle cx="40" cy="11.5" r="2" fill="#facc15" stroke="#122048" strokeWidth="1" />
            </svg>
          </div>
        </button>
      </div>
    </div>
  );
}
