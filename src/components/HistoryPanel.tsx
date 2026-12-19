import type { RaceRecord } from '../types';
import { awardsOf } from '../lib/storage';
import { downloadCsv } from '../lib/export';

interface Props {
  history: RaceRecord[];
  onDelete: (id: string) => void;
  onClear: () => void;
}

export default function HistoryPanel({ history, onDelete, onClear }: Props) {
  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="card-title !mb-0">📜 Lịch sử & kết quả trúng thưởng</h2>
          <p className="text-sm text-slate-600">
            Đã lưu tự động <b>{history.length}</b> chặng đua trên trình duyệt (F5 không mất dữ liệu).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-green" disabled={!history.length} onClick={() => downloadCsv(history)}>
            ⬇️ Xuất file CSV
          </button>
          <button
            className="btn btn-red"
            disabled={!history.length}
            onClick={() => confirm('Xóa toàn bộ lịch sử trúng giải? Mọi người sẽ trở lại pool.') && onClear()}
          >
            🧹 Xóa lịch sử
          </button>
        </div>
      </div>

      {!history.length ? (
        <div className="rounded-2xl border-[3px] border-dashed border-[#1b1340]/30 bg-slate-50 py-14 text-center">
          <div className="mb-2 text-5xl">⛵</div>
          <p className="font-bold text-slate-700">Chưa có chặng đua nào</p>
          <p className="text-sm text-slate-500">Vào Sảnh chờ và bấm “Bắt đầu vượt biển” để tìm chủ nhân của các phần quà nhé!</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {[...history].reverse().map((h) => (
            <div key={h.id} className="rounded-2xl border-[3px] border-[#1b1340] bg-[#fffbeb] p-4 shadow-[4px_4px_0_#1b1340]">
              <div className="mb-2 flex items-center justify-between gap-2 border-b-2 border-[#1b1340]/15 pb-2">
                <div>
                  <span className="font-display text-lg">Chặng {h.index}</span>
                  <span className="ml-2 text-xs font-medium text-slate-500">{new Date(h.ts).toLocaleString('vi-VN')}</span>
                </div>
                <button
                  className="rounded-lg px-2 py-0.5 text-sm font-bold text-red-600 hover:bg-red-100"
                  onClick={() => confirm('Hoàn tác (xóa) chặng này?') && onDelete(h.id)}
                >
                  ↩ Hoàn tác
                </button>
              </div>
              <ul className="space-y-1.5 text-sm">
                {awardsOf(h).map((a) => (
                  <li key={a.row.code} className="flex flex-wrap items-baseline gap-1.5 rounded-lg bg-white/80 px-2.5 py-1 border border-[#1b1340]/15">
                    <span>{a.tier.icon}</span>
                    <b>{a.tier.name}{a.tier.count > 1 ? ` #${a.tierRank}` : ''}</b>
                    <span className="font-mono font-bold text-pink-600">{a.row.code}</span>
                    <span>
                      {a.row.name ?? ''}
                      {a.row.dept ? ` (${a.row.dept})` : ''}
                    </span>
                    <span className="ml-auto text-xs font-semibold text-emerald-700">→ {a.tier.gift}</span>
                  </li>
                ))}
              </ul>
              {h.absent.length > 0 && (
                <div className="mt-2 text-xs font-semibold text-amber-800">
                  Vắng mặt: {h.absent.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
