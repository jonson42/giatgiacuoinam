import { useEffect, useMemo, useRef, useState } from 'react';
import type { Config, Prize, RaceRecord } from './types';
import { DEFAULT_CONFIG, DEFAULT_PRIZES } from './lib/constants';
import { parseEntries } from './lib/parse';
import { usePersisted, winnersOf } from './lib/storage';
import { sfx } from './lib/audio';
import ImportPanel from './components/ImportPanel';
import { ConfigCard, PrizesCard } from './components/SetupPanel';
import HistoryPanel from './components/HistoryPanel';
import ScanPanel from './components/ScanPanel';
import RaceScreen from './components/RaceScreen';
import LobbyView from './components/LobbyView';
import { ToolbarButtons } from './components/ToolbarButtons';

type Tab = 'lobby' | 'setup' | 'history';
type SetupSub = 'racers' | 'prizes';

export default function App() {
  const [raw, setRaw] = usePersisted<string>('raw', '');
  const [prizes, setPrizes] = usePersisted<Prize[]>('prizes', DEFAULT_PRIZES);
  const [config, setConfig] = usePersisted<Config>('config', DEFAULT_CONFIG);
  const [history, setHistory] = usePersisted<RaceRecord[]>('history', []);
  const [muted, setMuted] = usePersisted<boolean>('muted', false);
  const [view, setView] = useState<'home' | 'race'>('home');
  const [tab, setTab] = useState<Tab>('lobby');
  const [setupSub, setSetupSub] = useState<SetupSub>('racers');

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

  const startRace = () => {
    sfx.unlock();
    setView('race');
  };

  const openSetup = (sub: SetupSub = 'racers') => {
    setSetupSub(sub);
    setTab('setup');
  };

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
        onExit={(target) => {
          setView('home');
          if (target) setTab(target);
        }}
      />
    );
  }

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: 'lobby', label: '🎮 Sảnh chờ' },
    { id: 'setup', label: '⚙️ Setup' },
    { id: 'history', label: '📜 Lịch sử', badge: history.length },
  ];

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col p-4 md:p-5">
      {/* Header gọn gàng + thanh chuyển tab */}
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <button
          onClick={() => setTab('lobby')}
          className="text-left font-display text-2xl text-[#1b1340] drop-shadow-[3px_3px_0_#fff] transition hover:scale-[1.01] md:text-3xl"
        >
          ⛵ VƯỢT BIỂN LEO HẢI ĐĂNG 🗼
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ToolbarButtons muted={muted} setMuted={setMuted} />
        </div>
      </header>

      {/* Thanh Tab điều hướng chính */}
      <nav className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-4 border-[#1b1340] bg-white/90 p-2 shadow-[5px_5px_0_#1b1340] backdrop-blur">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`btn !rounded-xl !px-4 !py-1.5 text-sm md:text-base ${
                tab === t.id ? 'btn-primary' : '!border-[#1b1340]/20 bg-slate-50 !shadow-none hover:bg-slate-100'
              }`}
            >
              <span>{t.label}</span>
              {t.badge != null && t.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs font-bold leading-none ${
                    tab === t.id ? 'bg-white text-pink-600' : 'bg-[#1b1340] text-white'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Nút vào đua nhanh khi đang ở tab Setup hoặc Lịch sử */}
        {tab !== 'lobby' && (
          <button
            className="btn btn-green !px-4 !py-1.5 text-sm md:text-base"
            disabled={pool.length === 0 || prizes.length === 0}
            onClick={startRace}
          >
            🚦 Vào đường đua ({pool.length})
          </button>
        )}
      </nav>

      {/* Nội dung theo tab */}
      <main className="flex-1">
        {tab === 'lobby' && (
          <LobbyView
            prizes={prizes}
            config={config}
            totalEntries={parsed.entries.length}
            poolSize={pool.length}
            onStart={startRace}
            onOpenSetup={openSetup}
          />
        )}

        {tab === 'setup' && (
          <div className="flex flex-col gap-4">
            {/* Sub-tabs trong Setup */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSetupSub('racers')}
                className={`btn !rounded-xl text-sm ${setupSub === 'racers' ? 'btn-yellow' : 'bg-white/90'}`}
              >
                👥 Tay đua & Quét Barcode ({parsed.entries.length})
              </button>
              <button
                onClick={() => setSetupSub('prizes')}
                className={`btn !rounded-xl text-sm ${setupSub === 'prizes' ? 'btn-yellow' : 'bg-white/90'}`}
              >
                🏆 Giải thưởng & Cấu hình đua ({prizes.length})
              </button>
            </div>

            {setupSub === 'racers' ? (
              <div className="grid gap-5 lg:grid-cols-2">
                <ImportPanel raw={raw} setRaw={setRaw} parsed={parsed} remaining={pool.length} />
                <ScanPanel onScan={addCode} total={parsed.entries.length} />
              </div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                <PrizesCard prizes={prizes} setPrizes={setPrizes} config={config} setConfig={setConfig} history={history} />
                <ConfigCard config={config} setConfig={setConfig} poolSize={pool.length} />
              </div>
            )}
          </div>
        )}

        {tab === 'history' && (
          <HistoryPanel history={history} onDelete={deleteRecord} onClear={() => setHistory([])} />
        )}
      </main>
    </div>
  );
}
