import type { Config, DurationKey, Prize, RaceMode, RaceRecord, Theme, UiSkin } from '../types';
import { DURATIONS, THEMES } from '../lib/constants';

interface PrizesProps {
  prizes: Prize[];
  setPrizes: (p: Prize[]) => void;
  config: Config;
  setConfig: (c: Config) => void;
  history: RaceRecord[];
}

export function PrizesCard({ prizes, setPrizes, config, setConfig, history }: PrizesProps) {
  const done = new Set(history.flatMap((h) => h.tiers.map((t) => t.id)));
  const total = prizes.reduce((s, p) => s + p.count, 0);
  const patch = (c: Partial<Config>) => setConfig({ ...config, ...c });
  const upd = (id: string, p: Partial<Prize>) => setPrizes(prizes.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const add = () => {
    const id = 'p' + Date.now().toString(36);
    setPrizes([...prizes, { id, name: 'Giải Khuyến Khích', gift: 'Phần quà may mắn', icon: '🎁', count: 5 }]);
    if (!config.currentPrizeId) patch({ currentPrizeId: id });
  };
  const del = (id: string) => {
    const rest = prizes.filter((x) => x.id !== id);
    setPrizes(rest);
    if (config.currentPrizeId === id) patch({ currentPrizeId: rest[0]?.id ?? null });
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= prizes.length) return;
    const a = prizes.slice();
    [a[i], a[j]] = [a[j], a[i]];
    setPrizes(a);
  };

  return (
    <section className="card flex h-full flex-col">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="card-title !mb-0">🏆 Cơ cấu giải thưởng</h2>
        <span className="rounded-full border-2 border-[#1b1340] bg-pink-100 px-2.5 py-0.5 text-xs font-bold text-pink-700">
          Tổng {total} người nhận quà
        </span>
      </div>
      <p className="mb-3 text-sm text-slate-600">
        Thứ tự từ trên xuống = thứ hạng chạm đỉnh hải đăng.
      </p>

      <div className="scroll-thin flex max-h-[380px] flex-col gap-2.5 overflow-auto pr-1">
        {prizes.map((p, i) => (
          <div
            key={p.id}
            className={`rounded-2xl border-[3px] p-2.5 transition ${
              config.raceMode === 'perPrize' && config.currentPrizeId === p.id
                ? 'border-[#ff5d8f] bg-pink-50'
                : 'border-[#1b1340]/25 bg-slate-50/60'
            }`}
          >
            <div className="flex items-center gap-2">
              {config.raceMode === 'perPrize' && (
                <input
                  type="radio"
                  name="prize"
                  title="Giải cho chặng tiếp theo"
                  className="h-5 w-5 shrink-0 accent-pink-500"
                  checked={config.currentPrizeId === p.id}
                  onChange={() => patch({ currentPrizeId: p.id })}
                />
              )}
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#1b1340] bg-white text-xs font-display">
                #{i + 1}
              </span>
              <input
                className="input !w-12 shrink-0 !px-1 !py-1 text-center text-lg"
                value={p.icon}
                maxLength={4}
                onChange={(e) => upd(p.id, { icon: e.target.value })}
              />
              <input
                className="input !py-1 font-semibold"
                value={p.name}
                placeholder="Tên giải"
                onChange={(e) => upd(p.id, { name: e.target.value })}
              />
              <div className="flex shrink-0 items-center gap-1 text-sm font-bold">
                ×
                <input
                  type="number"
                  min={1}
                  max={999}
                  className="input !w-16 !py-1 text-center"
                  value={p.count}
                  onChange={(e) => upd(p.id, { count: Math.max(1, Math.floor(+e.target.value || 1)) })}
                />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                className="input !py-1 text-sm"
                value={p.gift}
                placeholder="Phần quà (VD: Chai rượu quý)"
                onChange={(e) => upd(p.id, { gift: e.target.value })}
              />
              {done.has(p.id) && (
                <span className="shrink-0 rounded-lg border-2 border-emerald-600 bg-emerald-100 px-1.5 py-0.5 text-xs font-bold text-emerald-700" title="Đã bốc">
                  Đã bốc
                </span>
              )}
              <button className="btn shrink-0 !px-2 !py-1 text-xs" onClick={() => move(i, -1)} title="Lên">
                ↑
              </button>
              <button className="btn shrink-0 !px-2 !py-1 text-xs" onClick={() => move(i, 1)} title="Xuống">
                ↓
              </button>
              <button className="btn btn-red shrink-0 !px-2 !py-1 text-xs" onClick={() => del(p.id)} title="Xóa giải">
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      <button className="btn btn-yellow mt-3 w-full" onClick={add}>
        ＋ Thêm giải thưởng (VD: Giải Khuyến Khích)
      </button>
    </section>
  );
}

interface ConfigProps {
  config: Config;
  setConfig: (c: Config) => void;
  poolSize: number;
}

export function ConfigCard({ config, setConfig, poolSize }: ConfigProps) {
  const patch = (c: Partial<Config>) => setConfig({ ...config, ...c });
  const modes: { k: RaceMode; label: string; desc: string }[] = [
    { k: 'combined', label: '🗼 1 chặng chia tất cả giải', desc: 'Người chạm đỉnh #1, #2, #3... nhận giải theo thứ tự.' },
    { k: 'perPrize', label: '🎯 Mỗi giải một chặng riêng', desc: 'Đua từng giải một cho hồi hộp hơn.' },
  ];

  const skins: { k: UiSkin; label: string; desc: string }[] = [
    { k: 'ocean', label: '🌌 Ocean Fantasy', desc: 'Biển đêm sao & hải đăng đỏ trắng.' },
    { k: 'reef', label: '🫧 Thủy Cung San Hô', desc: 'Đáy biển pastel, san hô & hải đăng vỏ sò.' },
  ];

  return (
    <section className="card flex h-full flex-col gap-4">
      <h2 className="card-title !mb-0">⚙️ Cấu hình chặng đua</h2>

      <div>
        <label className="mb-1.5 block text-sm font-bold">Giao diện hiển thị</label>
        <div className="grid gap-2 sm:grid-cols-2">
          {skins.map((s) => (
            <button
              key={s.k}
              className={`btn !flex-col !items-start !p-3 text-left ${(config.uiSkin ?? 'ocean') === s.k ? 'btn-primary' : 'bg-slate-50'}`}
              onClick={() => patch({ uiSkin: s.k })}
            >
              <span className="text-sm font-bold">{s.label}</span>
              <span className={`text-xs font-normal ${(config.uiSkin ?? 'ocean') === s.k ? 'text-white/90' : 'text-slate-500'}`}>
                {s.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-bold">Cách chia giải</label>
        <div className="grid gap-2 sm:grid-cols-2">
          {modes.map((m) => (
            <button
              key={m.k}
              className={`btn !flex-col !items-start !p-3 text-left ${config.raceMode === m.k ? 'btn-primary' : 'bg-slate-50'}`}
              onClick={() => patch({ raceMode: m.k })}
            >
              <span className="text-sm font-bold">{m.label}</span>
              <span className={`text-xs font-normal ${config.raceMode === m.k ? 'text-white/90' : 'text-slate-500'}`}>
                {m.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-bold">Số tay đua xuất phát</label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={0}
            className="input !w-28"
            value={config.startCount || ''}
            placeholder="Tất cả"
            onChange={(e) => patch({ startCount: Math.max(0, Math.floor(+e.target.value || 0)) })}
          />
          <span className="text-sm text-slate-600">
            {config.startCount
              ? `Ngẫu nhiên ${Math.min(config.startCount, poolSize)}/${poolSize} người`
              : `Toàn bộ pool còn lại (${poolSize})`}
            {(config.startCount || poolSize) > 50 && ' · >50: xếp làn chồng + camera bám nhóm đầu'}
          </span>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-bold">Tốc độ / thời lượng</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DURATIONS) as DurationKey[]).map((k) => (
            <button
              key={k}
              className={`btn ${config.duration === k ? 'btn-primary' : ''}`}
              onClick={() => patch({ duration: k })}
            >
              {DURATIONS[k].icon} {DURATIONS[k].label} (~{DURATIONS[k].sec}s)
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-bold">Chủ đề phương tiện</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(THEMES) as Theme[]).map((k) => (
            <button
              key={k}
              className={`btn ${config.theme === k ? 'btn-primary' : ''}`}
              onClick={() => patch({ theme: k })}
            >
              {THEMES[k].icon} {THEMES[k].label}
            </button>
          ))}
        </div>
      </div>

      <label className="mt-auto flex cursor-pointer items-center gap-2.5 rounded-xl border-[3px] border-[#1b1340]/20 bg-amber-50 p-3 font-semibold">
        <input
          type="checkbox"
          className="h-5 w-5 accent-pink-500"
          checked={config.excludeWinners}
          onChange={(e) => patch({ excludeWinners: e.target.checked })}
        />
        <span>Loại người đã trúng khỏi các lượt đua sau</span>
      </label>
    </section>
  );
}
