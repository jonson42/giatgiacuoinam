import type { RaceRecord } from '../types';
import { awardsOf } from './storage';

const esc = (v: string | number | null | undefined) => {
  const s = v == null ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function buildCsv(history: RaceRecord[]): string {
  const head = ['Chặng', 'Giải thưởng', 'Phần quà', 'Thứ hạng', 'Mã NV', 'Tên', 'Phòng ban', 'Thời gian chạm đỉnh (giây)', 'Thời điểm'];
  const rows: string[] = [head.map(esc).join(',')];
  for (const rec of history) {
    for (const a of awardsOf(rec)) {
      rows.push(
        [
          rec.index,
          a.tier.name,
          a.tier.gift,
          a.overall,
          a.row.code,
          a.row.name,
          a.row.dept,
          a.row.time != null ? a.row.time.toFixed(2) : '',
          new Date(rec.ts).toLocaleString('vi-VN'),
        ]
          .map(esc)
          .join(','),
      );
    }
  }
  return '\uFEFF' + rows.join('\r\n');
}

export function downloadCsv(history: RaceRecord[]) {
  const blob = new Blob([buildCsv(history)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ket-qua-trung-thuong-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
