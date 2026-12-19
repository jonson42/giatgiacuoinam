import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Config, Prize, RaceRecord } from './types';
import { DEFAULT_CONFIG, DEFAULT_PRIZES } from './lib/constants';
import { parseEntries } from './lib/parse';
import { usePersisted, winnersOf } from './lib/storage';
import { sfx } from './lib/audio';
import {
  createRoom,
  openRoomChannel,
  parseJoinParams,
  sanitizeField,
  type ConnectionStatus,
  type RoomChannel,
  type RoomInfo,
  type WinnerSummary,
} from './lib/room';
import ImportPanel from './components/ImportPanel';
import { ConfigCard, PrizesCard } from './components/SetupPanel';
import HistoryPanel from './components/HistoryPanel';
import QrJoinPanel, { type JoinedLog } from './components/QrJoinPanel';
import QrModal from './components/QrModal';
import GuestJoinView from './components/GuestJoinView';
import RaceScreen from './components/RaceScreen';
import LobbyView from './components/LobbyView';
import OceanFantasyBg from './components/OceanFantasyBg';
import PenguinMascot from './components/PenguinMascot';
import { ToolbarButtons } from './components/ToolbarButtons';

type Tab = 'lobby' | 'setup' | 'history';
type SetupSub = 'racers' | 'prizes';

export default function App() {
  // Nếu mở từ mã QR của người chơi khác → hiển thị giao diện khách nhập tên tham gia
  const guestRoom = useMemo(() => parseJoinParams(), []);
  if (guestRoom) return <GuestJoinView room={guestRoom} />;
  return <HostApp />;
}

function HostApp() {
  const [raw, setRaw] = usePersisted<string>('raw', '');
  const [prizes, setPrizes] = usePersisted<Prize[]>('prizes', DEFAULT_PRIZES);
  const [config, setConfig] = usePersisted<Config>('config', DEFAULT_CONFIG);
  const [history, setHistory] = usePersisted<RaceRecord[]>('history', []);

  // Tự chuyển mặc định 1 lần từ 'sail' cũ sang 'swim' (Người bơi) cho trình duyệt đã lưu cache trước đó
  useEffect(() => {
    try {
      const flag = 'fepv.race.v2.swimDefaulted';
      if (!localStorage.getItem(flag)) {
        localStorage.setItem(flag, '1');
        setConfig((c) => (c.theme === 'sail' ? { ...c, theme: 'swim' } : c));
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [muted, setMuted] = usePersisted<boolean>('muted', false);
  const [room, setRoom] = usePersisted<RoomInfo>('room', createRoom());
  const [baseUrl, setBaseUrl] = usePersisted<string>('qrBaseUrl', '');

  const [view, setView] = useState<'home' | 'race'>('home');
  const [tab, setTab] = useState<Tab>('lobby');
  const [setupSub, setSetupSub] = useState<SetupSub>('racers');
  const [qrOpen, setQrOpen] = useState(false);

  const [connStatus, setConnStatus] = useState<ConnectionStatus>('connecting');
  const [recentJoins, setRecentJoins] = useState<JoinedLog[]>([]);

  useEffect(() => sfx.setMuted(muted), [muted]);

  const uiSkin = config.uiSkin ?? 'ocean';
  useEffect(() => {
    document.documentElement.dataset.skin = uiSkin;
  }, [uiSkin]);

  const toggleSkin = () =>
    setConfig((c) => ({ ...c, uiSkin: (c.uiSkin ?? 'ocean') === 'ocean' ? 'reef' : 'ocean' }));

  const effectiveBaseUrl = baseUrl.trim() || window.location.origin;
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

  // Giữ tham chiếu mới nhất để callback MQTT không bị stale
  const knownCodes = useRef(new Set<string>());
  knownCodes.current = new Set(parsed.entries.map((e) => e.code.toLowerCase()));
  const poolSizeRef = useRef(pool.length);
  poolSizeRef.current = pool.length;
  const seenClientIds = useRef(new Map<string, string>());
  const joinIdc = useRef(0);
  const chRef = useRef<RoomChannel | null>(null);

  const appendEntry = useCallback(
    (codeInput: string, nameInput?: string, deptInput?: string): { status: 'added' | 'dup'; assignedCode: string } => {
      const cleanName = nameInput ? sanitizeField(nameInput, 30) : '';
      const cleanDept = deptInput ? sanitizeField(deptInput, 24) : '';
      const baseCode = sanitizeField(codeInput || cleanName, 20);
      if (!baseCode) return { status: 'dup', assignedCode: '' };
      const key = baseCode.toLowerCase();
      if (knownCodes.current.has(key)) return { status: 'dup', assignedCode: baseCode };
      knownCodes.current.add(key);

      const line = [baseCode, cleanName && cleanName !== baseCode ? cleanName : '', cleanDept]
        .filter((s, i) => (i === 0 ? true : i === 1 ? Boolean(s) || Boolean(cleanDept) : Boolean(s)))
        .join(' - ');
      setRaw((r) => (r.trim() ? r.replace(/\s+$/, '') + '\n' : '') + line);
      return { status: 'added', assignedCode: baseCode };
    },
    [setRaw],
  );

  // Mở kênh phòng đua realtime (hoạt động xuyên suốt mọi tab & cả lúc đang đua)
  useEffect(() => {
    seenClientIds.current.clear();
    const ch = openRoomChannel(room, 'host', {
      onStatus: setConnStatus,
      onMessage: (msg) => {
        if (msg.type !== 'join') return;
        const prevCode = seenClientIds.current.get(msg.clientId);
        if (prevCode) {
          // Khách bấm gửi lại: trả lại ACK cũ thay vì thêm trùng
          ch.sendAck({
            type: 'ack',
            clientId: msg.clientId,
            status: 'added',
            assignedCode: prevCode,
            name: msg.name,
            dept: msg.dept,
            total: knownCodes.current.size,
          });
          return;
        }
        const desiredCode = msg.code || msg.name;
        const res = appendEntry(desiredCode, msg.name, msg.dept);
        if (res.status === 'added') {
          seenClientIds.current.set(msg.clientId, res.assignedCode);
          sfx.beep();
        } else {
          sfx.overtake();
        }
        setRecentJoins((list) =>
          [
            {
              id: ++joinIdc.current,
              code: res.assignedCode,
              name: msg.name,
              dept: msg.dept,
              status: res.status,
              ts: Date.now(),
            },
            ...list,
          ].slice(0, 30),
        );
        ch.sendAck({
          type: 'ack',
          clientId: msg.clientId,
          status: res.status,
          assignedCode: res.assignedCode,
          name: msg.name,
          dept: msg.dept,
          total: knownCodes.current.size,
        });
      },
    });
    chRef.current = ch;
    return () => {
      ch.close();
      chRef.current = null;
    };
  }, [room, appendEntry]);

  const broadcastState = useCallback((phase: 'lobby' | 'countdown' | 'racing' | 'finished', winners?: WinnerSummary[]) => {
    chRef.current?.sendState({
      type: 'state',
      phase,
      total: poolSizeRef.current,
      winners,
    });
  }, []);

  const handleQuickAdd = (code: string, name?: string): 'added' | 'dup' => {
    const res = appendEntry(code, name);
    if (res.status === 'added') sfx.beep();
    else sfx.overtake();
    setRecentJoins((list) =>
      [
        { id: ++joinIdc.current, code: res.assignedCode, name: name || code, status: res.status, ts: Date.now() },
        ...list,
      ].slice(0, 30),
    );
    return res.status;
  };

  const handleNewRoom = () => {
    if (!confirm('Tạo mã phòng QR mới? Link QR cũ sẽ không còn hiệu lực.')) return;
    setRoom(createRoom());
    setRecentJoins([]);
  };

  const saveRecord = (r: RaceRecord) => setHistory((h) => [...h, r]);
  const deleteRecord = (id: string) => setHistory((h) => h.filter((x) => x.id !== id));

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
        onBroadcast={broadcastState}
        onExit={(target) => {
          setView('home');
          broadcastState('lobby');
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
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Nền động theo giao diện: Ocean Fantasy hoặc Thủy Cung San Hô */}
      <OceanFantasyBg skin={uiSkin} />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-3 md:px-6 md:py-4">
      {/* Header đẳng cấp với logo la bàn + nút vàng bóng */}
      <header className="mb-3 flex flex-wrap items-center gap-3">
        <button
          onClick={() => setTab('lobby')}
          className="flex items-center gap-3 text-left transition hover:scale-[1.01]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-yellow-200 bg-gradient-to-br from-[#0f296b] via-[#1d4ed8] to-[#0284c7] text-2xl shadow-[0_0_20px_rgba(253,224,71,0.65),0_4px_10px_rgba(0,0,0,0.45)]">
            🧭
          </span>
          <span className="font-display text-2xl leading-none tracking-wide md:text-3xl lg:text-[2.1rem]">
            <span className="hero-title-shadow text-white">VƯỢT BIỂN </span>
            <span className="hero-gold-text">LEO HẢI ĐĂNG</span>
          </span>
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            className="btn !px-3.5 !py-1.5 text-sm"
            onClick={toggleSkin}
            title="Chuyển đổi giao diện Ocean Fantasy / Thủy Cung San Hô"
          >
            {uiSkin === 'reef' ? '🫧 Thủy Cung' : '🌌 Ocean Fantasy'}
          </button>
          <ToolbarButtons muted={muted} setMuted={setMuted} />
        </div>
      </header>

      {/* Thanh Tab viên thuốc nổi giống giao diện game */}
      <nav className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`pill-tab text-sm md:text-base ${tab === t.id ? 'pill-tab-active' : ''}`}
            >
              <span>{t.label}</span>
              {t.badge != null && t.badge > 0 && (
                <span
                  className={`flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-xs font-extrabold leading-none ${
                    tab === t.id ? 'bg-white text-pink-600' : 'bg-[#1d4ed8] text-white shadow-sm'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab !== 'lobby' && (
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-yellow !px-4 !py-1.5 text-sm" onClick={() => setQrOpen(true)}>
              📱 Mã QR ({room.code})
            </button>
            <button
              className="btn btn-green !px-5 !py-1.5 text-sm md:text-base"
              disabled={pool.length === 0 || prizes.length === 0}
              onClick={startRace}
            >
              🚦 Vào đường đua ({pool.length})
            </button>
          </div>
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
            roomCode={room.code}
            connStatus={connStatus}
            onStart={startRace}
            onOpenQr={() => setQrOpen(true)}
            onOpenSetup={openSetup}
          />
        )}

        {tab === 'setup' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSetupSub('racers')}
                className={`btn !rounded-xl text-sm ${setupSub === 'racers' ? 'btn-yellow' : 'bg-white/90'}`}
              >
                👥 Tay đua & Mã QR ({parsed.entries.length})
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
                <QrJoinPanel
                  room={room}
                  baseUrl={effectiveBaseUrl}
                  setBaseUrl={setBaseUrl}
                  status={connStatus}
                  recent={recentJoins}
                  total={pool.length}
                  onNewRoom={handleNewRoom}
                  onOpenModal={() => setQrOpen(true)}
                  onQuickAdd={handleQuickAdd}
                />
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

      {qrOpen && (
        <QrModal
          room={room}
          baseUrl={effectiveBaseUrl}
          status={connStatus}
          recent={recentJoins}
          poolSize={pool.length}
          totalEntries={parsed.entries.length}
          onClose={() => setQrOpen(false)}
          onStart={startRace}
        />
      )}

      {/* Chú chim cánh cụt dễ thương đi qua lại ở góc dưới màn hình chính */}
      <PenguinMascot />
      </div>
    </div>
  );
}
