import React, { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Eye, Pencil, Plus, Printer, QrCode, Trash2 } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';

const CATEGORY_COLORS: Record<string, string> = {
  'HVAC / AC': '#2E5597',
  Kelistrikan: '#D9A030',
  'Plumbing / Air': '#0891B2',
  'Lift / Akses': '#226646',
  'Struktur / Sipil': '#475569',
  'Jaringan / IT': '#6D28D9',
  Lainnya: '#1F3864',
};

interface PlacedPin {
  id: string;
  x: number;
  y: number;
  assetName: string;
  category: string;
  qrCode?: string;
}

// ADG-04: Penempatan Aset & Live Monitoring 2D (View Mode / Edit Mode + Draggable PIN Aset)
export const AdgAssetsPage: React.FC = () => {
  const { id } = useParams();
  const { buildings, assets } = useHyperview();
  const floor = buildings.flatMap((b) => b.floors).find((f) => f.id === id) ?? buildings[0].floors[0];
  const floorAssets = assets.filter((a) => a.floorId === floor.id);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [isPlacing, setIsPlacing] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string>(assets[0]?.id ?? '');
  const [newAssetName, setNewAssetName] = useState<string>('');
  const [liveMode, setLiveMode] = useState(true);

  const [pins, setPins] = useState<PlacedPin[]>([]);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);

  const blueprintUrl =
    typeof window !== 'undefined'
      ? localStorage.getItem(`hyperview_floorplan_image_${floor.id}`) ||
        localStorage.getItem('hyperview_floorplan_image_f-a1')
      : null;

  const getSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: Math.max(12, Math.min(358, Math.round(((clientX - rect.left) / rect.width) * 370))),
      y: Math.max(12, Math.min(258, Math.round(((clientY - rect.top) / rect.height) * 270))),
    };
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'edit' || !isPlacing) return;
    const { x, y } = getSvgCoords(e.clientX, e.clientY);
    const baseAsset = assets.find((a) => a.id === selectedAssetId);
    const pin: PlacedPin = {
      id: `pin-${Date.now()}`,
      x,
      y,
      assetName: newAssetName.trim() || baseAsset?.name || `PIN Aset ${pins.length + 1}`,
      category: baseAsset?.category || 'Lainnya',
      qrCode: baseAsset?.qrCode,
    };
    setPins((prev) => [...prev, pin]);
    setSelectedPinId(pin.id);
    setNewAssetName('');
    setIsPlacing(false);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingPinId || mode !== 'edit') return;
    const { x, y } = getSvgCoords(e.clientX, e.clientY);
    setPins((prev) => prev.map((p) => (p.id === draggingPinId ? { ...p, x, y } : p)));
  };

  const handlePointerUp = () => {
    setDraggingPinId(null);
  };

  const selectedPin = pins.find((p) => p.id === selectedPinId) ?? null;

  return (
    <DesktopShell
      section="building"
      title={`Penempatan Aset — ${floor.name}`}
      subtitle="Rancangan denah 2D Hyperview dengan PIN Aset yang dapat digeser & diberi nama (ADG-04)"
      actions={
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-white">
            <button
              onClick={() => {
                setMode('view');
                setIsPlacing(false);
              }}
              className={`px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 ${
                mode === 'view' ? 'bg-[#1F3864] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> View Mode
            </button>
            <button
              onClick={() => setMode('edit')}
              className={`px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 ${
                mode === 'edit' ? 'bg-[#1F3864] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" /> Edit Mode
            </button>
          </div>
          <button
            onClick={() => setLiveMode((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
              liveMode ? 'bg-[#226646] text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {liveMode ? '● Live 2D: ON' : 'Live 2D: OFF'}
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          {mode === 'edit' && (
            <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
              <select
                value={selectedAssetId}
                onChange={(e) => {
                  setSelectedAssetId(e.target.value);
                  const found = assets.find((a) => a.id === e.target.value);
                  if (found) setNewAssetName(found.name);
                }}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.category})
                  </option>
                ))}
              </select>
              <input
                value={newAssetName}
                onChange={(e) => setNewAssetName(e.target.value)}
                placeholder="Nama Aset (opsional)"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white flex-1 min-w-[140px]"
              />
              <button
                type="button"
                onClick={() => setIsPlacing((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  isPlacing ? 'bg-[#226646] text-white' : 'bg-[#1F3864] text-white hover:bg-[#2E5597]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                {isPlacing ? 'Klik pada Denah...' : 'Tambah Aset'}
              </button>
            </div>
          )}

          <svg
            ref={svgRef}
            viewBox="0 0 370 270"
            onClick={handleSvgClick}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`w-full h-auto bg-[#F8FAFC] border-2 border-[#1F3864] rounded-xl select-none ${
              isPlacing && mode === 'edit' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          >
            <defs>
              <pattern id="assetCadGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="370" height="270" fill="url(#assetCadGrid)" />

            {blueprintUrl ? (
              <image
                href={blueprintUrl}
                x="0"
                y="0"
                width="370"
                height="270"
                preserveAspectRatio="xMidYMid meet"
              />
            ) : (
              <>
                <rect x="8" y="8" width="354" height="254" fill="none" stroke="#1F3864" strokeWidth="4" />
                {floor.rooms.map((r) => (
                  <g key={r.id}>
                    <rect
                      x={r.x}
                      y={r.y}
                      width={r.width}
                      height={r.height}
                      rx={2}
                      fill="#FFFFFF"
                      stroke="#1F3864"
                      strokeWidth={1.8}
                    />
                    <text x={r.x + 8} y={r.y + 18} fontSize="10" fontWeight="bold" fill="#1F3864">
                      {r.code}
                    </text>
                  </g>
                ))}
              </>
            )}

            {/* Existing assets color-classified by category */}
            {floorAssets.map((a) => {
              const catColor = CATEGORY_COLORS[a.category] ?? '#1F3864';
              const statusColor =
                a.status === 'critical' ? '#C04842' : a.status === 'warning' ? '#D9A030' : catColor;
              return (
                <g key={a.id}>
                  {liveMode && (a.status === 'critical' || a.status === 'warning') && (
                    <circle cx={a.x} cy={a.y} r={14} fill={statusColor} opacity={0.28}>
                      <animate attributeName="r" values="10;18;10" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <circle cx={a.x} cy={a.y} r={8.5} fill={statusColor} stroke="#FFFFFF" strokeWidth={1.5} />
                  <text x={a.x} y={a.y + 2.8} textAnchor="middle" fontSize="6.5" fill="white" fontWeight="bold">
                    A
                  </text>
                  {liveMode && a.sensorValue && (
                    <text
                      x={a.x}
                      y={a.y + 18}
                      textAnchor="middle"
                      fontSize="6.5"
                      fontWeight="bold"
                      fill="#1F3864"
                    >
                      {a.sensorValue}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Newly placed draggable PIN Aset markers */}
            {pins.map((p) => {
              const pinColor = CATEGORY_COLORS[p.category] ?? '#226646';
              const isSelected = p.id === selectedPinId;
              return (
                <g
                  key={p.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedPinId(p.id);
                    if (mode === 'edit') setDraggingPinId(p.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPinId(p.id);
                  }}
                  className={mode === 'edit' ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isSelected ? 11 : 9}
                    fill={pinColor}
                    stroke={isSelected ? '#1F3864' : '#FFFFFF'}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  <text x={p.x} y={p.y + 3} textAnchor="middle" fontSize="6.5" fill="#FFFFFF" fontWeight="bold">
                    P
                  </text>
                  <text
                    x={p.x}
                    y={p.y - 12}
                    textAnchor="middle"
                    fontSize="7.5"
                    fill="#1F3864"
                    fontWeight="bold"
                  >
                    {p.assetName.slice(0, 18)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          {selectedPin && (
            <div className="p-3 rounded-xl bg-[#E8EFF8] border border-[#1F3864]/30 space-y-2 text-xs">
              <div className="font-bold text-[#1F3864] flex items-center justify-between">
                <span>PIN Aset Terpilih</span>
                {mode === 'edit' && (
                  <button
                    onClick={() => {
                      setPins((prev) => prev.filter((p) => p.id !== selectedPin.id));
                      setSelectedPinId(null);
                    }}
                    className="text-[#C04842] hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus
                  </button>
                )}
              </div>
              <label className="block font-semibold text-slate-600">Nama Aset</label>
              <input
                disabled={mode !== 'edit'}
                value={selectedPin.assetName}
                onChange={(e) =>
                  setPins((prev) =>
                    prev.map((p) => (p.id === selectedPin.id ? { ...p, assetName: e.target.value } : p))
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs disabled:bg-slate-100"
              />
              <div className="text-[11px] text-slate-500 font-mono">
                Koordinat: ({selectedPin.x}, {selectedPin.y}) · {selectedPin.category}
              </div>
            </div>
          )}

          <div>
            <div className="font-bold text-xs text-[#1F3864] mb-2">Klasifikasi Warna Aset</div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {Object.entries(CATEGORY_COLORS).slice(0, 6).map(([cat, color]) => (
                <div key={cat} className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <span className="truncate text-slate-600">{cat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold text-sm text-[#1F3864]">
              Aset Terdaftar ({floorAssets.length + pins.length})
            </div>
            {floorAssets.map((a) => (
              <div key={a.id} className="p-2.5 rounded-lg bg-[#F6F6F6] border border-slate-200 flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: CATEGORY_COLORS[a.category] ?? '#1F3864' }}
                />
                <div className="min-w-0">
                  <div className="font-bold text-[#1F3864] truncate">{a.name}</div>
                  <div className="text-slate-500 font-mono text-[11px]">
                    {a.qrCode} · ({a.x}, {a.y})
                  </div>
                </div>
              </div>
            ))}
            {pins.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPinId(p.id)}
                className="w-full text-left p-2.5 rounded-lg bg-[#EAF4EE] border border-[#226646]/30 text-[#226646]"
              >
                <strong>PIN Aset: {p.assetName}</strong> di ({p.x}, {p.y})
              </button>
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
