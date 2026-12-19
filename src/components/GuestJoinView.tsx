import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createClientId,
  openRoomChannel,
  sanitizeField,
  type ConnectionStatus,
  type RoomChannel,
  type RoomInfo,
  type RoomStateMsg,
  type WinnerSummary,
} from '../lib/room';
import PrizeArt from './PrizeArt';

interface Ticket {
  clientId: string;
  assignedCode: string;
  name: string;
  dept?: string;
  status: 'pending' | 'added' | 'dup';
}

export default function GuestJoinView({ room }: { room: RoomInfo }) {
  const storageKey = `fepv.guest.${room.code}.${room.token}`;
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [dept, setDept] = useState('');
  const [conn, setConn] = useState<ConnectionStatus>('connecting');
  const [ticket, setTicket] = useState<Ticket | null>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Ticket) : null;
    } catch {
      return null;
    }
  });
  const [raceState, setRaceState] = useState<RoomStateMsg | null>(null);
  const [error, setError] = useState('');

  const chRef = useRef<RoomChannel | null>(null);
  const ticketRef = useRef<Ticket | null>(ticket);
  ticketRef.current = ticket;

  const saveTicket = (t: Ticket | null) => {
    setTicket(t);
    try {
      if (t) localStorage.setItem(storageKey, JSON.stringify(t));
      else localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const ch = openRoomChannel(room, 'guest', {
      onStatus: setConn,
      onMessage: (msg) => {
        if (msg.type === 'ack') {
          const cur = ticketRef.current;
          if (cur && msg.clientId === cur.clientId) {
            saveTicket({
              clientId: cur.clientId,
              assignedCode: msg.assignedCode,
              name: msg.name || cur.name,
              dept: msg.dept ?? cur.dept,
              status: msg.status,
            });
          }
        } else if (msg.type === 'state') {
          setRaceState(msg);
        }
      },
    });
    chRef.current = ch;
    return () => {
      ch.close();
      chRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.code, room.token]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeField(name, 30);
    const cleanCode = sanitizeField(code, 20);
    const cleanDept = sanitizeField(dept, 24);
    if (!cleanName) {
      setError('Vui lòng nhập tên hiển thị của bạn!');
      return;
    }
    setError('');
    const clientId = createClientId();
    const nextTicket: Ticket = {
      clientId,
      assignedCode: cleanCode || cleanName,
      name: cleanName,
      dept: cleanDept || undefined,
      status: 'pending',
    };
    saveTicket(nextTicket);
    chRef.current?.sendJoin({
      type: 'join',
      clientId,
      code: cleanCode || undefined,
      name: cleanName,
      dept: cleanDept || undefined,
      ts: Date.now(),
    });
  };

  const myWin = useMemo<WinnerSummary | null>(() => {
    if (!ticket || !raceState || raceState.phase !== 'finished' || !raceState.winners) return null;
    const key = ticket.assignedCode.toLowerCase();
    return raceState.winners.find((w) => w.code.toLowerCase() === key) ?? null;
  }, [ticket, raceState]);

  const resend = () => {
    if (!ticket) return;
    chRef.current?.sendJoin({
      type: 'join',
      clientId: ticket.clientId,
      code: ticket.assignedCode !== ticket.name ? ticket.assignedCode : undefined,
      name: ticket.name,
      dept: ticket.dept,
      ts: Date.now(),
    });
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
      <div className="card !rounded-3xl !bg-white/95 !p-6 shadow-[8px_8px_0_#1b1340]">
        <div className="mb-4 text-center">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border-2 border-[#1b1340] bg-sky-50 px-3 py-0.5 text-xs font-bold">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                conn === 'online' ? 'bg-emerald-500' : conn === 'connecting' ? 'bg-amber-400 animate-pulse' : 'bg-red-500'
              }`}
            />
            Phòng {room.code} · {conn === 'online' ? 'Đã kết nối' : conn === 'connecting' ? 'Đang kết nối...' : 'Mất kết nối'}
          </div>
          <h1 className="font-display text-2xl text-[#1b1340]">⛵ VƯỢT BIỂN LEO HẢI ĐĂNG 🗼</h1>
        </div>

        {!ticket ? (
          <form onSubmit={submit} className="flex flex-col gap-3">
            <p className="text-center text-sm font-medium text-slate-600">
              Đặt tên nhân vật của bạn để tham gia đường đua chung trên màn hình lớn!
            </p>

            <div>
              <label className="mb-1 block text-sm font-bold">
                Tên hiển thị trên đường đua <span className="text-red-500">*</span>
              </label>
              <input
                className="input !py-2.5 text-base"
                placeholder="VD: Minh Anh, Tuấn IT, Bé Na..."
                value={name}
                maxLength={30}
                autoFocus
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold">Mã nhân viên (tùy chọn)</label>
              <input
                className="input !py-2 text-sm"
                placeholder="VD: NV025 (bỏ trống sẽ dùng tên)"
                value={code}
                maxLength={20}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold">Phòng ban (tùy chọn)</label>
              <input
                className="input !py-2 text-sm"
                placeholder="VD: IT, Kinh doanh, Kế toán..."
                value={dept}
                maxLength={24}
                onChange={(e) => setDept(e.target.value)}
              />
            </div>

            {error && <p className="rounded-lg bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600">{error}</p>}

            <button className="btn btn-primary mt-2 !w-full !rounded-2xl !py-3.5 font-display text-lg" type="submit">
              🚀 THAM GIA ĐƯỜNG ĐUA
            </button>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            {raceState?.phase === 'finished' && myWin ? (
              <>
                <div className="animate-pop font-display text-2xl text-pink-600">🎉 BẠN ĐÃ TRÚNG GIẢI! 🎉</div>
                <div className="h-40 w-40 overflow-hidden rounded-3xl border-4 border-white shadow-lg">
                  <PrizeArt gift={myWin.gift} overall={myWin.overall} color="#ff5d8f" size={160} className="h-full w-full" />
                </div>
                <div className="rounded-2xl border-[3px] border-[#1b1340] bg-yellow-100 px-4 py-2">
                  <div className="font-display text-lg text-[#1b1340]">
                    {myWin.icon} {myWin.prizeName}
                  </div>
                  <div className="text-sm font-bold text-emerald-700">{myWin.gift}</div>
                  <div className="text-xs text-slate-600">Hạng #{myWin.overall} chạm đỉnh hải đăng</div>
                </div>
              </>
            ) : raceState?.phase === 'finished' ? (
              <>
                <div className="text-5xl">👏</div>
                <div className="font-display text-xl">CHẶNG ĐUA ĐÃ KẾT THÚC!</div>
                <p className="text-sm text-slate-600">
                  Cảm ơn <b>{ticket.name}</b> đã tham gia. Chúc bạn may mắn ở chặng sau nhé!
                </p>
              </>
            ) : raceState?.phase === 'racing' || raceState?.phase === 'countdown' ? (
              <>
                <div className="text-6xl animate-wiggle">⛵</div>
                <div className="font-display text-xl text-sky-700">ĐANG VƯỢT BIỂN!</div>
                <p className="text-sm font-semibold text-slate-600">
                  Nhìn lên màn hình lớn cổ vũ cho <b>{ticket.assignedCode}</b> nhé! 🗼
                </p>
              </>
            ) : (
              <>
                <div className="text-6xl animate-floaty">
                  {ticket.status === 'pending' ? '📨' : ticket.status === 'added' ? '✅' : '⚠️'}
                </div>
                <div className="font-display text-xl text-[#1b1340]">
                  {ticket.status === 'pending'
                    ? 'ĐANG GỬI LÊN MÀN HÌNH...'
                    : ticket.status === 'added'
                    ? 'BẠN ĐÃ LÊN THUYỀN!'
                    : 'MÃ NÀY ĐÃ CÓ RỒI'}
                </div>
                <div className="w-full rounded-2xl border-[3px] border-[#1b1340] bg-emerald-50 p-3">
                  <div className="font-display text-2xl text-pink-600">{ticket.assignedCode}</div>
                  {ticket.name !== ticket.assignedCode && <div className="font-bold">{ticket.name}</div>}
                  {ticket.dept && <div className="text-xs font-semibold text-slate-500">{ticket.dept}</div>}
                </div>
                <p className="text-sm text-slate-600">
                  {ticket.status === 'pending'
                    ? 'Chờ màn hình chính xác nhận trong giây lát...'
                    : 'Hãy nhìn lên màn hình lớn và chờ MC bấm xuất phát!'}
                </p>
                {ticket.status === 'pending' && (
                  <button className="btn btn-yellow text-sm" onClick={resend}>
                    🔄 Gửi lại yêu cầu
                  </button>
                )}
              </>
            )}

            <button
              className="btn mt-2 text-xs"
              onClick={() => {
                setName('');
                setCode('');
                saveTicket(null);
              }}
            >
              ✏️ Đổi tên / Đăng ký người khác
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
