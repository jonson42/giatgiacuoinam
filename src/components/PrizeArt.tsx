import { useState } from 'react';
import PrizeHugger from './PrizeHugger';

/** Chọn ảnh minh họa đẹp nhất tương ứng với phần quà / hạng giải, fallback về SVG PrizeHugger */
export function resolvePrizeImage(gift: string, overall: number): string | null {
  const g = gift.toLowerCase();
  if (/heineken|heriken|bia|beer|thùng/.test(g)) return '/art/prize-2.jpg';
  if (/gạo|gao|đế|nếp/.test(g)) return '/art/prize-3.jpg';
  if (/rượu quý|ruou quy|vang|whisky|chivas|hennessy|xo|cognac|rượu ngoại/.test(g)) return '/art/prize-1.jpg';
  if (overall === 1) return '/art/prize-1.jpg';
  if (overall === 2) return '/art/prize-2.jpg';
  if (overall === 3) return '/art/prize-3.jpg';
  return null;
}

export default function PrizeArt({
  gift,
  overall,
  color,
  size = 150,
  className = '',
}: {
  gift: string;
  overall: number;
  color: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = resolvePrizeImage(gift, overall);

  if (!src || failed) {
    return <PrizeHugger gift={gift} overall={overall} color={color} size={size} />;
  }

  return (
    <img
      src={src}
      alt={gift}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`select-none object-cover ${className}`}
      draggable={false}
    />
  );
}
