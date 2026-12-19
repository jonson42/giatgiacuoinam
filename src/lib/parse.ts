import type { Entry } from '../types';

export interface ParseResult {
  entries: Entry[];
  /** Tổng số mã đọc được (trước khi lọc trùng) */
  total: number;
  duplicates: number;
  /** Số dòng tiêu đề / rác đã tự động bỏ qua */
  skipped: number;
}

const HEADER = /^(m[aã]\s*(nv|nh[aâ]n\s*vi[eê]n)?|code|id|employee\s*id|stt|no\.?|h[oọ]\s*t[eê]n|full\s*name|name|t[eê]n|ph[oò]ng\s*ban|dept|department|b[oộ]\s*ph[aậ]n|ch[uứ]c\s*v[uụ])$/i;
const TITLE_BANNER = /^(danh\s*s[aá\?]ch|b[aả\?]ng\s*(t[oổ\?]ng|k[eế\?]|danh)|t[oổ\?]ng\s*h[oợ\?]p|list\s+of|report|c[aậ\?]p\s*nh[aậ\?]t)/i;
const TITLE_KEYWORDS = /(c[aậ\?]p\s*nh[aậ\?]t\s*ng[aà\?]y|ph[oò\?]ng\s*tr[oở\?]\s*l[eê\?]n|qu[aả\?]n\s*l[yý\?]\s*t[uừ\?])/i;
const GARBAGE_ONLY = /^[\s?\-_.*#/,;:|()"']+$/;
const DASH_SPLIT = /\s[-–—|]\s/;

const stripQuotes = (s: string) => s.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"').trim();

function isTitleOrGarbage(val: string): boolean {
  const s = stripQuotes(val);
  if (!s) return true;
  if (GARBAGE_ONLY.test(s)) return true;
  if (HEADER.test(s)) return true;
  if (TITLE_BANNER.test(s)) return true;
  if (TITLE_KEYWORDS.test(s)) return true;
  // Tiêu đề dài chứa ký tự lỗi encoding (`??` hoặc `\uFFFD`) kèm nhiều khoảng trắng
  if (s.length > 28 && /\s/.test(s) && /(\?{2}|\uFFFD)/.test(s)) return true;
  // Mã cột phụ bị lỗi encoding kiểu `??SSP?`, `??CP?` (không phải email, không có khoảng trắng)
  if (!s.includes('@') && /(\?{2,}|\uFFFD{2,})/.test(s)) return true;
  return false;
}

/**
 * Hỗ trợ:
 *  - Mã phân tách bằng xuống dòng, dấu phẩy, chấm phẩy, tab: `NV001, NV002; NV003`
 *  - `MãNV - Tên - Phòng ban` (dấu gạch có khoảng trắng hai bên)
 *  - Dòng CSV/Excel nhiều cột (tự bỏ dòng tiêu đề file, tiêu đề cột, ô `??`, và cột STT nếu có)
 */
export function parseEntries(raw: string): ParseResult {
  const seen = new Set<string>();
  const entries: Entry[] = [];
  let total = 0;
  let duplicates = 0;
  let skipped = 0;

  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Nhận diện xem văn bản có phải bảng Excel/CSV có cột STT ở đầu (cột 0 toàn số thứ tự tăng dần) không
  const tabCount = lines.filter((l) => l.includes('\t')).length;
  const isTabTable = tabCount >= Math.max(2, Math.floor(lines.length * 0.4));
  let sttRows = 0;
  let sampleRows = 0;
  for (const l of lines.slice(0, 20)) {
    if (DASH_SPLIT.test(l)) continue;
    const cols = (isTabTable ? l.split('\t') : l.split(/[,;]/)).map(stripQuotes);
    if (cols.length >= 3) {
      sampleRows++;
      if (/^\d{1,4}$/.test(cols[0]) && cols[1] && !GARBAGE_ONLY.test(cols[1])) sttRows++;
    }
  }
  const hasSttColumn = sampleRows >= 3 && sttRows >= Math.floor(sampleRows * 0.7);

  for (let li = 0; li < lines.length; li++) {
    const l = lines[li];
    const unquoted = stripQuotes(l);

    // Tự bỏ dòng tiêu đề báo cáo / dòng toàn dấu `?` (KHÔNG bỏ dòng nhân viên thật có `???` ở cột phòng ban)
    if (
      GARBAGE_ONLY.test(unquoted) ||
      TITLE_BANNER.test(unquoted) ||
      TITLE_KEYWORDS.test(unquoted) ||
      (unquoted.length > 28 && !/[,;\t]/.test(unquoted) && /(\?{2}|\uFFFD)/.test(unquoted))
    ) {
      skipped++;
      continue;
    }

    const items: string[][] = [];
    if (DASH_SPLIT.test(l)) {
      items.push(l.split(DASH_SPLIT).map(stripQuotes));
    } else if (isTabTable || (hasSttColumn && (l.includes('\t') || l.includes(',') || l.includes(';')))) {
      const cols = (isTabTable ? l.split('\t') : l.split(/[,;]/)).map(stripQuotes);
      // Bỏ dòng tiêu đề nếu cột đầu là STT / header hoặc toàn dấu ?
      const nonEmpty = cols.filter((c) => c && !GARBAGE_ONLY.test(c));
      if (!nonEmpty.length || (li < 3 && cols.some((c) => HEADER.test(c) || TITLE_BANNER.test(c)))) {
        skipped++;
        continue;
      }
      if (hasSttColumn && /^\d{1,4}$/.test(cols[0]) && cols[1]) {
        const code = cols[1];
        const name = cols[2] && !GARBAGE_ONLY.test(cols[2]) ? cols[2] : undefined;
        const dept = cols[3] && !GARBAGE_ONLY.test(cols[3]) ? cols[3] : undefined;
        items.push([code, name ?? '', dept ?? '']);
      } else {
        items.push(cols);
      }
    } else {
      const parts = l.split(/[,;\t]/).map(stripQuotes).filter(Boolean);
      if (parts.length > 1 && parts.slice(1).some((p) => /\s/.test(p))) {
        items.push(parts);
      } else {
        parts.forEach((p) => items.push([p]));
      }
    }

    for (const it of items) {
      const code = stripQuotes(it[0] ?? '');
      if (isTitleOrGarbage(code)) {
        if (code) skipped++;
        continue;
      }
      const name = it[1] && !GARBAGE_ONLY.test(stripQuotes(it[1])) ? stripQuotes(it[1]) : undefined;
      const dept = it[2] && !GARBAGE_ONLY.test(stripQuotes(it[2])) ? stripQuotes(it[2]) : undefined;

      total++;
      const key = code.toLowerCase();
      if (seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      entries.push({ code, name, dept });
    }
  }
  return { entries, total, duplicates, skipped };
}
