/** Nhân vật hoạt hình đang ôm phần thưởng tương ứng (chai rượu quý / thùng bia Heineken / rượu gạo / hộp quà) */

type Kind = 'wine' | 'beer' | 'rice' | 'gift';

function detectKind(gift: string, overall: number): Kind {
  const g = gift.toLowerCase();
  if (/heineken|heriken|bia|beer|thùng/.test(g)) return 'beer';
  if (/gạo|gao|đế|nếp/.test(g)) return 'rice';
  if (/rượu quý|ruou quy|vang|whisky|chivas|hennessy|xo|cognac|rượu ngoại/.test(g)) return 'wine';
  if (overall === 1 && /rượu|ruou|wine/.test(g)) return 'wine';
  if (overall === 2 && /bia|beer/.test(g)) return 'beer';
  if (overall === 3 && /rượu|ruou/.test(g)) return 'rice';
  return 'gift';
}

export default function PrizeHugger({
  gift,
  overall,
  color,
  size = 120,
}: {
  gift: string;
  overall: number;
  color: string;
  size?: number;
}) {
  const kind = detectKind(gift, overall);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="mx-auto drop-shadow-[0_4px_0_rgba(27,19,64,0.2)]"
      aria-hidden="true"
    >
      {/* hào quang nhẹ cho top 3 */}
      {overall <= 3 && (
        <circle
          cx="60"
          cy="62"
          r="52"
          fill={overall === 1 ? '#fef08a' : overall === 2 ? '#dcfce7' : '#ffedd5'}
          stroke="#1b1340"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
      )}

      {/* thân người */}
      <rect x="34" y="64" width="52" height="44" rx="22" fill={color} stroke="#1b1340" strokeWidth="3.5" />
      {/* đầu */}
      <circle cx="60" cy="40" r="24" fill="#fde2c4" stroke="#1b1340" strokeWidth="3.5" />
      {/* mũ thủy thủ / đội trưởng */}
      <path d="M36 30 Q60 10 84 30 Z" fill="#1e3a8a" stroke="#1b1340" strokeWidth="3" />
      <rect x="35" y="27" width="50" height="7" rx="3" fill="#fff" stroke="#1b1340" strokeWidth="2.5" />
      <circle cx="60" cy="21" r="4" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
      {/* mặt cười tít mắt */}
      <path d="M47 41 Q51 36 55 41" fill="none" stroke="#1b1340" strokeWidth="3" strokeLinecap="round" />
      <path d="M65 41 Q69 36 73 41" fill="none" stroke="#1b1340" strokeWidth="3" strokeLinecap="round" />
      <circle cx="44" cy="46" r="4" fill="#fda4af" opacity="0.8" />
      <circle cx="76" cy="46" r="4" fill="#fda4af" opacity="0.8" />
      <path d="M51 49 Q60 58 69 49" fill="#ef4444" stroke="#1b1340" strokeWidth="2.5" strokeLinecap="round" />

      {/* PHẦN QUÀ Ở TRƯỚC NGỰC */}
      {kind === 'wine' && (
        <g transform="translate(60 80)">
          {/* chai rượu quý */}
          <rect x="-13" y="-6" width="26" height="42" rx="8" fill="#14532d" stroke="#1b1340" strokeWidth="3" />
          <rect x="-6" y="-26" width="12" height="24" rx="3" fill="#14532d" stroke="#1b1340" strokeWidth="3" />
          {/* cổ chai dát vàng & niêm phong đỏ */}
          <rect x="-6" y="-27" width="12" height="10" rx="2" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
          <rect x="-7" y="-29" width="14" height="5" rx="2" fill="#dc2626" stroke="#1b1340" strokeWidth="2" />
          {/* nhãn vàng sang trọng */}
          <rect x="-10" y="4" width="20" height="22" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
          <text x="0" y="14" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#92400e">
            VIP
          </text>
          <path d="M-6 19 H6" stroke="#b45309" strokeWidth="1.5" />
          {/* ánh lấp lánh */}
          <path d="M16 -22 L18 -16 L24 -14 L18 -12 L16 -6 L14 -12 L8 -14 L14 -16 Z" fill="#facc15" stroke="#1b1340" strokeWidth="1" />
        </g>
      )}

      {kind === 'beer' && (
        <g transform="translate(60 86)">
          {/* nắp bia nhô lên */}
          <rect x="-20" y="-16" width="8" height="8" rx="2" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
          <rect x="-9" y="-17" width="8" height="9" rx="2" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
          <rect x="2" y="-17" width="8" height="9" rx="2" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
          <rect x="12" y="-16" width="8" height="8" rx="2" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
          {/* thùng bia xanh Heineken */}
          <rect x="-28" y="-10" width="56" height="36" rx="5" fill="#15803d" stroke="#1b1340" strokeWidth="3" />
          <rect x="-24" y="-5" width="48" height="26" rx="3" fill="#16a34a" stroke="#bbf7d0" strokeWidth="1.2" />
          {/* ngôi sao đỏ */}
          <polygon
            points="0,-3 2.5,3 9,3 3.8,7 5.8,13 0,9 -5.8,13 -3.8,7 -9,3 -2.5,3"
            fill="#ef4444"
            stroke="#fff"
            strokeWidth="1"
          />
          <rect x="-22" y="13" width="44" height="9" rx="2" fill="#fff" />
          <text x="0" y="19.8" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#15803d">
            HEINEKEN
          </text>
        </g>
      )}

      {kind === 'rice' && (
        <g transform="translate(60 82)">
          {/* bầu rượu gạo gốm truyền thống */}
          <path
            d="M-7 -20 H7 L9 -10 Q18 -4 16 14 Q15 30 0 31 Q-15 30 -16 14 Q-18 -4 -9 -10 Z"
            fill="#f5f5f4"
            stroke="#1b1340"
            strokeWidth="3"
          />
          {/* nút vải đỏ cổ chai */}
          <rect x="-8" y="-25" width="16" height="8" rx="3" fill="#dc2626" stroke="#1b1340" strokeWidth="2.5" />
          <path d="M-8 -18 Q-15 -14 -14 -7" fill="none" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
          <path d="M8 -18 Q15 -14 14 -7" fill="none" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
          {/* nhãn giấy đỏ */}
          <rect x="-11" y="2" width="22" height="19" rx="2" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.8" />
          <text x="0" y="10.5" textAnchor="middle" fontSize="5.6" fontWeight="800" fill="#991b1b">
            RƯỢU
          </text>
          <text x="0" y="17.5" textAnchor="middle" fontSize="5.6" fontWeight="800" fill="#991b1b">
            GẠO
          </text>
        </g>
      )}

      {kind === 'gift' && (
        <g transform="translate(60 88)">
          {/* hộp quà */}
          <rect x="-22" y="-12" width="44" height="34" rx="4" fill="#fb7185" stroke="#1b1340" strokeWidth="3" />
          <rect x="-5" y="-12" width="10" height="34" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
          <rect x="-24" y="-15" width="48" height="10" rx="3" fill="#f43f5e" stroke="#1b1340" strokeWidth="2.8" />
          <rect x="-5" y="-15" width="10" height="10" fill="#facc15" stroke="#1b1340" strokeWidth="2" />
          {/* nơ */}
          <ellipse cx="-8" cy="-20" rx="8" ry="5" transform="rotate(-18 -8 -20)" fill="#facc15" stroke="#1b1340" strokeWidth="2.2" />
          <ellipse cx="8" cy="-20" rx="8" ry="5" transform="rotate(18 8 -20)" fill="#facc15" stroke="#1b1340" strokeWidth="2.2" />
          <circle cx="0" cy="-17" r="4" fill="#fde047" stroke="#1b1340" strokeWidth="2" />
        </g>
      )}

      {/* hai tay ôm chặt phần quà */}
      <path d="M35 76 Q30 92 48 92" fill="none" stroke="#fde2c4" strokeWidth="10" strokeLinecap="round" />
      <path d="M35 76 Q30 92 48 92" fill="none" stroke="#1b1340" strokeWidth="3" strokeLinecap="round" />
      <path d="M85 76 Q90 92 72 92" fill="none" stroke="#fde2c4" strokeWidth="10" strokeLinecap="round" />
      <path d="M85 76 Q90 92 72 92" fill="none" stroke="#1b1340" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="92" r="5" fill="#fde2c4" stroke="#1b1340" strokeWidth="2.5" />
      <circle cx="72" cy="92" r="5" fill="#fde2c4" stroke="#1b1340" strokeWidth="2.5" />
    </svg>
  );
}
