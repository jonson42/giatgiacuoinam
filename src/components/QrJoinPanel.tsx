import { useState } from 'react';
import QRCode from 'qrcode';
import type { ConnectionStatus, RoomInfo } from '../lib/room';
import { buildJoinUrl, isLocalhostUrl } from '../lib/room';
import QrCanvas from './QrCanvas';

export interface JoinedLog {
  id: number;
  code: string;
  name: string;
  dept?: string;
  status: 'added' | 'dup';
  ts: number;
}

interface Props {
  room: RoomInfo;
  baseUrl: string;
  setBaseUrl: (v: string) => void;
  status: ConnectionStatus;
  recent: JoinedLog[];
  total: number;
  onNewRoom: () => void;
  onOpenModal: () => void;
  onQuickAdd: (code: string, name?: string) => 'added' | 'dup';
}

const STATUS_UI: Record<ConnectionStatus, { dot: string; label: string; cls: string }> = {
  online: { dot: 'bg-emerald-500', label: 'Đang mở phòng', cls: 'bg-emerald-100 text-emerald-800 border-emerald-600' },
  connecting: { dot: 'bg-amber-400 animate-pulse', label: 'Đang kết nối...', cls: 'bg-amber-100 text-amber-800 border-amber-500' },
  offline: { dot: 'bg-red-500', label: 'Mất kết nối', cls: 'bg-red-100 text-red-700 border-red-500' },
};

export default function QrJoinPanel({
  room,
  baseUrl,
  setBaseUrl,
  status,
  recent,
  total,
  onNewRoom,
  onOpenModal,
  onQuickAdd,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState('');
  const joinUrl = buildJoinUrl(baseUrl || window.location.origin, room);
  const isLocal = isLocalhostUrl(joinUrl);
  const st = STATUS_UI[status];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      prompt('Copy link tham gia:', joinUrl);
    }
  };

  const downloadPng = async () => {
    try {
      const dataUrl = await QRCode.toDataURL(joinUrl, {
        width: 800,
        margin: 3,
        errorCorrectionLevel: 'M',
        color: { dark: '#1b1340', light: '#ffffff' },
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `qr-phong-${room.code}.png`;
      a.click();
    } catch {
      /* ignore */
    }
  };

  return (
    <section className="card flex h-full flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="card-title !mb-0">📱 Mã QR mời tham gia</h2>
        <span className={`inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-0.5 text-xs font-bold ${st.cls}`}>
          <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
          {st.label}
        </span>
      </div>

      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        <div className="flex shrink-0 flex-col items-center gap-2">
          <QrCanvas url={joinUrl} size={188} />
          <div className="rounded-full border-2 border-[#1b1340] bg-yellow-200 px-3 py-0.5 font-mono text-sm font-bold">
            Phòng: {room.code}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-sm text-slate-600">
            Mọi người dùng camera điện thoại <b>quét mã QR này</b>, tự đặt tên (và mã NV nếu muốn) rồi bấm tham gia — tên sẽ nhảy thẳng vào đường đua!
          </p>

          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={onOpenModal}>
              📺 Phóng to chiếu TV
            </button>
            <button className="btn btn-yellow" onClick={copyLink}>
              {copied ? '✅ Đã copy!' : '📋 Copy link'}
            </button>
            <button className="btn btn-green" onClick={downloadPng}>
              ⬇️ Tải PNG
            </button>
            <button className="btn" onClick={onNewRoom} title="Đổi mã phòng mới (vô hiệu link cũ)">
              🔄 Đổi mã phòng
            </button>
          </div>

          <a
            href={joinUrl}
            target="_blank"
            rel="noreferrer"
            className="truncate rounded-lg border-2 border-[#1b1340]/20 bg-sky-50 px-2.5 py-1 font-mono text-xs text-sky-800 hover:underline"
            title="Mở thử trang tham gia trên tab mới"
          >
            🔗 {joinUrl}
          </a>
        </div>
      </div>

      {/* Base URL config / localhost warning */}
      <div className="mt-3">
        <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
          <span>Link gốc tạo QR (tự dùng domain Vercel khi deploy)</span>
        </label>
        <input
          className="input !py-1 font-mono text-xs"
          value={baseUrl}
          placeholder="https://ten-app-cua-ban.vercel.app"
          onChange={(e) => setBaseUrl(e.target.value)}
        />
        {isLocal && (
          <p className="mt-1 rounded-lg border-2 border-amber-400 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
            ⚠️ Đang dùng <b>localhost</b> nên điện thoại khác không mở được. Để test bằng điện thoại cùng Wi-Fi, đổi thành địa chỉ <b>Network</b> (VD: <code>http://10.20.32.35:5173</code>) hoặc dán link <b>Vercel</b> sau khi deploy.
          </p>
        )}
      </div>

      {/* Danh sách vừa quét QR vào */}
      <div className="mt-3 flex-1">
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700">
          <span>⚡ Vừa tham gia qua QR</span>
          <span>Tổng pool: {total}</span>
        </div>
        {recent.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-[#1b1340]/25 bg-slate-50 px-3 py-3 text-center text-xs text-slate-500">
            Chưa có ai quét mã QR. Hãy bấm <b>Phóng to chiếu TV</b> hoặc mở thử link ở trên trong tab mới!
          </div>
        ) : (
          <ul className="scroll-thin flex max-h-28 flex-col gap-1 overflow-auto pr-1 text-xs">
            {recent.map((it) => (
              <li
                key={it.id}
                className={`animate-slidein flex items-center justify-between gap-2 rounded-lg border-2 border-[#1b1340] px-2.5 py-1 font-semibold ${
                  it.status === 'added' ? 'bg-green-100' : 'bg-yellow-100'
                }`}
              >
                <span className="truncate">
                  {it.status === 'added' ? '🎉' : '⚠️'} <b>{it.code}</b>
                  {it.name && it.name !== it.code ? ` – ${it.name}` : ''}
                  {it.dept ? ` (${it.dept})` : ''}
                </span>
                <span className="shrink-0 text-[11px] opacity-70">
                  {it.status === 'added' ? 'Đã vào!' : 'Trùng mã'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Nhập nhanh / máy quét USB */}
      <div className="mt-3 border-t-2 border-[#1b1340]/15 pt-2.5">
        <label className="mb-1 block text-xs font-bold text-slate-600">Thêm nhanh 1 người / máy quét USB (Enter)</label>
        <input
          className="input !py-1 text-sm"
          placeholder="Nhập mã NV hoặc tên rồi nhấn Enter..."
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && manual.trim()) {
              e.preventDefault();
              onQuickAdd(manual.trim());
              setManual('');
            }
          }}
        />
      </div>
    </section>
  );
}
