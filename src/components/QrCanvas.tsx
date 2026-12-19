import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

interface Props {
  url: string;
  size?: number;
  className?: string;
}

export default function QrCanvas({ url, size = 220, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current || !url) return;
    QRCode.toCanvas(
      ref.current,
      url,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#1b1340',
          light: '#ffffff',
        },
      },
      () => {
        /* rendered */
      },
    );
  }, [url, size]);

  return (
    <canvas
      ref={ref}
      className={`rounded-2xl border-4 border-[#1b1340] bg-white shadow-[4px_4px_0_#1b1340] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
