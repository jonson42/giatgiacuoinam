import { useEffect, useState } from 'react';
import { sfx } from '../lib/audio';

export function ToolbarButtons({ muted, setMuted }: { muted: boolean; setMuted: (m: boolean) => void }) {
  const [fs, setFs] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const h = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);
  const toggleFs = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };
  return (
    <>
      <button
        className="btn btn-yellow !px-4 !py-1.5 text-sm"
        title="Bật/tắt âm thanh"
        onClick={() => {
          sfx.setMuted(!muted);
          if (muted) sfx.unlock();
          setMuted(!muted);
        }}
      >
        {muted ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}
      </button>
      <button className="btn btn-yellow !px-4 !py-1.5 text-sm" title="Toàn màn hình" onClick={toggleFs}>
        {fs ? '🗗 Thu nhỏ' : '🌙 Toàn màn hình'}
      </button>
    </>
  );
}
