import type { Config, Prize } from '../types';
import type { ConnectionStatus } from '../lib/room';
import { DURATIONS, THEMES } from '../lib/constants';
import PrizeArt from './PrizeArt';

interface Props {
  prizes: Prize[];
  config: Config;
  totalEntries: number;
  poolSize: number;
  roomCode: string;
  connStatus: ConnectionStatus;
  onStart: () => void;
  onOpenQr: () => void;
  onOpenSetup: (sub?: 'racers' | 'prizes') => void;
}

export default function LobbyView({
  prizes,
  config,
  totalEntries,
  poolSize,
  roomCode,
  connStatus,
  onStart,
  onOpenQr,
  onOpenSetup,
}: Props) {
  const totalWinners = prizes.reduce((s, p) => s + p.count, 0);
  const currentPrize = prizes.find((p) => p.id === config.currentPrizeId) ?? prizes[0];
  const top3 = prizes.slice(0, 3);
  const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
  const extraPrizes = prizes.slice(3);
  const canPlay = poolSize > 0 && prizes.length > 0;

  return (
    <div className="flex flex-col items-center justify-center gap-4 pt-1 text-center md:gap-5">
      {/* Thanh thống kê kính mờ gọn đẹp */}
      <div className="glass-bar inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-bold md:text-sm">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-2.5 w-2.5 rounded-full shadow-sm ${
              connStatus === 'online'
                ? 'bg-emerald-500 shadow-emerald-400'
                : connStatus === 'connecting'
                ? 'animate-pulse bg-amber-400'
                : 'bg-red-500'
            }`}
          />
          Phòng <b className="font-mono">{roomCode}</b>
        </span>
        <span className="hidden text-[#122048]/25 sm:inline">|</span>
        <span>
          👥 <b>{poolSize}/{totalEntries}</b> sẵn sàng
        </span>
        <span className="hidden text-[#122048]/25 sm:inline">|</span>
        <span>
          🏆 <b>{prizes.length}</b> hạng giải ({totalWinners} quà)
        </span>
        <span className="hidden text-[#122048]/25 sm:inline">|</span>
        <span>
          {THEMES[config.theme].icon} {THEMES[config.theme].label}
        </span>
        <span className="hidden text-[#122048]/25 sm:inline">|</span>
        <span>
          {DURATIONS[config.duration].icon} ~{DURATIONS[config.duration].sec}s
        </span>
      </div>

      {/* Tiêu đề chính trắng + vàng nổi bật, giãn dòng & chữ thoáng cho dấu tiếng Việt */}
      <div className="max-w-6xl px-2 pt-2">
        <h2 className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-display text-2xl leading-[1.45] tracking-[0.06em] text-white [word-spacing:0.12em] md:text-3xl lg:text-[2.3rem]">
          <span className="hero-title-shadow whitespace-nowrap">VƯỢT BIỂN CẢ</span>
          <span className="hero-title-shadow hidden opacity-80 sm:inline">•</span>
          <span className="hero-gold-text whitespace-nowrap">LEO ĐỈNH HẢI ĐĂNG</span>
          <span className="hero-title-shadow hidden opacity-80 sm:inline">•</span>
          <span className="hero-gold-text whitespace-nowrap">ÔM TRỌN GIẢI THƯỞNG!</span>
        </h2>

        <div className="mt-4 flex items-center justify-center gap-3 text-sm font-semibold italic text-white/95 drop-shadow-[0_2px_4px_rgba(8,22,66,0.7)] md:text-base">
          <span className="hidden h-[2px] w-14 rounded-full bg-gradient-to-r from-transparent to-white/90 sm:block" />
          <span>
            {prizes.length === 0
              ? 'Hãy vào tab Setup để thêm giải thưởng trước khi ra khơi.'
              : config.raceMode === 'combined'
              ? 'Tất cả cùng xuất phát – ai chạm đỉnh hải đăng đầu tiên sẽ ôm ngay phần quà danh giá!'
              : `Chế độ từng giải – chặng tiếp theo: ${currentPrize?.name} (×${currentPrize?.count}).`}
          </span>
          <span className="hidden h-[2px] w-14 rounded-full bg-gradient-to-l from-transparent to-white/90 sm:block" />
        </div>
      </div>

      {/* 3 thẻ giải thưởng nổi 3D phát sáng viền (Nhì - Nhất - Ba) */}
      {podiumOrder.length > 0 && (
        <div className="podium-3d mt-8 flex w-full flex-wrap items-end justify-center gap-5 px-2 md:gap-7">
          {podiumOrder.map((p) => {
            const rank = prizes.indexOf(p) + 1;
            const isFirst = rank === 1;
            const isSecond = rank === 2;
            const cardCls = isFirst ? 'prize-card-gold' : isSecond ? 'prize-card-teal' : 'prize-card-coral';
            const tiltCls = isFirst ? 'card-3d-center' : isSecond ? 'card-3d-left' : 'card-3d-right';
            const badgeIcon = isFirst ? '🏆' : isSecond ? '💎' : '🥉';
            const color = isFirst ? '#ff5d8f' : isSecond ? '#16a34a' : '#f97316';
            return (
              <div
                key={p.id}
                className={`relative flex flex-col items-center rounded-[28px] p-2.5 transition-all duration-300 ${cardCls} ${tiltCls}`}
                style={{ width: isFirst ? 270 : 235 }}
              >
                {/* Quầng sáng vàng & sao lấp lánh quanh Giải Nhất */}
                {isFirst && (
                  <>
                    <div className="gold-aura-pulse pointer-events-none absolute -inset-4 -z-10 rounded-[38px] bg-gradient-to-tr from-amber-400/50 via-yellow-200/60 to-amber-300/50 blur-xl" />
                    {[
                      { left: '-14px', top: '12%', s: 22, d: '0s' },
                      { right: '-16px', top: '18%', s: 20, d: '0.6s' },
                      { left: '-18px', bottom: '28%', s: 18, d: '1.2s' },
                      { right: '-14px', bottom: '22%', s: 24, d: '0.3s' },
                      { left: '16%', top: '-14px', s: 16, d: '0.9s' },
                      { right: '14%', top: '-12px', s: 18, d: '1.5s' },
                    ].map((sp, si) => (
                      <svg
                        key={si}
                        viewBox="0 0 24 24"
                        width={sp.s}
                        height={sp.s}
                        className="gold-sparkle pointer-events-none absolute z-20 text-yellow-200"
                        style={{ left: sp.left, right: sp.right, top: sp.top, bottom: sp.bottom, animationDelay: sp.d }}
                      >
                        <path
                          fill="currentColor"
                          d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                        />
                      </svg>
                    ))}
                  </>
                )}

                {/* Vương miện vàng nổi chính giữa trên Giải Nhất */}
                {isFirst && (
                  <div className="pointer-events-none absolute inset-x-0 -top-10 z-20 flex justify-center">
                    <span className="animate-floaty text-5xl drop-shadow-[0_4px_10px_rgba(180,83,9,0.65)]">👑</span>
                  </div>
                )}

                {/* Khung ảnh minh họa kèm tia sáng viền quét qua */}
                <div className="relative w-full overflow-hidden rounded-[20px] border-2 border-white/85 bg-white shadow-inner">
                  <div
                    className="rim-glow-sweep z-10"
                    style={{ animationDelay: isFirst ? '0s' : isSecond ? '1.3s' : '2.4s' }}
                  />
                  {/* Nhãn tên giải trên cùng */}
                  <div className="absolute left-1/2 top-2.5 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-white bg-white/95 px-4 py-0.5 text-sm font-bold text-[#122048] shadow-[0_3px_10px_rgba(8,22,66,0.22)]">
                    <span className="mr-1">{badgeIcon}</span>
                    {p.name}
                  </div>

                  <div className={isFirst ? 'h-[250px] w-full' : 'h-[212px] w-full'}>
                    <PrizeArt
                      gift={p.gift}
                      overall={rank}
                      color={color}
                      size={isFirst ? 250 : 212}
                      className="h-full w-full"
                    />
                  </div>

                  {/* Nhãn phần quà phía dưới */}
                  <div className="absolute bottom-2.5 left-1/2 z-10 flex max-w-[92%] -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-white bg-white/95 px-3.5 py-1 text-sm font-bold text-[#122048] shadow-[0_4px_12px_rgba(8,22,66,0.28)]">
                    <span>{p.icon}</span>
                    <span className="truncate">{p.gift}</span>
                    {p.count > 1 && (
                      <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800">
                        ×{p.count}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dải giải Khuyến Khích & nút Setup */}
      {extraPrizes.length > 0 && (
        <div className="glass-bar mt-1 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-5 py-2 text-sm font-bold">
          {extraPrizes.map((p, idx) => (
            <span key={p.id} className="inline-flex items-center gap-1.5">
              {idx > 0 && <span className="text-[#122048]/25">|</span>}
              <span>{p.icon}</span>
              <span>{p.name}</span>
              <span className="rounded-full bg-purple-600 px-2 py-0.5 text-xs font-bold text-white shadow-sm">
                ×{p.count}
              </span>
              <span className="text-xs font-medium text-slate-600">({p.gift})</span>
            </span>
          ))}
          <span className="hidden text-[#122048]/25 sm:inline">|</span>
          <button
            onClick={() => onOpenSetup('prizes')}
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline md:text-sm"
          >
            ⭐ Chỉnh số lượng trong tab Setup
          </button>
        </div>
      )}

      {/* Hàng nút hành động chính */}
      <div className="mt-1 flex flex-wrap items-center justify-center gap-3 pb-3">
        <button
          className="btn btn-primary animate-floaty !px-9 !py-3.5 font-display text-xl tracking-wide md:text-2xl"
          disabled={!canPlay}
          onClick={onStart}
        >
          🚦 BẮT ĐẦU VƯỢT BIỂN
        </button>
        <button className="btn btn-yellow !px-6 !py-3 text-base" onClick={onOpenQr}>
          📱 Hiện mã QR tham gia
        </button>
        <button className="btn !px-5 !py-3 text-base" onClick={() => onOpenSetup('prizes')}>
          ⚙️ Chỉnh giải & đua
        </button>
      </div>

      {poolSize === 0 && (
        <p className="rounded-full border-2 border-red-300 bg-white/95 px-4 py-1.5 text-sm font-bold text-red-700 shadow-lg">
          Chưa có thí sinh nào sẵn sàng. Bấm <b>Hiện mã QR tham gia</b> hoặc vào <b>Setup → Tay đua</b> để nạp danh sách!
        </p>
      )}
    </div>
  );
}
