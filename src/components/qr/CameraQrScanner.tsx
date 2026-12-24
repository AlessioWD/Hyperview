import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, ScanLine } from 'lucide-react';

interface CameraQrScannerProps {
  onScan: (value: string) => void;
  title?: string;
}

export const CameraQrScanner: React.FC<CameraQrScannerProps> = ({
  onScan,
  title = 'Pemindai Kamera QR',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Tekan "Buka Kamera" untuk memindai QR aset');

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Browser ini tidak mendukung akses kamera. Gunakan HTTPS atau input kode manual.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setActive(true);
      setStatus('Arahkan kamera ke kode QR aset...');

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      // Native BarcodeDetector (Chrome Android / Edge / modern browsers)
      const BarcodeDetectorCtor = (window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        };
      }).BarcodeDetector;

      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        const scanLoop = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const val = codes[0].rawValue;
              stopCamera();
              onScan(val);
              return;
            }
          } catch {
            // ignore frame detection error
          }
          rafRef.current = requestAnimationFrame(scanLoop);
        };
        rafRef.current = requestAnimationFrame(scanLoop);
      } else {
        setStatus('Kamera aktif. Jika QR tidak otomatis terbaca, gunakan input kode manual di bawah.');
      }
    } catch (err) {
      setError(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Aktifkan izin kamera pada browser Anda.'
          : 'Tidak dapat membuka kamera pada perangkat ini.'
      );
      stopCamera();
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#1F3864] flex items-center gap-1.5">
          <ScanLine className="w-4 h-4" /> {title}
        </span>
        {active ? (
          <button
            type="button"
            onClick={stopCamera}
            className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#FDF1F0] text-[#C04842] px-2.5 py-1 rounded-lg"
          >
            <CameraOff className="w-3.5 h-3.5" /> Tutup
          </button>
        ) : (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#1F3864] text-white px-2.5 py-1 rounded-lg"
          >
            <Camera className="w-3.5 h-3.5" /> Buka Kamera
          </button>
        )}
      </div>

      {error && (
        <div className="text-[11px] text-[#C04842] bg-[#FDF1F0] px-2.5 py-2 rounded-lg">
          {error}
        </div>
      )}

      {active ? (
        <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3]">
          <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-44 h-44 border-2 border-white/90 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
          <div className="absolute bottom-2 left-2 right-2 text-center text-[11px] text-white bg-black/60 rounded-lg py-1 px-2">
            {status}
          </div>
        </div>
      ) : (
        <div className="text-[11px] text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 text-center">
          {status}
        </div>
      )}
    </div>
  );
};
