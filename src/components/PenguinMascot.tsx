import { useState } from 'react';
import { sfx } from '../lib/audio';

const QUOTES = [
  'Cố lên nhé! 🏁',
  'Lên đỉnh hải đăng thôi! 🗼',
  'Ôm chai rượu quý nào! 🍾',
  'Thùng bia Heineken đang chờ! 🍺',
  'Rượu gạo thơm lừng! 🍶',
  'Chúc bạn may mắn! ✨',
  'Lên thuyền thôi nào! 🐬',
];

/** Mascot (caheo.gif) di chuyển qua lại ở góc dưới màn hình chính (bấm vào để nhảy & nói chuyện!) */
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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-40 overflow-hidden" aria-hidden="true">
      <div className="penguin-track absolute bottom-1 left-0">
        <button
          type="button"
          onClick={onTap}
          className="pointer-events-auto relative flex flex-col items-center focus:outline-none"
          title="Bấm vào mình đi!"
        >
          {/* Bong bóng thoại khi bấm vào (đặt ngoài penguin-face để không bị lật ngược chữ) */}
          {quote && (
            <div className="penguin-bubble animate-pop absolute -top-8 left-1/2 whitespace-nowrap rounded-full border-2 border-[#122048] bg-white px-3 py-0.5 text-xs font-bold text-[#122048] shadow-[0_3px_10px_rgba(8,22,66,0.3)]">
              {quote}
            </div>
          )}

          {/* Wrapper lật hướng khi quay đầu */}
          <div className={`penguin-face ${jumping ? 'animate-bounce' : ''}`}>
            <img
              src="/art/caheo.gif"
              alt="Mascot"
              draggable={false}
              className="penguin-waddle h-24 w-auto select-none object-contain drop-shadow-[0_6px_10px_rgba(8,22,66,0.45)]"
            />
          </div>
        </button>
      </div>
    </div>
  );
}
