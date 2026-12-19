import { useEffect, useRef, useState } from 'react';
import { sfx } from '../lib/audio';

interface Props {
  /** Trả về 'added' nếu là mã mới, 'dup' nếu đã tham gia rồi */
  onScan: (code: string) => 'added' | 'dup';
  total: number;
}

interface ScanItem {
  id: number;
  code: string;
  status: 'added' | 'dup';
}

type BarcodeDetectorLike = new () => { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> };

/** Quét barcode/QR để tham gia: bằng camera (BarcodeDetector hoặc ZXing) hoặc máy quét USB (gõ phím + Enter). */
export default function ScanPanel({ onScan, total }: Props) {
  const [camOn, setCamOn] = useState(false);
  const [error, setError] = useState('');
  const [manual, setManual] = useState('');
  const [items, setItems] = useState<ScanItem[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const last = useRef({ text: '', t: 0 });
  const idc = useRef(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const submit = (raw: string) => {
    const code = raw.trim();
    if (!code) return;
    const status = onScanRef.current(code);
    if (status === 'added') sfx.beep();
    else sfx.overtake();
    setItems((it) => [{ id: ++idc.current, code, status }, ...it].slice(0, 6));
  };

  useEffect(() => {
    if (!camOn) return;
    let stop = false;
    let stream: MediaStream | null = null;
    let timer = 0;
    let controls: { stop(): void } | null = null;

    const handle = (text: string) => {
      const now = Date.now();
      if (text === last.current.text && now - last.current.t < 2500) return;
      last.current = { text, t: now };
      submit(text);
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Trình duyệt không hỗ trợ camera (cần HTTPS hoặc localhost).');
        const BD = (window as unknown as { BarcodeDetector?: BarcodeDetectorLike }).BarcodeDetector;
        const video = videoRef.current!;
        if (BD) {
          const det = new BD();
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
          if (stop) return stream.getTracks().forEach((t) => t.stop());
          video.srcObject = stream;
          await video.play();
          const tick = async () => {
            if (stop) return;
            try {
              const found = await det.detect(video);
              if (found[0]) handle(found[0].rawValue);
            } catch {
              /* khung hình chưa sẵn sàng */
            }
            timer = window.setTimeout(tick, 150);
          };
          void tick();
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          const reader = new BrowserMultiFormatReader();
          const c = await reader.decodeFromConstraints({ video: { facingMode: 'environment' }, audio: false }, video, (res) => {
            if (res) handle(res.getText());
          });
          if (stop) c.stop();
          else controls = c;
        }
      } catch (e) {
        setError('Không mở được camera: ' + (e instanceof Error ? e.message : String(e)));
        setCamOn(false);
      }
    })();

    return () => {
      stop = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      controls?.stop();
    };
  }, [camOn]);

  return (
    <section className="card">
      <h2 className="card-title">📷 Quét barcode tham gia</h2>
      <div className="mb-2 flex flex-wrap gap-2">
        <button
          className={`btn ${camOn ? 'btn-red' : 'btn-green'}`}
          onClick={() => {
            setError('');
            sfx.unlock();
            setCamOn(!camOn);
          }}
        >
          {camOn ? '⏹ Tắt camera' : '📷 Bật camera quét'}
        </button>
        <span className="self-center text-sm font-semibold">Đã tham gia: {total}</span>
      </div>

      {camOn && (
        <div className="relative mb-2 overflow-hidden rounded-xl border-[3px] border-[#1b1340] bg-black">
          <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
          <div className="pointer-events-none absolute inset-x-6 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-red-500 shadow-[0_0_8px_red]" />
        </div>
      )}
      {error && <p className="mb-2 text-sm font-semibold text-red-600">{error}</p>}

      <label className="mb-1 block text-sm font-bold">Máy quét USB / nhập tay (Enter để thêm)</label>
      <input
        className="input"
        placeholder="Đưa con trỏ vào đây rồi quét…"
        value={manual}
        onChange={(e) => setManual(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submit(manual);
            setManual('');
          }
        }}
      />

      {items.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {items.map((it) => (
            <li key={it.id} className={`animate-slidein rounded-lg border-2 border-[#1b1340] px-2 py-0.5 font-semibold ${it.status === 'added' ? 'bg-green-100' : 'bg-yellow-100'}`}>
              {it.status === 'added' ? '✅' : '⚠️'} {it.code} {it.status === 'added' ? '– đã tham gia!' : '– đã có trong danh sách'}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-slate-500">Camera cần HTTPS (Vercel) hoặc localhost. Mã quét được sẽ thêm vào danh sách tay đua.</p>
    </section>
  );
}
