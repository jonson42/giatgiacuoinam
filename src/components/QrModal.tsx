import type { ConnectionStatus, RoomInfo } from '../lib/room';
import { buildJoinUrl, isLocalhostUrl } from '../lib/room';
import type { JoinedLog } from './QrJoinPanel';
import QrCanvas from './QrCanvas';

interface Props {
  room: RoomInfo;
  baseUrl: string;
  status: ConnectionStatus;
  recent: JoinedLog[];
  poolSize: number;
  totalEntries: number;
  onClose: () => void;
  onStart: () => void;
}

export default function QrModal({
  room,
  baseUrl,
  status,
  recent,
  poolSize,
  totalEntries,
  onClose,
  onStart,
}: Props) {
  const joinUrl = buildJoinUrl(baseUrl || window.location.origin, room);
  const isLocal = isLocalhostUrl(joinUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="card relative grid w-full max-w-4xl gap-6 !rounded-3xl !bg-gradient-to-br !from-sky-50 !via-white !to-amber-50 !p-6 md:grid-cols-2 md:!p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="btn btn-red absolute right-4 top-4 !px-3 !py-1 text-sm"
          onClick={onClose}
          title="Đóng"
        >
          ✕ Đóng
        </button>

        {/* Cột trái: QR siêu lớn */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border-2 border-[#1b1340] bg-white px-3 py-0.5 text-xs font-bold">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status === 'online' ? 'bg-emerald-500' : status === 'connecting' ? 'bg-amber-400 animate-pulse' : 'bg-red-500'
              }`}
            />
            {status === 'online' ? 'Đang nhận người tham gia' : status === 'connecting' ? 'Đang kết nối...' : 'Mất kết nối mạng'}
          </div>
          <h2 className="font-display text-2xl text-[#1b1340] md:text-3xl">📱 QUÉT ĐỂ LÊN THUYỀN!</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600">
            Mở camera điện thoại → quét mã → nhập tên → vào đường đua ngay!
          </p>

          <QrCanvas url={joinUrl} size={280} />

          <div className="mt-3 rounded-full border-[3px] border-[#1b1340] bg-yellow-300 px-5 py-1 font-mono text-lg font-bold shadow-[3px_3px_0_#1b1340]">
            Mã phòng: {room.code}
          </div>
          {isLocal && (
            <p className="mt-2 rounded-xl border-2 border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
              ⚠️ Link đang là <b>localhost</b>. Đổi sang link Vercel hoặc IP LAN trong mục <b>Setup → Tay đua & QR</b> để điện thoại quét được.
            </p>
          )}
        </div>

        {/* Cột phải: Đếm số người & danh sách vừa vào */}
        <div className="flex flex-col justify-between gap-4 pt-2 md:pt-8">
          <div>
            <div className="rounded-2xl border-4 border-[#1b1340] bg-[#3ddc97] p-4 text-center shadow-[4px_4px_0_#1b1340]">
              <div className="font-display text-5xl text-[#1b1340]">{poolSize}</div>
              <div className="text-sm font-bold text-[#1b1340]">
                tay đua sẵn sàng xuất phát {totalEntries !== poolSize ? `(tổng ${totalEntries})` : ''}
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-sm font-bold text-[#1b1340]">⚡ Vừa nhảy lên thuyền:</div>
              {recent.length === 0 ? (
                <div className="rounded-2xl border-[3px] border-dashed border-[#1b1340]/25 bg-white/80 py-10 text-center text-sm text-slate-500">
                  <div className="mb-1 text-3xl animate-floaty">⛵</div>
                  Đang chờ người đầu tiên quét mã...
                </div>
              ) : (
                <ul className="scroll-thin flex max-h-56 flex-col gap-2 overflow-auto pr-1">
                  {recent
                    .filter((r) => r.status === 'added')
                    .map((it) => (
                      <li
                        key={it.id}
                        className="animate-slidein flex items-center justify-between gap-2 rounded-xl border-[3px] border-[#1b1340] bg-white px-3 py-2 text-sm font-bold shadow-[2px_2px_0_#1b1340]"
                      >
                        <span className="truncate">
                          🎉 {it.code}
                          {it.name && it.name !== it.code ? ` – ${it.name}` : ''}
                        </span>
                        {it.dept && <span className="chip shrink-0">{it.dept}</span>}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>

          <button
            className="btn btn-primary !w-full !rounded-2xl !py-3.5 font-display text-xl"
            disabled={poolSize === 0}
            onClick={() => {
              onClose();
              onStart();
            }}
          >
            🚦 ĐỦ RỒI – BẮT ĐẦU ĐUA!
          </button>
        </div>
      </div>
    </div>
  );
}
