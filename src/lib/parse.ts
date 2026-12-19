import type { Entry } from '../types';

export interface ParseResult {
  entries: Entry[];
  /** Tổng số mã đọc được (trước khi lọc trùng) */
  total: number;
  duplicates: number;
}

const HEADER = /^(m[aã]\s*(nv|nh[aâ]n\s*vi[eê]n)?|code|id|employee\s*id|stt)$/i;
const DASH_SPLIT = /\s[-–—|]\s/;

/**
 * Hỗ trợ:
 *  - Mã phân tách bằng xuống dòng, dấu phẩy, chấm phẩy, tab: `NV001, NV002; NV003`
 *  - `MãNV - Tên - Phòng ban` (dấu gạch có khoảng trắng hai bên)
 *  - Dòng CSV nhiều cột `NV001,Nguyễn Văn A,IT`
 */
export function parseEntries(raw: string): ParseResult {
  const seen = new Set<string>();
  const entries: Entry[] = [];
  let total = 0;
  let duplicates = 0;
  let firstLine = true;

  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/);
  for (const line of lines) {
    const l = line.trim();
    if (!l) continue;

    const items: string[][] = [];
    if (DASH_SPLIT.test(l)) {
      items.push(l.split(DASH_SPLIT).map((s) => s.trim()));
    } else {
      const parts = l.split(/[,;\t]/).map((s) => s.trim()).filter(Boolean);
      if (parts.length > 1 && parts.slice(1).some((p) => /\s/.test(p))) items.push(parts);
      else parts.forEach((p) => items.push([p]));
    }

    for (const it of items) {
      const code = (it[0] ?? '').trim();
      if (!code) continue;
      if (firstLine && HEADER.test(code)) {
        firstLine = false;
        continue;
      }
      firstLine = false;
      total++;
      const key = code.toLowerCase();
      if (seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      entries.push({ code, name: it[1] || undefined, dept: it[2] || undefined });
    }
  }
  return { entries, total, duplicates };
}
