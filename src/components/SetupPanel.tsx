import type { Config, DurationKey, Prize, RaceMode, RaceRecord, Theme } from '../types';
import { DURATIONS, THEMES } from '../lib/constants';

interface Props {
  prizes: Prize[];
  setPrizes: (p: Prize[]) => void;
  config: Config;
  setConfig: (c: Config) => void;
  history: RaceRecord[];
  poolSize: number;
}

export default function SetupPanel({ prizes, setPrizes, config, setConfig, history, poolSize }: Props) {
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
  const modes: { k: RaceMode; label: string }[] = [
    { k: 'combined', label: '🗼 1 chặng đua chia tất cả giải' },
    { k: 'perPrize', label: '🎯 Mỗi giải một chặng riêng' },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="card">
        <h2 className="card-title">🏆 Giải thưởng</h2>
        <p className="mb-2 text-sm text-slate-600">
          Thứ tự từ trên xuống = thứ hạng chạm đỉnh hải đăng. Mỗi giải có tên, phần quà và số người nhận. Tổng: <b>{total}</b> người.
        </p>
        <div className="flex flex-col gap-2">
          {prizes.map((p, i) => (
            <div key={p.id} className={`rounded-xl border-[3px] p-1.5 ${config.raceMode === 'perPrize' && config.currentPrizeId === p.id ? 'border-[#ff5d8f] bg-pink-50' : 'border-[#1b1340]/25'}`}>
              <div className="flex items-center gap-1.5">
                {config.raceMode === 'perPrize' && (
                  <input type="radio" name="prize" title="Giải cho chặng tiếp theo" className="h-5 w-5 accent-pink-500" checked={config.currentPrizeId === p.id} onChange={() => patch({ currentPrizeId: p.id })} />
                )}
                <input className="input !w-12 !px-1 !py-1 text-center text-xl" value={p.icon} maxLength={4} onChange={(e) => upd(p.id, { icon: e.target.value })} />
                <input className="input !py-1" value={p.name} placeholder="Tên giải" onChange={(e) => upd(p.id, { name: e.target.value })} />
                <div className="flex items-center gap-1 text-sm font-semibold">
                  ×
                  <input type="number" min={1} max={999} className="input !w-16 !py-1 text-center" value={p.count} onChange={(e) => upd(p.id, { count: Math.max(1, Math.floor(+e.target.value || 1)) })} />
                </div>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <input className="input !py-1 text-sm" value={p.gift} placeholder="Phần quà (VD: Chai rượu quý)" onChange={(e) => upd(p.id, { gift: e.target.value })} />
                {done.has(p.id) && <span title="Đã bốc">✅</span>}
                <button className="btn !px-1.5 !py-0.5" onClick={() => move(i, -1)}>↑</button>
                <button className="btn !px-1.5 !py-0.5" onClick={() => move(i, 1)}>↓</button>
                <button className="btn btn-red !px-1.5 !py-0.5" onClick={() => del(p.id)}>✕</button>
              </div>
            </div>
          ))}
        </div>
        <button className="btn btn-yellow mt-3" onClick={add}>＋ Thêm giải (VD: Khuyến Khích)</button>
      </section>

      <section className="card">
        <h2 className="card-title">⚙️ Cấu hình chặng đua</h2>

        <label className="mb-1 block text-sm font-bold">Cách chia giải</label>
        <div className="mb-3 flex flex-wrap gap-2">
          {modes.map((m) => (
            <button key={m.k} className={`btn ${config.raceMode === m.k ? 'btn-primary' : ''}`} onClick={() => patch({ raceMode: m.k })}>
              {m.label}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-sm font-bold">Số tay đua xuất phát</label>
        <div className="mb-3 flex items-center gap-2">
          <input type="number" min={0} className="input !w-28" value={config.startCount || ''} placeholder="Tất cả" onChange={(e) => patch({ startCount: Math.max(0, Math.floor(+e.target.value || 0)) })} />
          <span className="text-sm text-slate-600">
            {config.startCount ? `Ngẫu nhiên ${Math.min(config.startCount, poolSize)}/${poolSize} người` : `Toàn bộ pool còn lại (${poolSize})`}
            {(config.startCount || poolSize) > 50 && ' · >50: xếp làn chồng + camera bám nhóm đầu'}
          </span>
        </div>

        <label className="mb-1 block text-sm font-bold">Tốc độ / thời lượng</label>
        <div className="mb-3 flex flex-wrap gap-2">
          {(Object.keys(DURATIONS) as DurationKey[]).map((k) => (
            <button key={k} className={`btn ${config.duration === k ? 'btn-primary' : ''}`} onClick={() => patch({ duration: k })}>
              {DURATIONS[k].icon} {DURATIONS[k].label} (~{DURATIONS[k].sec}s)
            </button>
          ))}
        </div>

        <label className="mb-1 block text-sm font-bold">Chủ đề phương tiện</label>
        <div className="mb-3 flex flex-wrap gap-2">
          {(Object.keys(THEMES) as Theme[]).map((k) => (
            <button key={k} className={`btn ${config.theme === k ? 'btn-primary' : ''}`} onClick={() => patch({ theme: k })}>
              {THEMES[k].icon} {THEMES[k].label}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-pink-500" checked={config.excludeWinners} onChange={(e) => patch({ excludeWinners: e.target.checked })} />
          Loại người đã trúng khỏi các lượt đua sau
        </label>
      </section>
    </div>
  );
}
