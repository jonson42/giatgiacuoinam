import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Config, Entry, Prize, RaceRecord } from '../types';
import type { WinnerSummary } from '../lib/room';
import { RaceEngine, shuffle } from '../lib/engine';
import { RaceRenderer } from '../lib/renderer';
import { DURATIONS } from '../lib/constants';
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
  onAbsent: (id: string, code: string) => void;
  onExit: (tab?: 'lobby' | 'setup' | 'history') => void;
  onBroadcast?: (phase: 'lobby' | 'countdown' | 'racing' | 'finished', winners?: WinnerSummary[]) => void;
}

export default function RaceScreen(props: Props) {
  const { pool, prizes, config, setConfig, history, muted, setMuted, onDelete, onAbsent, onExit } = props;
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
        rendererRef.current.draw(ctx, w, h, eng, dt, ph === 'racing' || ph === 'finished');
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

  return (
    <div className="flex h-screen flex-col bg-[#1b1340] text-white">
      {/* Thanh trên */}
      <div className="flex flex-wrap items-center gap-3 border-b-4 border-black bg-[#2d1b69] px-4 py-2">
        <div className="font-display text-xl">⛵ VƯỢT BIỂN LEO HẢI ĐĂNG 🗼</div>
        {phase === 'idle' && config.raceMode === 'perPrize' ? (
          <select
            className="rounded-lg border-2 border-black bg-yellow-300 px-2 py-1 font-semibold text-black"
            value={prize?.id ?? ''}
            onChange={(e) => setConfig({ ...config, currentPrizeId: e.target.value })}
          >
            {prizes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} – Top {p.count}
              </option>
            ))}
          </select>
        ) : (
          <div className="rounded-lg border-2 border-black bg-yellow-300 px-3 py-1 font-bold text-black">
            🏆 {tiers.length > 1 ? `${tiers.length} giải` : tiers[0]?.name} – Top {need}
          </div>
        )}
        <div className="text-sm font-semibold text-sky-200">
          {engineRef.current?.racers.length ?? n} tay đua · ⏱ {hud.time.toFixed(1)}s
        </div>
        <div className="ml-auto flex gap-2 text-[#1b1340]">
          <ToolbarButtons muted={muted} setMuted={setMuted} />
          <button className="btn" onClick={() => onExit('setup')} disabled={phase === 'countdown' || phase === 'racing'}>
            ⚙️ Setup
          </button>
        </div>
      </div>

      {/* Đường đua */}
      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* Live leaderboard */}
        {(phase === 'racing' || phase === 'finished') && (
          <div className="absolute right-3 top-[84px] w-64 rounded-2xl border-4 border-black bg-black/70 p-2 text-white shadow-xl backdrop-blur">
            <div className="mb-1 text-center font-display text-sm text-yellow-300">🏅 TOP 5 TRỰC TIẾP</div>
            <div className="relative" style={{ height: 5 * 40 }}>
              {hud.top.map((r, i) => (
                <div
                  key={r.code}
                  className="absolute left-0 right-0 flex h-9 items-center gap-2 rounded-lg px-2 transition-transform duration-300"
                  style={{ transform: `translateY(${i * 40}px)`, background: i === 0 ? '#facc15' : 'rgba(255,255,255,.12)', color: i === 0 ? '#111' : '#fff' }}
                >
                  <span className="w-5 text-center font-display">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">
                    {r.code}
                    {r.name && <span className="ml-1 text-xs font-medium opacity-70">{r.name}</span>}
                  </span>
                  <span className="text-xs font-bold">{r.finished ? '🏁' : `${Math.round(r.p * 100)}%`}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ticker bình luận */}
        {phase === 'racing' && ticker.length > 0 && (
          <div className="absolute inset-x-3 bottom-12 flex items-center gap-3 overflow-hidden rounded-full border-4 border-black bg-white/90 px-4 py-1.5 text-[#1b1340] shadow-lg">
            <span className="shrink-0 font-display text-sm text-pink-500">📢 TRỰC TIẾP</span>
            <div className="flex min-w-0 flex-1 justify-end gap-6 overflow-hidden whitespace-nowrap">
              {ticker.map((m, i) => (
                <span key={m.id} className={`animate-slidein ${i === ticker.length - 1 ? 'text-lg font-bold' : 'text-sm opacity-50'}`}>
                  {m.text}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Chờ xuất phát */}
        {phase === 'idle' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
            {canStart ? (
              <button className="btn btn-primary animate-floaty !rounded-3xl !px-10 !py-5 font-display text-3xl" onClick={start}>
                🚦 XUẤT PHÁT <span className="ml-2 text-sm font-body opacity-80">(Space)</span>
              </button>
            ) : (
              <div className="card max-w-md text-center text-[#1b1340]">
                <div className="mb-1 text-4xl">😅</div>
                <b>Không đủ tay đua!</b>
                <p className="text-sm">
                  Cần ít nhất {need} người, hiện chỉ có {n}. Hãy nhập thêm danh sách (hoặc quét barcode), giảm số người nhận giải, hoặc bỏ chọn “loại người đã trúng”.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Đếm ngược */}
        {count && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div key={count} className="animate-pop font-display text-[18vw] leading-none text-yellow-300 drop-shadow-[8px_8px_0_#000] [-webkit-text-stroke:6px_#000] [paint-order:stroke_fill]">
              {count}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-black/75 p-4">
          <div className="relative z-[70] flex max-h-full w-full max-w-6xl flex-col items-center gap-4 text-center">
            <div className="animate-pop font-display text-3xl text-yellow-300 drop-shadow-[4px_4px_0_#000] md:text-5xl">
              🗼 VINH DANH ĐỈNH HẢI ĐĂNG 🎉
            </div>
            <div className="scroll-thin flex w-full flex-col items-center gap-4 overflow-auto p-1">
              {/* Bục Top 3 (hiển thị nổi bật: #2 - #1 - #3) */}
              {rec.tiers.length > 1 && awards.length > 0 && (() => {
                const top3 = awards.slice(0, 3);
                const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
                const colors = ['#ff5d8f', '#16a34a', '#f97316'];
                return (
                  <div className="flex flex-wrap items-end justify-center gap-4 pt-2">
                    {podiumOrder.map((a) => {
                      const isFirst = a.overall === 1;
                      const isSecond = a.overall === 2;
                      const medal = a.overall === 1 ? '🥇' : a.overall === 2 ? '🥈' : '🥉';
                      const cardCls = isFirst ? 'prize-card-gold' : isSecond ? 'prize-card-teal' : 'prize-card-coral';
                      return (
                        <div
                          key={a.row.code}
                          className={`animate-pop relative flex flex-col items-center rounded-[28px] p-3 text-[#122048] ${cardCls}`}
                          style={{
                            animationDelay: `${(a.overall - 1) * 0.2}s`,
                            width: isFirst ? 280 : 240,
                            transform: isFirst ? 'translateY(-10px)' : undefined,
                          }}
                        >
                          {isFirst && (
                            <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 text-5xl drop-shadow-[0_4px_8px_rgba(180,83,9,0.55)]">
                              👑
                            </div>
                          )}
                          <div className="mb-2 flex items-center gap-1 rounded-full border-2 border-white bg-white/95 px-3 py-0.5 text-sm font-bold shadow">
                            <span>{medal}</span>
                            <span>{a.tier.name}</span>
                          </div>
                          <div className={`w-full overflow-hidden rounded-[20px] border-2 border-white bg-white shadow-inner ${isFirst ? 'h-[210px]' : 'h-[175px]'}`}>
                            <PrizeArt
                              gift={a.tier.gift}
                              overall={a.overall}
                              color={colors[a.overall - 1] ?? '#3b82f6'}
                              size={isFirst ? 210 : 175}
                              className="h-full w-full"
                            />
                          </div>
                          <div className={`mt-2 font-display leading-tight text-pink-600 ${isFirst ? 'text-4xl' : 'text-3xl'}`}>
                            {a.row.code}
                          </div>
                          {a.row.name && <div className={`font-bold ${isFirst ? 'text-xl' : 'text-lg'}`}>{a.row.name}</div>}
                          {a.row.dept && <div className="text-xs font-semibold text-slate-600">{a.row.dept}</div>}
                          <div className="mt-1.5 rounded-full border-2 border-white bg-white/95 px-3 py-0.5 text-sm font-bold shadow">
                            {a.tier.icon} {a.tier.gift}
                          </div>
                          <div className="mt-1 text-xs font-semibold text-[#122048]/70">
                            Hạng {a.overall}
                            {a.row.time != null && ` · ${a.row.time.toFixed(2)}s`}
                          </div>
                          <button className="btn btn-red mt-2 !py-0.5 text-xs" onClick={() => onAbsent(rec.id, a.row.code)}>
                            🚫 Vắng mặt – bốc người kế
                          </button>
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
                  <div className="flex w-full flex-wrap items-stretch justify-center gap-3">
                    {rest.map((a, idx) => (
                      <div
                        key={a.row.code}
                        className="animate-pop flex flex-col items-center rounded-3xl border-4 border-black bg-white p-3 text-[#1b1340] shadow-[6px_6px_0_#000]"
                        style={{ animationDelay: `${(rec.tiers.length > 1 ? 0.6 : 0) + idx * 0.08}s`, minWidth: single ? 360 : 190 }}
                      >
                        <div className="text-xs font-bold uppercase text-purple-700">
                          {a.tier.icon} {a.tier.name}
                          {a.tier.count > 1 ? ` #${a.tierRank}` : ''}
                        </div>
                        <PrizeArt
                          gift={a.tier.gift}
                          overall={a.overall}
                          color={`hsl(${(idx * 57 + 200) % 360}, 75%, 56%)`}
                          size={single ? 150 : 88}
                          className="rounded-2xl"
                        />
                        <div className={`font-display text-pink-500 ${single ? 'text-5xl' : 'text-2xl'}`}>{a.row.code}</div>
                        {a.row.name && <div className={`font-bold ${single ? 'text-2xl' : 'text-sm'}`}>{a.row.name}</div>}
                        {a.row.dept && <div className="text-xs font-semibold text-slate-500">{a.row.dept}</div>}
                        <div className="mt-1 rounded-lg bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-900">
                          {a.tier.gift}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Hạng {a.overall}
                          {a.row.time != null && ` · ${a.row.time.toFixed(2)}s`}
                        </div>
                        <button className="btn btn-red mt-2 !py-0.5 text-xs" onClick={() => onAbsent(rec.id, a.row.code)}>
                          🚫 Vắng mặt – bốc người kế
                        </button>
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
