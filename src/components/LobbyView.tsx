import type { Config, Prize } from '../types';
import type { ConnectionStatus } from '../lib/room';
import { DURATIONS, THEMES } from '../lib/constants';
import PrizeHugger from './PrizeHugger';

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
  const extraCount = extraPrizes.reduce((s, p) => s + p.count, 0);
  const canPlay = poolSize > 0 && prizes.length > 0;

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Thẻ hero chính - gọn trong 1 màn hình chiếu */}
      <section className="card relative w-full overflow-hidden !bg-gradient-to-b !from-sky-100 !via-sky-50 !to-amber-50 !p-6 md:!p-8">
        {/* Trang trí nền nhẹ */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-yellow-300/40 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-sky-400/30 blur-2xl" />

        <div className="relative flex flex-col items-center text-center">
          <div className="mb-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-[3px] border-[#1b1340] bg-white px-4 py-1 text-xs font-bold shadow-[3px_3px_0_#1b1340] md:text-sm">
            <span className="inline-flex items-center gap-1">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  connStatus === 'online' ? 'bg-emerald-500' : connStatus === 'connecting' ? 'bg-amber-400 animate-pulse' : 'bg-red-500'
                }`}
              />
              Phòng <b>{roomCode}</b>
            </span>
            <span className="text-slate-300">•</span>
            <span>👥 <b>{poolSize}</b>/{totalEntries} sẵn sàng</span>
            <span className="text-slate-300">•</span>
            <span>🏆 <b>{prizes.length}</b> hạng giải ({totalWinners} quà)</span>
            <span className="text-slate-300">•</span>
            <span>{THEMES[config.theme].icon} {THEMES[config.theme].label}</span>
            <span className="text-slate-300">•</span>
            <span>{DURATIONS[config.duration].icon} ~{DURATIONS[config.duration].sec}s</span>
          </div>

          <h2 className="font-display text-2xl text-[#1b1340] md:text-4xl">
            Vượt biển cả · Leo đỉnh hải đăng · Ôm trọn giải thưởng!
          </h2>
          <p className="mt-1 max-w-2xl text-sm font-medium text-slate-600 md:text-base">
            {prizes.length === 0
              ? 'Hãy vào tab Setup để thêm giải thưởng trước khi ra khơi.'
              : config.raceMode === 'combined'
              ? 'Tất cả cùng xuất phát — ai chạm đỉnh hải đăng đầu tiên sẽ ôm ngay phần quà danh giá!'
              : `Chế độ từng giải — chặng tiếp theo: ${currentPrize?.name} (×${currentPrize?.count}).`}
          </p>

          {/* Bục xem trước phần thưởng Top 3 */}
          {podiumOrder.length > 0 && (
            <div className="mt-6 flex w-full flex-wrap items-end justify-center gap-4 md:gap-6">
              {podiumOrder.map((p) => {
                const rank = prizes.indexOf(p) + 1;
                const isFirst = rank === 1;
                const isSecond = rank === 2;
                const bg = isFirst
                  ? 'border-yellow-500 bg-yellow-50'
                  : isSecond
                  ? 'border-emerald-500 bg-emerald-50'
                  : 'border-orange-500 bg-orange-50';
                const color = isFirst ? '#ff5d8f' : isSecond ? '#16a34a' : '#f97316';
                const medal = isFirst ? '🥇' : isSecond ? '🥈' : '🥉';
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col items-center rounded-3xl border-4 p-3 shadow-[5px_5px_0_#1b1340] transition hover:-translate-y-1 ${bg}`}
                    style={{ width: isFirst ? 210 : 180 }}
                  >
                    <div className="rounded-full border-2 border-[#1b1340] bg-white px-2.5 py-0.5 text-xs font-bold">
                      {medal} {p.name}
                    </div>
                    <PrizeHugger gift={p.gift} overall={rank} color={color} size={isFirst ? 116 : 96} />
                    <div className="mt-1 text-center text-sm font-bold text-[#1b1340]">
                      {p.icon} {p.gift}
                    </div>
                    {p.count > 1 && <div className="text-[11px] font-semibold text-slate-500">×{p.count} người</div>}
                  </div>
                );
              })}
            </div>
          )}

          {/* Giải khuyến khích / giải phụ */}
          {extraPrizes.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {extraPrizes.map((p) => (
                <div
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-full border-[3px] border-[#1b1340] bg-white px-3 py-1 text-sm font-bold shadow-[3px_3px_0_#1b1340]"
                >
                  <span>{p.icon}</span>
                  <span>{p.name}</span>
                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs text-purple-800">×{p.count}</span>
                  <span className="text-xs font-medium text-slate-500">({p.gift})</span>
                </div>
              ))}
              {extraCount > 0 && (
                <span className="text-xs font-semibold text-slate-500">· Chỉnh số lượng trong tab Setup</span>
              )}
            </div>
          )}

          {/* Nút hành động chính */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              className="btn btn-primary animate-floaty !rounded-3xl !px-10 !py-4 font-display text-xl md:text-2xl"
              disabled={!canPlay}
              onClick={onStart}
            >
              🚦 BẮT ĐẦU VƯỢT BIỂN
            </button>
            <button className="btn btn-yellow !rounded-2xl !px-5 !py-3 text-base" onClick={onOpenQr}>
              📱 Hiện mã QR tham gia
            </button>
            <button className="btn !rounded-2xl !px-5 !py-3 text-base" onClick={() => onOpenSetup('prizes')}>
              ⚙️ Chỉnh giải & đua
            </button>
          </div>

          {poolSize === 0 && (
            <p className="mt-3 rounded-xl border-2 border-red-400 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700">
              Chưa có thí sinh nào sẵn sàng. Bấm <b>Hiện mã QR tham gia</b> hoặc vào <b>Setup → Tay đua</b> để nạp danh sách!
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
