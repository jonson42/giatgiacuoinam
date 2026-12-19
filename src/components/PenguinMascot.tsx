import { useState } from 'react';
import { sfx } from '../lib/audio';

const DOLPHIN_QUOTES = [
  'Bơi lội nào! 🐬',
  'Vượt sóng ra khơi! 🌊',
  'Ôm chai rượu quý thôi! 🍾',
  'Chúc bạn may mắn! ✨',
];

const PENGUIN_QUOTES = [
  'Cố lên nhé! 🏁',
  'Lên đỉnh hải đăng thôi! 🗼',
  'Thùng bia Heineken đang chờ! 🍺',
  'Rượu gạo thơm lừng! 🍶',
  'Cạch cạch~ 🐧',
];

/** Cặp mascot ở góc cuối màn hình chính: cá heo (caheo.gif) bên trái, chim cánh cụt thủy thủ bên phải */
export default function PenguinMascot() {
  const [leftQuote, setLeftQuote] = useState<string | null>(null);
  const [leftJump, setLeftJump] = useState(false);
  const [rightQuote, setRightQuote] = useState<string | null>(null);
  const [rightJump, setRightJump] = useState(false);

  const tapLeft = () => {
    sfx.unlock();
    sfx.overtake();
    setLeftJump(true);
    setLeftQuote(DOLPHIN_QUOTES[Math.floor(Math.random() * DOLPHIN_QUOTES.length)]);
    window.setTimeout(() => setLeftJump(false), 550);
    window.setTimeout(() => setLeftQuote(null), 2400);
  };

  const tapRight = () => {
    sfx.unlock();
    sfx.overtake();
    setRightJump(true);
    setRightQuote(PENGUIN_QUOTES[Math.floor(Math.random() * PENGUIN_QUOTES.length)]);
    window.setTimeout(() => setRightJump(false), 550);
    window.setTimeout(() => setRightQuote(null), 2400);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-52 overflow-hidden" aria-hidden="true">
      {/* Bên trái: chú cá heo (caheo.gif) to hơn, bơi qua lại */}
      <div className="dolphin-track absolute bottom-1 left-0">
        <button
          type="button"
          onClick={tapLeft}
          className="pointer-events-auto relative flex flex-col items-center focus:outline-none"
          title="Bấm vào chú cá heo đi! 🐬"
        >
          {leftQuote && (
            <div className="penguin-bubble animate-pop absolute -top-8 left-1/2 whitespace-nowrap rounded-full border-2 border-[#122048] bg-white px-3 py-0.5 text-xs font-bold text-[#122048] shadow-[0_3px_10px_rgba(8,22,66,0.3)]">
              {leftQuote}
            </div>
          )}
          <div className={`dolphin-face ${leftJump ? 'animate-bounce' : ''}`}>
            <img
              src="/art/caheo.gif"
              alt="Cá heo mascot"
              draggable={false}
              className="penguin-waddle h-32 w-auto select-none object-contain drop-shadow-[0_6px_12px_rgba(8,22,66,0.45)] md:h-36"
            />
          </div>
        </button>
      </div>

      {/* Bên phải: chú chim cánh cụt thủy thủ to hơn, lạch bạch qua lại */}
      <div className="penguin-track absolute bottom-1 right-0">
        <button
          type="button"
          onClick={tapRight}
          className="pointer-events-auto relative flex flex-col items-center focus:outline-none"
          title="Bấm vào chim cánh cụt đi! 🐧"
        >
          {rightQuote && (
            <div className="penguin-bubble animate-pop absolute -top-8 left-1/2 whitespace-nowrap rounded-full border-2 border-[#122048] bg-white px-3 py-0.5 text-xs font-bold text-[#122048] shadow-[0_3px_10px_rgba(8,22,66,0.3)]">
              {rightQuote}
            </div>
          )}
          <div className={`penguin-face ${rightJump ? 'animate-bounce' : ''}`}>
            <svg
              width="104"
              height="104"
              viewBox="0 0 80 84"
              className="penguin-waddle h-24 w-24 drop-shadow-[0_6px_10px_rgba(8,22,66,0.45)] md:h-28 md:w-28"
            >
              {/* Bóng dưới chân */}
              <ellipse cx="40" cy="79" rx="20" ry="4" fill="rgba(8,22,66,0.32)" />
              {/* Chân cam */}
              <ellipse cx="30" cy="74" rx="8" ry="4.2" fill="#f97316" stroke="#122048" strokeWidth="2" />
              <ellipse cx="50" cy="74" rx="8" ry="4.2" fill="#f97316" stroke="#122048" strokeWidth="2" />
              {/* Cánh vẫy */}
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
              {/* Thân */}
              <path
                d="M40 12 C21 12 16 32 16 52 C16 69 27 75 40 75 C53 75 64 69 64 52 C64 32 59 12 40 12 Z"
                fill="#1e293b"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
              <ellipse cx="31" cy="21" rx="6" ry="3" transform="rotate(-25 31 21)" fill="rgba(255,255,255,0.22)" />
              {/* Bụng trắng */}
              <path
                d="M40 31 C28 31 23 42 23 55 C23 68 31 73 40 73 C49 73 57 68 57 55 C57 42 52 31 40 31 Z"
                fill="#f8fafc"
              />
              {/* Mặt trắng */}
              <circle cx="33" cy="29" r="9" fill="#f8fafc" />
              <circle cx="47" cy="29" r="9" fill="#f8fafc" />
              {/* Mắt chớp */}
              <g className="penguin-eyes">
                <circle cx="33" cy="29" r="3.4" fill="#0f172a" />
                <circle cx="47" cy="29" r="3.4" fill="#0f172a" />
                <circle cx="34.2" cy="27.8" r="1.2" fill="#fff" />
                <circle cx="48.2" cy="27.8" r="1.2" fill="#fff" />
              </g>
              {/* Má hồng */}
              <ellipse cx="26" cy="34" rx="3.4" ry="2" fill="#fda4af" opacity="0.85" />
              <ellipse cx="54" cy="34" rx="3.4" ry="2" fill="#fda4af" opacity="0.85" />
              {/* Mỏ cam */}
              <path
                d="M35 33 Q40 31 45 33 Q42 39.5 40 40 Q38 39.5 35 33 Z"
                fill="#fb923c"
                stroke="#c2410c"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Khăn choàng đỏ vàng */}
              <path
                d="M23 41 Q40 48 57 41 Q58 46 55 48 Q40 54 25 48 Q22 46 23 41 Z"
                fill="#ef4444"
                stroke="#991b1b"
                strokeWidth="1.5"
              />
              <rect x="47" y="45" width="7" height="14" rx="3" transform="rotate(-14 47 45)" fill="#ef4444" stroke="#991b1b" strokeWidth="1.4" />
              <rect x="48" y="54" width="7" height="3" rx="1" transform="rotate(-14 47 45)" fill="#fde047" />
              <path d="M26 44.5 Q40 50.5 54 44.5" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
              {/* Mũ thủy thủ mini */}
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
