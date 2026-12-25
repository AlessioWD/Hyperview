import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Printer, QrCode } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';

// ADG-04: Penempatan Aset & Live Monitoring 2D
export const AdgAssetsPage: React.FC = () => {
  const { id } = useParams();
  const { buildings, assets } = useHyperview();
  const floor = buildings.flatMap((b) => b.floors).find((f) => f.id === id) ?? buildings[0].floors[0];
  const floorAssets = assets.filter((a) => a.floorId === floor.id);
  const [placed, setPlaced] = useState<Array<{ x: number; y: number; label: string }>>([]);
  const [liveMode, setLiveMode] = useState(true);
  const uploadedBg =
    typeof window !== 'undefined'
      ? localStorage.getItem(`hyperview_floorplan_image_${floor.id}`) ||
        localStorage.getItem('hyperview_floorplan_image_f-a1')
      : null;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 370);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 270);
    setPlaced([...placed, { x, y, label: `PIN-${placed.length + 1}` }]);
  };

  return (
    <DesktopShell
      section="building"
      title={`Penempatan Aset & Live 2D — ${floor.name}`}
      subtitle="Klik area ruangan untuk menaruh koordinat (posisi_x, posisi_y) aset & sensor baru (ADG-04)"
      actions={
        <button
          onClick={() => setLiveMode((v) => !v)}
          className={`px-3 py-2 rounded-lg text-xs font-bold ${
            liveMode ? 'bg-[#226646] text-white' : 'bg-slate-200 text-slate-700'
          }`}
        >
          {liveMode ? '● Live Monitoring 2D: ON' : 'Live Monitoring 2D: OFF'}
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <svg
            viewBox="0 0 370 270"
            onClick={handleSvgClick}
            className="w-full h-auto bg-white border border-slate-200 rounded-xl cursor-crosshair"
          >
            {uploadedBg && (
              <image
                href={uploadedBg}
                x="0"
                y="0"
                width="370"
                height="270"
                preserveAspectRatio="xMidYMid meet"
                opacity="1"
              />
            )}
            {!uploadedBg && floor.rooms.map((r) => (
              <g key={r.id}>
                <rect
                  x={r.x}
                  y={r.y}
                  width={r.width}
                  height={r.height}
                  rx={6}
                  fill={r.color ?? '#F6F6F6'}
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                />
                <text x={r.x + 8} y={r.y + 18} fontSize="10" fontWeight="bold" fill="#1F3864">{r.code}</text>
              </g>
            ))}
            {floorAssets.map((a) => {
              const pinColor =
                a.status === 'critical' ? '#C04842' : a.status === 'warning' ? '#D9A030' : '#1F3864';
              return (
                <g key={a.id}>
                  {liveMode && (a.status === 'critical' || a.status === 'warning') && (
                    <circle cx={a.x} cy={a.y} r={14} fill={pinColor} opacity={0.28}>
                      <animate attributeName="r" values="10;18;10" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <circle cx={a.x} cy={a.y} r={9} fill={pinColor} />
                  <text x={a.x} y={a.y + 3} textAnchor="middle" fontSize="7" fill="white" fontWeight="bold">A</text>
                  {liveMode && a.sensorValue && (
                    <text
                      x={a.x}
                      y={a.y + 19}
                      textAnchor="middle"
                      fontSize="7"
                      fontWeight="bold"
                      fill="#1F3864"
                    >
                      {a.sensorValue}
                    </text>
                  )}
                </g>
              );
            })}
            {placed.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={8} fill="#226646" />
                <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize="8" fill="#226646" fontWeight="bold">{p.label}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="font-bold text-sm text-[#1F3864]">Aset Terdaftar ({floorAssets.length})</div>
          <div className="space-y-2 text-xs">
            {floorAssets.map((a) => (
              <div key={a.id} className="p-2.5 rounded-lg bg-[#F6F6F6] border border-slate-200">
                <div className="font-bold text-[#1F3864]">{a.name}</div>
                <div className="text-slate-500 font-mono">
                  {a.qrCode} · ({a.x}, {a.y})
                </div>
              </div>
            ))}
            {placed.map((p, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-[#EAF4EE] border border-[#226646]/30 text-[#226646]">
                <strong>{p.label}</strong> ditempatkan di ({p.x}, {p.y})
              </div>
            ))}
          </div>
        </div>
      </div>
    </DesktopShell>
  );
};

// ADG-05: Finalisasi & Publikasi Denah
export const AdgPublishPage: React.FC = () => {
  const { id } = useParams();
  const { buildings, publishFloor } = useHyperview();
  const ownerBuilding = buildings.find((b) => b.floors.some((f) => f.id === id)) ?? buildings[0];
  const floor = ownerBuilding.floors.find((f) => f.id === id) ?? ownerBuilding.floors[0];
  const [publishedNow, setPublishedNow] = useState(false);

  const checks = [
    'Semua poligon ruangan memiliki nama & kode unik',
    'Setiap aset memiliki kategori & koordinat (x, y) valid',
    'Kode QR unik telah dibuat untuk seluruh aset aktif',
    'Tidak ada tumpang tindih batas ruangan',
  ];
  const [checkedItems, setCheckedItems] = useState<boolean[]>(checks.map(() => false));
  const allChecked = checkedItems.every(Boolean);

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <DesktopShell
      section="building"
      title={`Finalisasi & Publikasi — ${floor.name}`}
      subtitle={`${ownerBuilding.name} (ADG-05)`}
    >
      <div className="max-w-xl bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="space-y-2">
          <div className="font-bold text-sm text-[#1F3864]">
            Checklist Kelengkapan Publikasi ({checkedItems.filter(Boolean).length}/{checks.length})
          </div>
          {checks.map((c, idx) => (
            <label
              key={c}
              className={`flex items-center gap-3 text-xs p-3 rounded-lg border cursor-pointer transition-colors ${
                checkedItems[idx]
                  ? 'bg-[#EAF4EE] border-[#226646]/40 text-[#226646] font-semibold'
                  : 'bg-[#F6F6F6] border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <input
                type="checkbox"
                checked={checkedItems[idx]}
                onChange={() => toggleCheck(idx)}
                className="w-4 h-4 accent-[#226646] cursor-pointer shrink-0"
              />
              <span>{c}</span>
            </label>
          ))}
        </div>

        {publishedNow || floor.status === 'published' ? (
          <div className="p-4 rounded-xl bg-[#EAF4EE] border border-[#226646]/30 text-sm font-bold text-[#226646] text-center">
            ✓ Denah berstatus PUBLISHED dan aktif di menu Denah aplikasi Penghuni.
          </div>
        ) : (
          <button
            disabled={!allChecked}
            onClick={() => {
              const img =
                localStorage.getItem(`hyperview_floorplan_image_${floor.id}`) ||
                localStorage.getItem('hyperview_floorplan_image_f-a1');
              if (img) {
                try {
                  localStorage.setItem('hyperview_published_floorplan_image', img);
                  localStorage.setItem(`hyperview_published_floorplan_image_${floor.id}`, img);
                } catch {}
              }
              publishFloor(ownerBuilding.id, floor.id);
              setPublishedNow(true);
            }}
            className="w-full py-3 bg-[#226646] hover:bg-[#1b5238] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl text-sm transition-colors"
          >
            {allChecked ? 'Publikasikan Denah Sekarang' : 'Centang Semua Checklist untuk Memublikasikan'}
          </button>
        )}
      </div>
    </DesktopShell>
  );
};

// ADG-06: Label QR Aset (PDF / Print Grid)
export const AdgQrLabelsPage: React.FC = () => {
  const { assets } = useHyperview();

  return (
    <DesktopShell
      section="building"
      title="Label QR Aset (PDF)"
      subtitle="Pratinjau grid stiker QR & kode unik aset siap cetak (ADG-06)"
      actions={
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-[#2E5597]"
        >
          <Printer className="w-4 h-4" /> Unduh / Cetak PDF
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {assets.map((a) => (
          <div
            key={a.id}
            className="bg-white border-2 border-[#1F3864] rounded-xl p-5 flex flex-col items-center text-center gap-2"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#2E5597]">
              Hyperview Asset Tag
            </div>
            <div className="w-28 h-28 bg-[#F6F6F6] border border-slate-300 rounded-lg flex items-center justify-center">
              <QrCode className="w-20 h-20 text-[#1F3864]" />
            </div>
            <div className="font-mono font-bold text-sm text-[#1F3864]">{a.qrCode}</div>
            <div className="text-xs font-semibold text-[#262626]">{a.name}</div>
            <div className="text-[11px] text-slate-500">{a.roomName}</div>
          </div>
        ))}
      </div>
    </DesktopShell>
  );
};
