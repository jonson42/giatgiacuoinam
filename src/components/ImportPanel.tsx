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
    <section className="card">
      <h2 className="card-title">👥 Danh sách tay đua</h2>
      <textarea
        className="input h-48 resize-y font-mono text-sm"
        placeholder={'Dán mã NV (xuống dòng, , ; hoặc tab)\nNV001\nNV002 - Nguyễn Văn B - IT\nNV003, NV004; NV005'}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" className="hidden" onChange={onFile} />
        <button className="btn btn-yellow" onClick={() => fileRef.current?.click()}>
          📁 Tải file CSV/TXT
        </button>
        <button className="btn btn-green" onClick={() => setRaw(SAMPLE_TEXT)}>
          ✨ Nạp dữ liệu mẫu
        </button>
        <button className="btn btn-red" onClick={clear}>
          🗑️ Xóa tất cả
        </button>
      </div>

      <div className="mt-3 rounded-xl border-[3px] border-dashed border-[#1b1340] bg-[#f0fdf4] p-3">
        <div className="font-display text-2xl">
          🏁 {parsed.entries.length} <span className="font-body text-base font-semibold">tay đua hợp lệ</span>
        </div>
        <div className="text-sm font-medium text-slate-600">
          Còn <b>{remaining}</b> người trong lượt bốc tiếp theo · đã lọc <b>{parsed.duplicates}</b> mã trùng
        </div>
      </div>

      {parsed.entries.length > 0 && (
        <div className="scroll-thin mt-3 flex max-h-28 flex-wrap gap-1 overflow-auto">
          {parsed.entries.slice(0, 120).map((e) => (
            <span key={e.code} className="chip" title={[e.name, e.dept].filter(Boolean).join(' · ')}>
              {e.code}
            </span>
          ))}
          {parsed.entries.length > 120 && <span className="chip">+{parsed.entries.length - 120}…</span>}
        </div>
      )}
    </section>
  );
}
