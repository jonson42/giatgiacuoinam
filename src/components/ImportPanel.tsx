import { useRef } from 'react';
import { SAMPLE_TEXT } from '../lib/constants';
import type { ParseResult } from '../lib/parse';

interface Props {
  raw: string;
  setRaw: (v: string) => void;
  parsed: ParseResult;
  remaining: number;
}

export default function ImportPanel({ raw, setRaw, parsed, remaining }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    setRaw(raw.trim() ? raw.replace(/\s+$/, '') + '\n' + text : text);
    e.target.value = '';
  };

  const clear = () => {
    if (!raw.trim() || confirm('Xóa toàn bộ danh sách tay đua?')) setRaw('');
  };

  return (
    <section className="card flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="card-title !mb-0">👥 Danh sách tay đua</h2>
        <span className="rounded-full border-2 border-[#1b1340] bg-[#fde047] px-2.5 py-0.5 text-xs font-bold">
          {parsed.entries.length} hợp lệ
        </span>
      </div>

      <textarea
        className="input h-52 resize-y font-mono text-sm leading-relaxed"
        placeholder={'Dán mã NV (xuống dòng, , ; hoặc tab)\nNV001\nNV002 - Nguyễn Văn B - IT\nNV003, NV004; NV005'}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" className="hidden" onChange={onFile} />
        <button className="btn btn-yellow" onClick={() => fileRef.current?.click()}>
          📁 Tải CSV/TXT
        </button>
        <button className="btn btn-green" onClick={() => setRaw(SAMPLE_TEXT)}>
          ✨ Nạp mẫu (20)
        </button>
        <button className="btn btn-red" onClick={clear}>
          🗑️ Xóa tất cả
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border-[3px] border-dashed border-[#1b1340] bg-[#f0fdf4] px-3.5 py-2.5">
        <div>
          <div className="font-display text-xl">
            🏁 {remaining} <span className="font-body text-sm font-semibold">người sẵn sàng đua</span>
          </div>
          <div className="text-xs font-medium text-slate-600">
            Tổng {parsed.entries.length} hợp lệ · đã lọc <b>{parsed.duplicates}</b> mã trùng
            {parsed.skipped > 0 && (
              <>
                {' '}· bỏ <b>{parsed.skipped}</b> tiêu đề/rác
              </>
            )}
          </div>
        </div>
      </div>

      {parsed.entries.length > 0 && (
        <div className="scroll-thin mt-3 flex max-h-32 flex-wrap gap-1.5 overflow-auto pb-1 pr-1">
          {parsed.entries.slice(0, 120).map((e) => (
            <span key={e.code} className="chip" title={[e.name, e.dept].filter(Boolean).join(' · ')}>
              {e.code}
            </span>
          ))}
          {parsed.entries.length > 120 && <span className="chip bg-amber-100">+{parsed.entries.length - 120}…</span>}
        </div>
      )}
    </section>
  );
}
