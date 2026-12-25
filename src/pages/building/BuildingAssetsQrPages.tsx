import React, { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Save,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { NoFloorPlanModal } from '../../components/floorplan/NoFloorPlanModal';
import { useHyperview } from '../../context/HyperviewContext';
import { Asset } from '../../types/hyperview';

const CATEGORY_COLORS: Record<string, string> = {
  'HVAC / AC': '#2E5597',
  Kelistrikan: '#D9A030',
  'Plumbing / Air': '#0891B2',
  'Lift / Akses': '#226646',
  'Struktur / Sipil': '#475569',
  'Jaringan / IT': '#6D28D9',
  Lainnya: '#1F3864',
};

// ADG-04: Penempatan Aset & Live Monitoring 2D (Save ke Cloud Supabase)
export const AdgAssetsPage: React.FC = () => {
  const { id } = useParams();
  const { buildings, assets, saveFloorAssetsToCloud } = useHyperview();
  const floor = buildings.flatMap((b) => b.floors).find((f) => f.id === id) ?? buildings[0].floors[0];
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [localAssets, setLocalAssets] = useState<Asset[]>(() =>
    assets.filter((a) => a.floorId === floor.id)
  );
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [isPlacing, setIsPlacing] = useState(false);
  const [selectedAssetTemplateId, setSelectedAssetTemplateId] = useState<string>(assets[0]?.id ?? '');
  const [newAssetName, setNewAssetName] = useState<string>('');
  const [liveMode, setLiveMode] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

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
    const base = assets.find((a) => a.id === selectedAssetTemplateId);
    const newId = `a-${Date.now()}`;
    const newAsset: Asset = {
      id: newId,
      qrCode: `HV-PIN-${String(Date.now()).slice(-4)}`,
      name: newAssetName.trim() || base?.name || `PIN Aset ${localAssets.length + 1}`,
      category: base?.category ?? 'Lainnya',
      buildingId: floor.buildingId,
      floorId: floor.id,
      roomId: floor.rooms[0]?.id ?? 'r-1',
      roomName: floor.rooms[0]?.name ?? floor.name,
      x,
      y,
      status: 'normal',
    };
    setLocalAssets((prev) => [...prev, newAsset]);
    setSelectedId(newId);
    setNewAssetName('');
    setIsPlacing(false);
    setHasUnsaved(true);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || mode !== 'edit') return;
    const { x, y } = getSvgCoords(e.clientX, e.clientY);
    setLocalAssets((prev) => prev.map((a) => (a.id === draggingId ? { ...a, x, y } : a)));
    setHasUnsaved(true);
  };

  const handlePointerUp = () => setDraggingId(null);

  const handleSaveCloud = async () => {
    setSaving(true);
    setToast(null);
    try {
      await saveFloorAssetsToCloud(localAssets);
      setHasUnsaved(false);
      setToast({ ok: true, msg: '✓ Koordinat & data aset berhasil disimpan ke Supabase.' });
    } catch {
      setToast({ ok: false, msg: 'Gagal menyimpan perubahan ke Supabase.' });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3500);
    }
  };

  const selectedAsset = localAssets.find((a) => a.id === selectedId) ?? null;

  return (
    <DesktopShell
      section="building"
      title={`Penempatan Aset — ${floor.name}`}
      subtitle="Koordinat PIN Aset tersimpan ke cloud Supabase (ADG-04)"
      actions={
        <div className="flex items-center gap-2">
          {hasUnsaved && (
            <span className="text-[11px] font-bold text-[#9A6B12] bg-[#FEF6E7] px-2.5 py-1 rounded-full">
              ● Belum disimpan
            </span>
          )}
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
            onClick={handleSaveCloud}
            disabled={saving || !hasUnsaved}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#226646] hover:bg-[#1b5238] disabled:bg-slate-300 text-white flex items-center gap-1.5"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Simpan Perubahan
          </button>
          <button
            onClick={() => setLiveMode((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
              liveMode ? 'bg-[#2E5597] text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {liveMode ? '● Live 2D' : 'Live OFF'}
          </button>
        </div>
      }
    >
      {toast && (
        <div
          className={`mb-4 px-4 py-2.5 rounded-lg text-xs font-bold border ${
            toast.ok
              ? 'bg-[#EAF4EE] border-[#226646]/30 text-[#226646]'
              : 'bg-[#FDF1F0] border-[#C04842]/30 text-[#C04842]'
          }`}
        >
          {toast.msg}
        </div>
      )}
      {!blueprintUrl && floor.rooms.length === 0 && <NoFloorPlanModal />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          {mode === 'edit' && (
            <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
              <select
                value={selectedAssetTemplateId}
                onChange={(e) => {
                  setSelectedAssetTemplateId(e.target.value);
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
                opacity="0.55"
              />
            ) : null}

            <rect x="4" y="4" width="362" height="262" fill="none" stroke="#1F3864" strokeWidth="3" />
            {floor.rooms.map((r) => (
              <g key={r.id}>
                <rect
                  x={r.x}
                  y={r.y}
                  width={r.width}
                  height={r.height}
                  rx={2}
                  fill={blueprintUrl ? 'rgba(255,255,255,0.45)' : '#FFFFFF'}
                  stroke="#1F3864"
                  strokeWidth={1.5}
                />
                <text x={r.x + 6} y={r.y + 14} fontSize="8.5" fontWeight="bold" fill="#1F3864">
                  {r.code}
                </text>
              </g>
            ))}

            {localAssets.map((a) => {
              const catColor = CATEGORY_COLORS[a.category] ?? '#1F3864';
              const statusColor =
                a.status === 'critical' ? '#C04842' : a.status === 'warning' ? '#D9A030' : catColor;
              const isSel = a.id === selectedId;
              return (
                <g
                  key={a.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedId(a.id);
                    if (mode === 'edit') setDraggingId(a.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(a.id);
                  }}
                  className={mode === 'edit' ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
                >
                  {liveMode && (a.status === 'critical' || a.status === 'warning') && (
                    <circle cx={a.x} cy={a.y} r={14} fill={statusColor} opacity={0.28}>
                      <animate attributeName="r" values="10;18;10" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <circle
                    cx={a.x}
                    cy={a.y}
                    r={isSel ? 11 : 9}
                    fill={statusColor}
                    stroke={isSel ? '#1F3864' : '#FFFFFF'}
                    strokeWidth={isSel ? 2.5 : 1.5}
                  />
                  <text x={a.x} y={a.y + 2.8} textAnchor="middle" fontSize="6.5" fill="white" fontWeight="bold">
                    A
                  </text>
                  <text x={a.x} y={a.y - 12} textAnchor="middle" fontSize="7" fontWeight="bold" fill="#1F3864">
                    {a.name.slice(0, 16)}
                  </text>
                  {liveMode && a.sensorValue && (
                    <text x={a.x} y={a.y + 18} textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#1F3864">
                      {a.sensorValue}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          {selectedAsset && (
            <div className="p-3 rounded-xl bg-[#E8EFF8] border border-[#1F3864]/30 space-y-2 text-xs">
              <div className="font-bold text-[#1F3864] flex items-center justify-between">
                <span>PIN Aset Terpilih</span>
                {mode === 'edit' && (
                  <button
                    onClick={() => {
                      setLocalAssets((prev) => prev.filter((a) => a.id !== selectedAsset.id));
                      setSelectedId(null);
                      setHasUnsaved(true);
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
                value={selectedAsset.name}
                onChange={(e) => {
                  setLocalAssets((prev) =>
                    prev.map((a) => (a.id === selectedAsset.id ? { ...a, name: e.target.value } : a))
                  );
                  setHasUnsaved(true);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs disabled:bg-slate-100"
              />
              <div className="text-[11px] text-slate-500 font-mono">
                QR: {selectedAsset.qrCode} · ({selectedAsset.x}, {selectedAsset.y})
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
            <div className="font-bold text-sm text-[#1F3864]">Aset Terdaftar ({localAssets.length})</div>
            {localAssets.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className={`w-full text-left p-2.5 rounded-lg border flex items-center gap-2 ${
                  a.id === selectedId
                    ? 'bg-[#E8EFF8] border-[#1F3864]'
                    : 'bg-[#F6F6F6] border-slate-200 hover:bg-slate-100'
                }`}
              >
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
              </button>
            ))}
          </div>
        </div>
      </div>
    </DesktopShell>
  );
};

// ADG-05: Finalisasi & Publikasi dengan Automated System Validation
type CheckStatus = 'idle' | 'checking' | 'pass' | 'fail';

interface ValidationResult {
  status: CheckStatus;
  reason?: string;
}

export const AdgPublishPage: React.FC = () => {
  const { id } = useParams();
  const { buildings, assets, publishFloor } = useHyperview();
  const ownerBuilding = buildings.find((b) => b.floors.some((f) => f.id === id)) ?? buildings[0];
  const floor = ownerBuilding.floors.find((f) => f.id === id) ?? ownerBuilding.floors[0];
  const floorAssets = assets.filter((a) => a.floorId === floor.id);
  const [publishedNow, setPublishedNow] = useState(false);

  const uploadedImage =
    typeof window !== 'undefined'
      ? localStorage.getItem(`hyperview_floorplan_image_${floor.id}`) ||
        localStorage.getItem('hyperview_floorplan_image_f-a1')
      : null;

  const checks = [
    { key: 'floorplan', label: 'Denah & geometri tersedia (gambar diunggah + minimal 1 ruangan)' },
    { key: 'rooms', label: 'Semua poligon ruangan memiliki nama & kode unik' },
    { key: 'coords', label: 'Setiap aset memiliki kategori & koordinat (x, y) valid' },
    { key: 'qr', label: 'Kode QR unik telah dibuat untuk seluruh aset aktif' },
    { key: 'overlap', label: 'Tidak ada tumpang tindih batas ruangan' },
  ] as const;

  const [results, setResults] = useState<Record<string, ValidationResult>>({
    floorplan: { status: 'idle' },
    rooms: { status: 'idle' },
    coords: { status: 'idle' },
    qr: { status: 'idle' },
    overlap: { status: 'idle' },
  });

  const runCheck = (key: string): ValidationResult => {
    if (key === 'floorplan') {
      if (!uploadedImage) {
        return { status: 'fail', reason: 'Gagal: File gambar denah belum diunggah di menu Unggah Denah & AI.' };
      }
      if (floor.rooms.length < 1) {
        return { status: 'fail', reason: 'Gagal: Minimal harus ada 1 poligon ruangan pada denah.' };
      }
      return { status: 'pass', reason: `Gambar denah tersedia & ${floor.rooms.length} ruangan siap dipublikasikan.` };
    }
    if (key === 'rooms') {
      const empty = floor.rooms.filter((r) => !r.name.trim() || !r.code.trim());
      if (empty.length > 0) return { status: 'fail', reason: `${empty.length} ruangan belum memiliki nama atau kode.` };
      const codes = floor.rooms.map((r) => r.code.trim().toUpperCase());
      const dup = codes.filter((c, i) => codes.indexOf(c) !== i);
      if (dup.length > 0) return { status: 'fail', reason: `Kode ruangan duplikat ditemukan: ${Array.from(new Set(dup)).join(', ')}.` };
      return { status: 'pass', reason: `${floor.rooms.length} ruangan valid & unik.` };
    }
    if (key === 'coords') {
      const invalid = floorAssets.filter(
        (a) => !a.category || a.x < 0 || a.x > 370 || a.y < 0 || a.y > 270
      );
      if (invalid.length > 0) {
        return { status: 'fail', reason: `${invalid.length} aset memiliki koordinat di luar area denah atau tanpa kategori.` };
      }
      return { status: 'pass', reason: `${floorAssets.length} aset memiliki kategori & koordinat valid.` };
    }
    if (key === 'qr') {
      const missing = floorAssets.filter((a) => !a.qrCode || !a.qrCode.trim());
      if (missing.length > 0) return { status: 'fail', reason: `${missing.length} aset belum memiliki kode QR.` };
      const qrs = floorAssets.map((a) => a.qrCode.trim().toUpperCase());
      const dup = qrs.filter((q, i) => qrs.indexOf(q) !== i);
      if (dup.length > 0) return { status: 'fail', reason: `Kode QR duplikat: ${Array.from(new Set(dup)).join(', ')}.` };
      return { status: 'pass', reason: `Seluruh ${floorAssets.length} aset memiliki kode QR unik.` };
    }
    if (key === 'overlap') {
      for (let i = 0; i < floor.rooms.length; i++) {
        for (let j = i + 1; j < floor.rooms.length; j++) {
          const a = floor.rooms[i];
          const b = floor.rooms[j];
          const overlaps =
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y;
          if (overlaps) {
            return { status: 'fail', reason: `Ditemukan tumpang tindih antara ${a.name} (${a.code}) dan ${b.name} (${b.code}).` };
          }
        }
      }
      return { status: 'pass', reason: 'Tidak ada tumpang tindih batas ruangan.' };
    }
    return { status: 'pass' };
  };

  const triggerSingleCheck = (key: string) => {
    setResults((prev) => ({ ...prev, [key]: { status: 'checking' } }));
    setTimeout(() => {
      setResults((prev) => ({ ...prev, [key]: runCheck(key) }));
    }, 350);
  };

  const triggerAllChecks = () => {
    checks.forEach((c, idx) => {
      setResults((prev) => ({ ...prev, [c.key]: { status: 'checking' } }));
      setTimeout(() => {
        setResults((prev) => ({ ...prev, [c.key]: runCheck(c.key) }));
      }, (idx + 1) * 300);
    });
  };

  const allPassed = checks.every((c) => results[c.key]?.status === 'pass');

  return (
    <DesktopShell
      section="building"
      title={`Finalisasi & Publikasi — ${floor.name}`}
      subtitle={`${ownerBuilding.name} · Validasi Otomatis Sistem (ADG-05)`}
      actions={
        <button
          onClick={triggerAllChecks}
          className="px-4 py-2 bg-[#1F3864] hover:bg-[#2E5597] text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4" /> Cek Semua
        </button>
      }
    >
      <div className="max-w-2xl bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="space-y-3">
          <div className="font-bold text-sm text-[#1F3864]">
            Validasi Otomatis Kelengkapan Publikasi ({checks.filter((c) => results[c.key]?.status === 'pass').length}/5 Lolos)
          </div>
          {checks.map((c) => {
            const res = results[c.key];
            return (
              <div
                key={c.key}
                className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                  res.status === 'pass'
                    ? 'bg-[#EAF4EE] border-[#226646]/40'
                    : res.status === 'fail'
                      ? 'bg-[#FDF1F0] border-[#C04842]/40'
                      : 'bg-[#F8FAFC] border-slate-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {res.status === 'checking' && <Loader2 className="w-4 h-4 text-[#2E5597] animate-spin mt-0.5 shrink-0" />}
                  {res.status === 'pass' && <CheckCircle2 className="w-4 h-4 text-[#226646] mt-0.5 shrink-0" />}
                  {res.status === 'fail' && <XCircle className="w-4 h-4 text-[#C04842] mt-0.5 shrink-0" />}
                  {res.status === 'idle' && <span className="w-4 h-4 rounded-full border-2 border-slate-300 mt-0.5 shrink-0" />}
                  <div className="text-xs">
                    <div className="font-bold text-[#1F3864]">{c.label}</div>
                    {res.reason && (
                      <div className={`mt-0.5 ${res.status === 'fail' ? 'text-[#C04842] font-medium' : 'text-[#226646]'}`}>
                        {res.reason}
                      </div>
                    )}
                    {res.status === 'idle' && <div className="text-slate-400 mt-0.5">Belum dicek oleh sistem</div>}
                  </div>
                </div>
                <button
                  onClick={() => triggerSingleCheck(c.key)}
                  className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-[11px] font-bold text-[#1F3864] shrink-0"
                >
                  Periksa
                </button>
              </div>
            );
          })}
        </div>

        {publishedNow || floor.status === 'published' ? (
          <div className="p-4 rounded-xl bg-[#EAF4EE] border border-[#226646]/30 text-sm font-bold text-[#226646] text-center">
            ✓ Denah berstatus PUBLISHED dan aktif di menu Denah aplikasi Penghuni.
          </div>
        ) : (
          <button
            disabled={!allPassed}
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
            {allPassed ? 'Finalisasi & Publikasikan' : 'Loloskan 5/5 Validasi Sistem untuk Memublikasikan'}
          </button>
        )}
      </div>
    </DesktopShell>
  );
};

// ADG-06: Label QR Aset (PDF / Real Scannable Vector QR Code)
export const AdgQrLabelsPage: React.FC = () => {
  const { assets } = useHyperview();

  return (
    <DesktopShell
      section="building"
      title="Label QR Aset (PDF)"
      subtitle="QR Code asli (vektor SVG) siap scan smartphone & cetak PDF tajam (ADG-06)"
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
            className="bg-white border-2 border-[#1F3864] rounded-xl p-5 flex flex-col items-center text-center gap-2 break-inside-avoid"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#2E5597]">
              Hyperview Asset Tag
            </div>
            <div className="p-2 bg-white border border-slate-200 rounded-lg">
              <QRCodeSVG
                value={`https://hyperview-two.vercel.app/app/scan-qr?code=${encodeURIComponent(a.qrCode)}`}
                size={128}
                level="M"
                includeMargin
                bgColor="#FFFFFF"
                fgColor="#000000"
              />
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
