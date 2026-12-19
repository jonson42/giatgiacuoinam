import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Config, Entry, Prize, RaceRecord, Theme } from '../types';
import type { WinnerSummary } from '../lib/room';
import { RaceEngine, shuffle } from '../lib/engine';
import { RaceRenderer } from '../lib/renderer';
import { DURATIONS, THEMES } from '../lib/constants';
import { sfx } from '../lib/audio';
import { awardsOf, winnersOf } from '../lib/storage';
import Confetti from './Confetti';
import PrizeArt from './PrizeArt';
import { ToolbarButtons } from './ToolbarButtons';

type Phase = 'idle' | 'countdown' | 'racing' | 'finished';
interface LBRow {
  code: string;
  name?: string;
  p: number;
  finished: boolean;
}
interface Msg {
  id: number;
  text: string;
  type: string;
}

interface Props {
  pool: Entry[];
  prizes: Prize[];
  config: Config;
  setConfig: (c: Config) => void;
  history: RaceRecord[];
  muted: boolean;
  setMuted: (m: boolean) => void;
  onSave: (r: RaceRecord) => void;
  onDelete: (id: string) => void;
  onExit: (tab?: 'lobby' | 'setup' | 'history') => void;
  onBroadcast?: (phase: 'lobby' | 'countdown' | 'racing' | 'finished', winners?: WinnerSummary[]) => void;
}

function codeSizeCls(code: string, isFirst = false): string {
  const len = code.length;
  if (isFirst) {
    if (len <= 8) return 'text-3xl';
    if (len <= 13) return 'text-xl';
    if (len <= 18) return 'text-base';
    return 'text-sm';
  }
  if (len <= 8) return 'text-2xl';
  if (len <= 13) return 'text-lg';
  if (len <= 18) return 'text-sm';
  return 'text-xs';
}

export default function RaceScreen(props: Props) {
  const { pool, prizes, config, setConfig, history, muted, setMuted, onDelete, onExit } = props;
  const prize = prizes.find((p) => p.id === config.currentPrizeId) ?? prizes[0];
  // Các hạng giải của chặng này: gộp (giải chưa bốc) hoặc từng giải một
  const tiers = useMemo<Prize[]>(() => {
    if (config.raceMode === 'combined') {
      const doneIds = new Set(history.flatMap((h) => h.tiers.map((t) => t.id)));
      const rem = prizes.filter((p) => !doneIds.has(p.id));
      return rem.length ? rem : prizes;
    }
    return prize ? [prize] : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prizes, history, config.raceMode, prize?.id]);
  const need = tiers.reduce((s, t) => s + t.count, 0);
  const tiersKey = tiers.map((t) => `${t.id}:${t.count}`).join('|');
  const n = config.startCount ? Math.min(config.startCount, pool.length) : pool.length;
  const canStart = tiers.length > 0 && n >= need && n > 0;

  const [phase, setPhaseState] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [version, setVersion] = useState(0);
  const [count, setCount] = useState<string | null>(null);
  const [hud, setHud] = useState<{ top: LBRow[]; time: number; pct: number }>({ top: [], time: 0, pct: 0 });
  const [ticker, setTicker] = useState<Msg[]>([]);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [overlay, setOverlay] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RaceEngine | null>(null);
  const rendererRef = useRef(new RaceRenderer());
  const timers = useRef<number[]>([]);
  const latest = useRef({ props, prize, canStart, tiers, need });
  latest.current = { props, prize, canStart, tiers, need };

  // Chuẩn bị đường đua khi đang ở trạng thái chờ
  useEffect(() => {
    if (phase !== 'idle') return;
    if (!canStart) {
      engineRef.current = null;
      return;
    }
    const sample = shuffle(pool).slice(0, n);
    engineRef.current = new RaceEngine(sample, DURATIONS[config.duration].sec, need, config.theme);
    rendererRef.current.reset();
    setHud({ top: [], time: 0, pct: 0 });
    setTicker([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, pool, tiersKey, n, config.theme, config.duration, canStart, version]);

  const finish = useCallback(() => {
    const eng = engineRef.current;
    const { props: pr, tiers: tr, need: nd } = latest.current;
    if (!eng || !tr.length) return;
    phaseRef.current = 'finished';
    const rec: RaceRecord = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      index: Math.max(0, ...pr.history.map((h) => h.index)) + 1,
      ts: Date.now(),
      tiers: tr,
      prizeName: tr.map((t) => t.name).join(' + '),
      count: nd,
      ranking: eng.result(10),
      absent: [],
    };
    pr.onSave(rec);
    pr.onBroadcast?.(
      'finished',
      awardsOf(rec).map((a) => ({
        code: a.row.code,
        name: a.row.name,
        dept: a.row.dept,
        prizeName: a.tier.name,
        gift: a.tier.gift,
        icon: a.tier.icon,
        overall: a.overall,
      })),
    );
    setRecordId(rec.id);
    setOverlay(true);
    setPhaseState('finished');
    sfx.fanfare();
  }, []);

  // Vòng lặp 60fps
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    let lastMsg = 0;
    let idc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const cv = canvasRef.current;
      const box = boxRef.current;
      if (cv && box) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = box.clientWidth;
        const h = box.clientHeight;
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
          cv.width = Math.round(w * dpr);
          cv.height = Math.round(h * dpr);
        }
        const ctx = cv.getContext('2d')!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const eng = engineRef.current;
        const ph = phaseRef.current;
        if (eng && ph === 'racing') {
          eng.step(dt);
          for (const ev of eng.drainEvents()) {
            if (ev.important) {
              if (ev.type === 'turbo' || ev.type === 'flip') sfx.turbo();
              else if (ev.type === 'stall') sfx.slip();
              else if (ev.type === 'lead') sfx.overtake();
              else if (ev.type === 'finish') sfx.finish();
            }
            const prio = ev.type === 'lead' || ev.type === 'flip' || ev.type === 'finish' || ev.type === 'start';
            if (ev.important && (prio || now - lastMsg > 600)) {
              lastMsg = now;
              setTicker((t) => [...t.slice(-3), { id: ++idc, text: ev.text, type: ev.type }]);
            }
          }
          if (eng.done) finish();
        }
        rendererRef.current.draw(
          ctx,
          w,
          h,
          eng,
          dt,
          ph === 'racing' || ph === 'finished',
          latest.current.props.config.uiSkin ?? 'ocean',
        );
        if (eng && now - hudAt > 110) {
          hudAt = now;
          setHud({
            top: eng.order.slice(0, 5).map((r) => ({ code: r.code, name: r.name, p: Math.min(1, r.p), finished: r.finished })),
            time: eng.time,
            pct: Math.min(1, eng.order[0].p),
          });
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      timers.current.forEach(clearTimeout);
    };
  }, [finish]);

  const start = useCallback(() => {
    if (phaseRef.current !== 'idle' || !engineRef.current || !latest.current.canStart) return;
    sfx.unlock();
    setPhase('countdown');
    latest.current.props.onBroadcast?.('countdown');
    setTicker([]);
    const seq = ['3', '2', '1', 'GO!'];
    seq.forEach((s, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setCount(s);
          if (s === 'GO!') {
            sfx.go();
            setPhase('racing');
            latest.current.props.onBroadcast?.('racing');
          } else sfx.beep();
        }, i * 900),
      );
    });
    timers.current.push(window.setTimeout(() => setCount(null), 3 * 900 + 1000));
  }, []);

  const next = useCallback(() => {
    const { props: pr, prize: pz } = latest.current;
    if (pr.config.raceMode === 'perPrize') {
      const doneIds = new Set(pr.history.map((h) => h.tiers.map((t) => t.id)).flat());
      const idx = pr.prizes.findIndex((p) => p.id === pz?.id);
      const order = [...pr.prizes.slice(idx + 1), ...pr.prizes.slice(0, idx + 1)];
      const nextPrize = order.find((p) => !doneIds.has(p.id)) ?? pz;
      if (nextPrize) pr.setConfig({ ...pr.config, currentPrizeId: nextPrize.id });
    }
    setRecordId(null);
    setPhase('idle');
    latest.current.props.onBroadcast?.('lobby');
    setVersion((v) => v + 1);
  }, []);

  const undo = () => {
    if (recordId) onDelete(recordId);
    setRecordId(null);
    setPhase('idle');
    latest.current.props.onBroadcast?.('lobby');
    setVersion((v) => v + 1);
  };

  // Phím Space: bắt đầu / đua tiếp
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const t = e.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
      e.preventDefault();
      (document.activeElement as HTMLElement | null)?.blur?.();
      if (e.repeat) return;
      if (phaseRef.current === 'idle') start();
      else if (phaseRef.current === 'finished') next();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [start, next]);

  const rec = history.find((h) => h.id === recordId);
  const winners = rec ? winnersOf(rec) : [];
  const awards = rec ? awardsOf(rec) : [];

  const topPrizes = prizes.slice(0, 3);
  const prizePillCls = [
    'bg-gradient-to-b from-[#fff7cc] to-[#ffe066] border-[#fff3a1] text-[#122048] shadow-[0_3px_0_#b45309,0_4px_12px_rgba(255,212,59,0.45)]',
    'bg-gradient-to-b from-[#e0f2fe] to-[#7dd3fc] border-[#e0f2fe] text-[#0c4a6e] shadow-[0_3px_0_#0369a1,0_4px_12px_rgba(56,189,248,0.4)]',
    'bg-gradient-to-b from-[#ffedd5] to-[#fdba74] border-[#ffedd5] text-[#7c2d12] shadow-[0_3px_0_#c2410c,0_4px_12px_rgba(251,146,60,0.4)]',
  ];
  const latestMsg = ticker[ticker.length - 1];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0284c7] text-white">
      {/* Thanh Header bóng bẩy xanh biển */}
      <header className="race-topbar relative z-20 flex flex-wrap items-center gap-2.5 px-3 py-2 md:px-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-yellow-200 bg-gradient-to-br from-amber-300 to-amber-600 text-2xl shadow-[0_3px_0_#78350f,0_0_14px_rgba(253,224,71,0.6)]">
            ☸️
          </span>
          <div className="leading-none">
            <div className="font-display text-sm tracking-wide text-white hero-title-shadow md:text-base">
              VƯỢT BIỂN
            </div>
            <div className="font-display text-sm tracking-wide hero-gold-text md:text-base">
              LEO HẢI ĐĂNG
            </div>
          </div>
        </div>

        {/* 3 huy hiệu giải thưởng giữa thanh header */}
        {phase === 'idle' && config.raceMode === 'perPrize' ? (
          <select
            className="rounded-full border-2 border-yellow-200 bg-yellow-300 px-3 py-1 text-sm font-bold text-[#122048] shadow"
            value={prize?.id ?? ''}
            onChange={(e) => setConfig({ ...config, currentPrizeId: e.target.value })}
          >
            {prizes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.icon} {p.name} – {p.gift} (Top {p.count})
              </option>
            ))}
          </select>
        ) : (
          <div className="mx-auto hidden flex-wrap items-center justify-center gap-2 lg:flex">
            {topPrizes.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center gap-2 rounded-full border-2 px-3.5 py-1 text-left ${prizePillCls[idx] ?? prizePillCls[1]}`}
              >
                <span className="text-xl leading-none">{p.icon}</span>
                <div className="leading-tight">
                  <div className="text-[11px] font-extrabold uppercase opacity-80">{p.name}</div>
                  <div className="text-xs font-bold">{p.gift}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="ml-auto flex items-center gap-2 text-[#122048]">
          <span className="hidden rounded-full border border-white/40 bg-white/15 px-3 py-1 text-xs font-bold text-white sm:inline-flex">
            👥 {engineRef.current?.racers.length ?? n}
          </span>
          <ToolbarButtons muted={muted} setMuted={setMuted} />
          <button
            className="btn btn-yellow !h-9 !w-9 !p-0 text-base font-extrabold"
            title="Quay về Setup"
            onClick={() => onExit('setup')}
            disabled={phase === 'countdown' || phase === 'racing'}
          >
            ✕
          </button>
        </div>
      </header>

      {/* Đường đua Canvas toàn màn hình */}
      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* Bảng xếp hạng Top 5 trực tiếp (kính xanh hoàng gia) */}
        {(phase === 'racing' || phase === 'finished') && (
          <div className="race-lb absolute right-3 top-[94px] z-10 w-64 rounded-2xl p-2.5 text-white backdrop-blur-md">
            <div className="mb-2 flex items-center justify-center gap-1.5 font-display text-sm tracking-wide text-yellow-300 drop-shadow">
              <span>🏆</span>
              <span>TOP 5 TRỰC TIẾP</span>
            </div>
            <div className="relative" style={{ height: 5 * 42 }}>
              {hud.top.map((r, i) => {
                const badgeBg =
                  i === 0
                    ? 'bg-gradient-to-b from-yellow-200 to-amber-500 text-[#122048] border-yellow-100'
                    : i === 1
                    ? 'bg-gradient-to-b from-slate-100 to-slate-400 text-[#122048] border-white'
                    : i === 2
                    ? 'bg-gradient-to-b from-orange-200 to-amber-700 text-white border-orange-200'
                    : 'bg-gradient-to-b from-sky-400 to-blue-700 text-white border-sky-200';
                return (
                  <div
                    key={r.code}
                    className={`absolute left-0 right-0 flex h-9 items-center gap-2 rounded-full border px-1.5 transition-transform duration-300 ${
                      i === 0
                        ? 'border-yellow-100 bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-[#122048] shadow-[0_0_16px_rgba(250,204,21,0.55)]'
                        : 'border-white/20 bg-white/10 text-white'
                    }`}
                    style={{ transform: `translateY(${i * 42}px)` }}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-display text-xs shadow ${badgeBg}`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">
                      {r.code}
                      {r.name && r.name !== r.code && (
                        <span className="ml-1 text-xs font-medium opacity-70">{r.name}</span>
                      )}
                    </span>
                    <span className="pr-1.5 text-xs font-extrabold">
                      {r.finished ? '🏁' : `${Math.round(r.p * 100)}%`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Thanh HUD phía dưới: Trực tiếp + Thanh tiến độ + Bình luận */}
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10 flex flex-wrap items-center gap-2.5">
          {/* Pill TRỰC TIẾP + thời gian */}
          <div className="flex shrink-0 items-center gap-2 rounded-full border-2 border-sky-200 bg-gradient-to-b from-blue-600 to-blue-900 px-3 py-1 text-xs font-bold text-white shadow-[0_4px_14px_rgba(4,16,48,0.55)] md:text-sm">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm shadow">
              ⏱
            </span>
            <span className="font-display tracking-wide">TRỰC TIẾP</span>
            <span className="rounded-full bg-black/25 px-2 py-0.5 font-mono text-xs text-yellow-200">
              {hud.time.toFixed(1)}s
            </span>
          </div>

          {/* Thanh tiến độ lấp lánh dẫn tới cờ đích */}
          <div className="relative flex h-9 min-w-[140px] flex-1 items-center rounded-full border-2 border-sky-200/90 bg-[#082f6e]/85 px-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45),0_4px_14px_rgba(4,16,48,0.4)] backdrop-blur-sm">
            <div className="relative h-3 w-full rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-yellow-300 to-amber-500 shadow-[0_0_12px_rgba(253,224,71,0.7)] transition-[width] duration-150"
                style={{ width: `${Math.round(hud.pct * 100)}%` }}
              />
              <span
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] transition-[left] duration-150"
                style={{ left: `${Math.max(3, Math.min(97, hud.pct * 100))}%` }}
              >
                {config.theme === 'swim' ? '🏊' : config.theme === 'speed' ? '🚤' : config.theme === 'random' ? '🐬' : '⛵'}
              </span>
            </div>
            <span className="ml-2 text-lg">🏁</span>
          </div>

          {/* Pill bình luận trực tiếp */}
          <div className="flex max-w-full shrink-0 items-center gap-2 rounded-full border-2 border-white bg-white/95 px-4 py-1.5 text-[#122048] shadow-[0_4px_16px_rgba(4,16,48,0.45)] sm:max-w-sm">
            <span className="text-base">🚀</span>
            <span key={latestMsg?.id ?? 'idle'} className="animate-slidein truncate text-xs font-bold md:text-sm">
              {latestMsg?.text ??
                (phase === 'idle'
                  ? 'Sẵn sàng xuất phát!'
                  : phase === 'finished'
                  ? 'Đã có chủ nhân các giải thưởng!'
                  : 'Các tay đua đang tranh tài quyết liệt!')}
            </span>
          </div>
        </div>

        {/* Chờ xuất phát */}
        {phase === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#062a68]/20 p-4">
            {canStart ? (
              <>
                <button
                  className="btn btn-primary animate-floaty !px-10 !py-4 font-display text-2xl tracking-wide md:text-3xl"
                  onClick={start}
                >
                  🚦 XUẤT PHÁT <span className="ml-2 font-body text-sm font-bold opacity-90">(Space)</span>
                </button>
                {/* Chuyển nhanh nhân vật ngay trên màn hình đua */}
                <div className="glass-bar inline-flex flex-wrap items-center justify-center gap-1.5 !p-1.5">
                  {(Object.keys(THEMES) as Theme[]).map((k) => (
                    <button
                      key={k}
                      className={`btn !px-3 !py-1 text-xs md:text-sm ${config.theme === k ? 'btn-primary' : '!border-transparent bg-white/70 !shadow-none hover:bg-white'}`}
                      onClick={() => setConfig({ ...config, theme: k })}
                    >
                      {THEMES[k].icon} {THEMES[k].label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="card max-w-md text-center text-[#122048]">
                <div className="mb-1 text-4xl">😅</div>
                <b>Không đủ tay đua!</b>
                <p className="text-sm">
                  Cần ít nhất {need} người, hiện chỉ có {n}. Hãy nhập thêm danh sách (hoặc mời quét mã QR), giảm số người nhận giải, hoặc bỏ chọn “loại người đã trúng”.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Đếm ngược 3 - 2 - 1 - GO! kiểu splash vàng rực */}
        {count && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div className="relative flex items-center justify-center">
              <div className="absolute h-[26vw] w-[26vw] rounded-full bg-sky-100/35 blur-2xl" />
              <div
                key={count}
                className="go-text animate-pop relative font-display text-[17vw] leading-none tracking-wider"
              >
                {count}
              </div>
            </div>
          </div>
        )}
      </div>

      <Confetti active={phase === 'finished' && overlay} />

      {/* Vinh danh */}
      {phase === 'finished' && rec && !overlay && (
        <button className="btn btn-yellow fixed bottom-14 left-1/2 z-50 -translate-x-1/2 text-[#1b1340]" onClick={() => setOverlay(true)}>
          🏆 Xem lại bảng vinh danh
        </button>
      )}
      {phase === 'finished' && rec && overlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-[#061844]/80 p-3 backdrop-blur-sm">
          <div className="relative z-[70] flex max-h-full w-full max-w-6xl flex-col items-center gap-3 text-center">
            <div className="animate-pop font-display text-2xl text-yellow-300 drop-shadow-[4px_4px_0_#102458] md:text-4xl">
              🗼 VINH DANH ĐỈNH HẢI ĐĂNG 🎉
            </div>
            <div className="scroll-thin flex w-full flex-col items-center gap-3 overflow-auto px-2 pb-1 pt-9">
              {/* Bục Top 3: luôn đảm bảo #1 cao nhất > #2 > #3 */}
              {rec.tiers.length > 1 && awards.length > 0 && (() => {
                const top3 = awards.slice(0, 3);
                const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
                const colors = ['#ff5d8f', '#16a34a', '#f97316'];
                return (
                  <div className="flex flex-wrap items-end justify-center gap-4">
                    {podiumOrder.map((a) => {
                      const isFirst = a.overall === 1;
                      const isSecond = a.overall === 2;
                      const medal = isFirst ? '🥇' : isSecond ? '🥈' : '🥉';
                      const cardCls = isFirst ? 'prize-card-gold' : isSecond ? 'prize-card-teal' : 'prize-card-coral';
                      const imgH = isFirst ? 176 : isSecond ? 146 : 120;
                      const cardW = isFirst ? 268 : isSecond ? 240 : 228;
                      return (
                        <div
                          key={a.row.code}
                          className={`animate-pop relative flex flex-col items-center overflow-visible rounded-[26px] p-2.5 text-[#122048] ${cardCls}`}
                          style={{
                            animationDelay: `${(a.overall - 1) * 0.18}s`,
                            width: cardW,
                          }}
                        >
                          {isFirst && (
                            <div className="pointer-events-none absolute inset-x-0 -top-10 flex justify-center">
                              <span className="animate-floaty text-5xl drop-shadow-[0_4px_8px_rgba(180,83,9,0.55)]">👑</span>
                            </div>
                          )}
                          <div className="mb-1.5 flex items-center gap-1 rounded-full border-2 border-white bg-white/95 px-3 py-0.5 text-xs font-bold shadow md:text-sm">
                            <span>{medal}</span>
                            <span>{a.tier.name}</span>
                          </div>
                          <div
                            className="w-full overflow-hidden rounded-[18px] border-2 border-white bg-white shadow-inner"
                            style={{ height: imgH }}
                          >
                            <PrizeArt
                              gift={a.tier.gift}
                              overall={a.overall}
                              color={colors[a.overall - 1] ?? '#3b82f6'}
                              size={imgH}
                              className="h-full w-full"
                            />
                          </div>
                          {/* Khối tên/mã chiều cao cố định để #3 không bao giờ cao hơn #2 */}
                          <div className="mt-1.5 flex h-[64px] w-full min-w-0 flex-col items-center justify-center overflow-hidden px-1">
                            <div
                              className={`w-full break-all font-display leading-tight text-pink-600 ${codeSizeCls(a.row.code, isFirst)}`}
                              title={a.row.code}
                            >
                              {a.row.code}
                            </div>
                            {a.row.name && (
                              <div className="mt-0.5 w-full truncate text-xs font-bold text-[#122048]" title={a.row.name}>
                                {a.row.name}
                              </div>
                            )}
                            {a.row.dept && (
                              <div className="w-full truncate text-[11px] font-semibold text-slate-600" title={a.row.dept}>
                                {a.row.dept}
                              </div>
                            )}
                          </div>
                          <div className="mt-1 flex max-w-full items-center gap-1 rounded-full border-2 border-white bg-white/95 px-3 py-0.5 text-xs font-bold shadow md:text-sm">
                            <span>{a.tier.icon}</span>
                            <span className="truncate">{a.tier.gift}</span>
                          </div>
                          <div className="mt-1 text-[11px] font-semibold text-[#122048]/75">
                            Hạng {a.overall}
                            {a.row.time != null && ` · ${a.row.time.toFixed(2)}s`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Các giải còn lại (Khuyến khích...) hoặc chế độ từng giải một */}
              {(() => {
                const rest = rec.tiers.length > 1 ? awards.slice(3) : awards;
                if (!rest.length) return null;
                const single = rest.length === 1 && rec.tiers.length === 1;
                return (
                  <div className="flex w-full flex-wrap items-stretch justify-center gap-2.5">
                    {rest.map((a, idx) => (
                      <div
                        key={a.row.code}
                        className="animate-pop flex flex-col items-center overflow-hidden rounded-2xl border-2 border-white/90 bg-white/95 p-2.5 text-[#122048] shadow-[0_6px_18px_rgba(4,16,48,0.4)]"
                        style={{
                          animationDelay: `${(rec.tiers.length > 1 ? 0.55 : 0) + idx * 0.06}s`,
                          width: single ? 320 : 184,
                        }}
                      >
                        <div className="mb-1 text-[11px] font-extrabold uppercase text-purple-700">
                          {a.tier.icon} {a.tier.name}
                          {a.tier.count > 1 ? ` #${a.tierRank}` : ''}
                        </div>
                        <PrizeArt
                          gift={a.tier.gift}
                          overall={a.overall}
                          color={`hsl(${(idx * 57 + 200) % 360}, 75%, 56%)`}
                          size={single ? 140 : 66}
                          className="rounded-xl"
                        />
                        <div
                          className={`mt-1 w-full break-all font-display leading-tight text-pink-600 ${codeSizeCls(a.row.code, single)}`}
                          title={a.row.code}
                        >
                          {a.row.code}
                        </div>
                        {a.row.name && (
                          <div className="w-full truncate text-xs font-bold" title={a.row.name}>
                            {a.row.name}
                          </div>
                        )}
                        {a.row.dept && (
                          <div className="w-full truncate text-[11px] font-semibold text-slate-500" title={a.row.dept}>
                            {a.row.dept}
                          </div>
                        )}
                        <div className="mt-1 rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-900">
                          {a.tier.gift}
                        </div>
                        <div className="mt-0.5 text-[10px] font-semibold text-slate-500">
                          Hạng {a.overall}
                          {a.row.time != null && ` · ${a.row.time.toFixed(2)}s`}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
            {winners.length < rec.count && <div className="rounded-xl bg-red-500 px-3 py-1 font-bold">Hết người dự phòng cho giải này.</div>}
            <div className="flex flex-wrap justify-center gap-3 text-[#1b1340]">
              <button className="btn btn-red" onClick={undo}>↩ Hoàn tác lượt này</button>
              <button className="btn" onClick={() => setOverlay(false)}>👀 Xem đường đua</button>
              <button className="btn" onClick={() => onExit('history')}>📜 Xem lịch sử</button>
              <button className="btn" onClick={() => onExit('setup')}>⚙️ Setup</button>
              <button className="btn btn-primary !px-6 !py-2 text-lg" onClick={next}>
                ▶ Đua lượt tiếp theo (Space)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
