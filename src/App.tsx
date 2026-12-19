import { useEffect, useMemo, useRef, useState } from 'react';
import type { Config, Prize, RaceRecord } from './types';
import { DEFAULT_CONFIG, DEFAULT_PRIZES } from './lib/constants';
import { parseEntries } from './lib/parse';
import { usePersisted, winnersOf } from './lib/storage';
import { sfx } from './lib/audio';
import ImportPanel from './components/ImportPanel';
import SetupPanel from './components/SetupPanel';
import HistoryPanel from './components/HistoryPanel';
import ScanPanel from './components/ScanPanel';
import RaceScreen from './components/RaceScreen';
import { ToolbarButtons } from './components/ToolbarButtons';

export default function App() {
  const [raw, setRaw] = usePersisted<string>('raw', '');
  const [prizes, setPrizes] = usePersisted<Prize[]>('prizes', DEFAULT_PRIZES);
  const [config, setConfig] = usePersisted<Config>('config', DEFAULT_CONFIG);
  const [history, setHistory] = usePersisted<RaceRecord[]>('history', []);
  const [muted, setMuted] = usePersisted<boolean>('muted', false);
  const [view, setView] = useState<'setup' | 'race'>('setup');

  useEffect(() => sfx.setMuted(muted), [muted]);

  const parsed = useMemo(() => parseEntries(raw), [raw]);

  // Pool = danh sách hợp lệ – người đã trúng (nếu bật) – người vắng mặt
  const pool = useMemo(() => {
    const ex = new Set<string>();
    for (const h of history) {
      h.absent.forEach((c) => ex.add(c.toLowerCase()));
      if (config.excludeWinners) winnersOf(h).forEach((w) => ex.add(w.code.toLowerCase()));
    }
    return parsed.entries.filter((e) => !ex.has(e.code.toLowerCase()));
  }, [parsed, history, config.excludeWinners]);

  // Quét barcode → thêm mã vào danh sách tham gia
  const known = useRef(new Set<string>());
  known.current = new Set(parsed.entries.map((e) => e.code.toLowerCase()));
  const addCode = (code: string): 'added' | 'dup' => {
    const key = code.toLowerCase();
    if (known.current.has(key)) return 'dup';
    known.current.add(key);
    setRaw((r) => (r.trim() ? r.replace(/\s+$/, '') + '\n' : '') + code);
    return 'added';
  };

  const saveRecord = (r: RaceRecord) => setHistory((h) => [...h, r]);
  const deleteRecord = (id: string) => setHistory((h) => h.filter((x) => x.id !== id));
  const markAbsent = (id: string, code: string) =>
    setHistory((h) => h.map((x) => (x.id === id && !x.absent.includes(code) ? { ...x, absent: [...x.absent, code] } : x)));

  const currentPrize = prizes.find((p) => p.id === config.currentPrizeId) ?? prizes[0];
  const totalWinners = prizes.reduce((s, p) => s + p.count, 0);

  if (view === 'race') {
    return (
      <RaceScreen
        pool={pool}
        prizes={prizes}
        config={config}
        setConfig={setConfig}
        history={history}
        muted={muted}
        setMuted={setMuted}
        onSave={saveRecord}
        onDelete={deleteRecord}
        onAbsent={markAbsent}
        onExit={() => setView('setup')}
      />
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6">
      <header className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl text-[#1b1340] drop-shadow-[3px_3px_0_#fff] md:text-5xl">⛵ VƯỢT BIỂN LEO HẢI ĐĂNG 🗼</h1>
        <div className="ml-auto flex flex-wrap gap-2">
          <ToolbarButtons muted={muted} setMuted={setMuted} />
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5">
          <ImportPanel raw={raw} setRaw={setRaw} parsed={parsed} remaining={pool.length} />
          <ScanPanel onScan={addCode} total={parsed.entries.length} />
        </div>
        <SetupPanel prizes={prizes} setPrizes={setPrizes} config={config} setConfig={setConfig} history={history} poolSize={pool.length} />
        <HistoryPanel history={history} onDelete={deleteRecord} onClear={() => setHistory([])} />
      </div>

      <div className="mt-6 flex flex-col items-center gap-2">
        <button
          className="btn btn-primary animate-floaty !rounded-3xl !px-10 !py-4 font-display text-2xl"
          disabled={pool.length === 0 || prizes.length === 0}
          onClick={() => {
            sfx.unlock();
            setView('race');
          }}
        >
          🚦 VÀO ĐƯỜNG ĐUA
        </button>
        <p className="text-sm font-semibold text-[#1b1340]">
          {prizes.length === 0 ? 'Hãy thêm giải thưởng' : config.raceMode === 'combined' ? `Một chặng chia ${prizes.length} giải · ${totalWinners} người nhận quà` : `Chặng tiếp theo: ${currentPrize?.name} (Top ${currentPrize?.count})`} · Dữ liệu tự lưu trong trình duyệt · Phím Space để xuất phát / đua tiếp
        </p>
      </div>
    </div>
  );
}
