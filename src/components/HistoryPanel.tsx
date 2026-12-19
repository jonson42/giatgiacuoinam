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
      <h2 className="card-title">📜 Lịch sử & kết quả</h2>
      <div className="mb-3 flex flex-wrap gap-2">
        <button className="btn btn-green" disabled={!history.length} onClick={() => downloadCsv(history)}>
          ⬇️ Xuất CSV
        </button>
        <button
          className="btn btn-red"
          disabled={!history.length}
          onClick={() => confirm('Xóa toàn bộ lịch sử trúng giải? Mọi người sẽ trở lại pool.') && onClear()}
        >
          🧹 Xóa lịch sử
        </button>
      </div>
      {!history.length && <p className="text-sm text-slate-500">Chưa có chặng đua nào. Ra khơi thôi! ⛵</p>}
      <div className="scroll-thin flex max-h-[420px] flex-col gap-2 overflow-auto pr-1">
        {[...history].reverse().map((h) => (
          <div key={h.id} className="rounded-xl border-[3px] border-[#1b1340] bg-[#fffbeb] p-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold">Chặng {h.index}</div>
              <button className="text-sm font-bold text-red-500 hover:underline" onClick={() => confirm('Hoàn tác (xóa) chặng này?') && onDelete(h.id)}>
                ↩ Hoàn tác
              </button>
            </div>
            <ul className="mt-1 text-sm">
              {awardsOf(h).map((a) => (
                <li key={a.row.code}>
                  {a.tier.icon} <b>{a.tier.name}</b>
                  {a.tier.count > 1 ? ` #${a.tierRank}` : ''} · {a.row.code}
                  {a.row.name ? ` – ${a.row.name}` : ''}
                  {a.row.dept ? ` (${a.row.dept})` : ''} <i className="text-slate-500">→ {a.tier.gift}</i>
                </li>
              ))}
            </ul>
            {h.absent.length > 0 && <div className="mt-1 text-xs text-slate-500">Vắng mặt: {h.absent.join(', ')}</div>}
            <div className="text-xs text-slate-400">{new Date(h.ts).toLocaleString('vi-VN')}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
