import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Lock,
  MousePointer2,
  Redo2,
  RotateCcw,
  Save,
  Settings2,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Unlock,
  Upload,
} from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';
import { Room } from '../../types/hyperview';
import { NoFloorPlanModal } from '../../components/floorplan/NoFloorPlanModal';
import { detectRoomsWithOcr } from '../../lib/ocrRoomDetector';

// ADG-01: Gedung, Lantai & Denah
export const AdgBuildingsPage: React.FC = () => {
  const { buildings, resetFloorplans } = useHyperview();

  return (
    <DesktopShell
      section="building"
      title="Gedung, Lantai & Denah"
      subtitle="Kelola versi denah digital dan status publikasi (ADG-01 · Cloud Supabase)"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (confirm('Reset seluruh denah dan status Finalisasi & Publikasi ke awal (draft)?')) {
                resetFloorplans();
              }
            }}
            className="px-3 py-2 bg-[#FDF1F0] text-[#C04842] border border-[#C04842]/30 rounded-lg text-xs font-bold hover:bg-[#fae2e0] flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Denah
          </button>
          <Link
            to="/dashboard/building/upload-ai"
            className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold hover:bg-[#2E5597]"
          >
            + Unggah Denah Baru
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        {buildings.map((b) => (
          <div key={b.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-[#E8EFF8] text-[#1F3864] flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#1F3864]">{b.name}</h2>
                <div className="text-xs text-slate-500">{b.address}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {b.floors.map((f) => (
                <div key={f.id} className="p-4 rounded-xl bg-[#F6F6F6] border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-[#1F3864]">{f.name}</div>
                    <div className="text-xs text-slate-500">
                      Versi {f.version} · {f.rooms.length} ruangan
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        f.status === 'published'
                          ? 'bg-[#EAF4EE] text-[#226646]'
                          : 'bg-[#FEF6E7] text-[#9A6B12]'
                      }`}
                    >
                      {f.status}
                    </span>
                    <Link
                      to={`/dashboard/building/editor/${f.id}`}
                      className="text-xs font-bold text-[#2E5597] hover:underline"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </DesktopShell>
  );
};

// ADG-02: Unggah Denah & Siapkan Blueprint (Tanpa Auto-Detect Pixel Acak)
export const AdgUploadAiPage: React.FC = () => {
  const navigate = useNavigate();
  const { updateFloorRooms } = useHyperview();
  const [fileName, setFileName] = useState<string>('');
  const [fileSizeText, setFileSizeText] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<'free' | '1:1' | '4:3' | '16:9'>('free');
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string>('');
  const [ready, setReady] = useState(false);

  const processSelectedFile = (file: File) => {
    setFileError('');
    const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setFileError('Format tidak didukung. Harap unggah file JPG, PNG, atau PDF.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError('Ukuran file maksimal 10 MB.');
      return;
    }
    setFileName(file.name);
    setFileSizeText(`${(file.size / 1024).toFixed(1)} KB`);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewUrl(reader.result);
          try {
            localStorage.setItem('hyperview_floorplan_image_f-a1', reader.result);
            localStorage.setItem('hyperview_floorplan_raw_f-a1', reader.result);
          } catch {
            setFileError('Gambar terlalu besar untuk disimpan di cache browser.');
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenEditor = async () => {
    if (!fileName) {
      setFileError('Silakan unggah file denah JPG/PNG/PDF terlebih dahulu.');
      return;
    }
    // Start cleanly with 0 random auto-detected rooms so user can trace precisely
    await updateFloorRooms('f-a1', []).catch(() => {});
    setReady(true);
    navigate('/dashboard/building/editor/f-a1');
  };

  const aspectClass =
    aspectRatio === '1:1'
      ? 'aspect-square'
      : aspectRatio === '4:3'
        ? 'aspect-[4/3]'
        : aspectRatio === '16:9'
          ? 'aspect-video'
          : '';

  return (
    <DesktopShell
      section="building"
      title="Unggah Denah & Siapkan Kanvas"
      subtitle="Unggah gambar denah asli (AutoCAD/PDF/Scan) untuk di-tracing presisi di Editor Denah (ADG-02)"
    >
      <div className="max-w-2xl bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processSelectedFile(file);
          }}
          className={`rounded-2xl p-6 text-center space-y-3 transition-colors border-2 ${
            isDragging
              ? 'border-[#1F3864] bg-[#E8EFF8] border-solid'
              : 'border-dashed border-slate-300 bg-[#F6F6F6]'
          }`}
        >
          <Upload className="w-10 h-10 mx-auto text-[#1F3864]" />
          <div className="font-bold text-sm text-[#1F3864]">
            Tarik &amp; Lepas File Denah ke Sini atau Pilih Manual
          </div>
          <div className="text-[11px] text-slate-500">Format: JPG, PNG, PDF · Maksimal 10 MB</div>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processSelectedFile(file);
            }}
            className="text-xs mx-auto"
          />
          {fileError && <div className="text-xs text-[#C04842] font-semibold">{fileError}</div>}
          {fileName && (
            <div className="flex items-center justify-center gap-2 text-xs text-[#226646] font-semibold">
              <span>{fileName} ({fileSizeText})</span>
              <button
                type="button"
                onClick={() => {
                  setFileName('');
                  setFileSizeText('');
                  setPreviewUrl('');
                  setFileError('');
                }}
                className="text-[#C04842] hover:underline font-bold"
              >
                Hapus
              </button>
            </div>
          )}
          {previewUrl && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-center gap-1.5 text-[11px]">
                <span className="font-semibold text-slate-600">Tampilan Rasio:</span>
                {(['free', '1:1', '4:3', '16:9'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`px-2.5 py-1 rounded-lg border font-bold ${
                      aspectRatio === r
                        ? 'bg-[#1F3864] text-white border-[#1F3864]'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {r === 'free' ? 'Bebas' : r}
                  </button>
                ))}
              </div>
              <div className={`max-h-64 mx-auto overflow-hidden rounded-xl border border-slate-300 bg-white ${aspectClass}`}>
                <img
                  src={previewUrl}
                  alt="Pratinjau denah"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleOpenEditor}
          className="w-full py-3 bg-[#1F3864] hover:bg-[#2E5597] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Buka Editor CAD Tracing (ADG-03) →
        </button>

        {ready && (
          <div className="p-3 rounded-xl bg-[#EAF4EE] text-xs text-[#226646] font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Denah siap di-tracing!
          </div>
        )}
      </div>
    </DesktopShell>
  );
};

// ADG-03: Interactive CAD Tracing Mode (Draw Rectangle, Select/Drag/Resize, Properti + Layers ala Canva)
const GRID = 16;

function roomsOverlap(a: Room, b: Room) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export const AdgEditorPage: React.FC = () => {
  const { id } = useParams();
  const { buildings, updateFloorRooms } = useHyperview();
  const floor = buildings.flatMap((b) => b.floors).find((f) => f.id === id) ?? buildings[0].floors[0];
  const svgRef = useRef<SVGSVGElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [rooms, setRooms] = useState<Room[]>(floor.rooms);
  const [history, setHistory] = useState<Room[][]>([floor.rooms]);
  const [histIdx, setHistIdx] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(floor.rooms[0]?.id ?? '');

  const [tool, setTool] = useState<'select' | 'draw'>('select');
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [bgOpacity, setBgOpacity] = useState(0.85);
  const [rightTab, setRightTab] = useState<'props' | 'layers'>('props');
  const [layerFilter, setLayerFilter] = useState<'all' | 'overlap'>('all');
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [lockedIds, setLockedIds] = useState<Record<string, boolean>>({});

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [dragLayerId, setDragLayerId] = useState<string | null>(null);
  const [dragOverLayerId, setDragOverLayerId] = useState<string | null>(null);

  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [drawCurr, setDrawCurr] = useState<{ x: number; y: number } | null>(null);

  const [dragState, setDragState] = useState<{
    type: 'move' | 'resize';
    roomId: string;
    startX: number;
    startY: number;
    orig: Room;
  } | null>(null);

  const blueprintUrl =
    typeof window !== 'undefined'
      ? localStorage.getItem(`hyperview_floorplan_image_${floor.id}`) ||
        localStorage.getItem('hyperview_floorplan_image_f-a1')
      : null;

  const snapVal = (v: number) => (snapEnabled ? Math.round(v / GRID) * GRID : Math.round(v));

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const commitRooms = (next: Room[]) => {
    const sliced = history.slice(0, histIdx + 1);
    setHistory([...sliced, next]);
    setHistIdx(sliced.length);
    setRooms(next);
  };

  const undo = () => {
    if (histIdx <= 0) return;
    const nextIdx = histIdx - 1;
    setHistIdx(nextIdx);
    setRooms(history[nextIdx]);
  };

  const redo = () => {
    if (histIdx >= history.length - 1) return;
    const nextIdx = histIdx + 1;
    setHistIdx(nextIdx);
    setRooms(history[nextIdx]);
  };

  // Keyboard shortcuts: V (Select), R (Draw), Ctrl+Z/Y, Delete
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'v' || e.key === 'V') setTool('select');
      if (e.key === 'r' || e.key === 'R') setTool('draw');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedRoomId && !lockedIds[selectedRoomId]) {
        e.preventDefault();
        const next = rooms.filter((r) => r.id !== selectedRoomId);
        commitRooms(next);
        setSelectedRoomId(next[0]?.id ?? '');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedRoomId, rooms, histIdx, history, lockedIds]);

  const getSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(370, ((clientX - rect.left) / rect.width) * 370)),
      y: Math.max(0, Math.min(270, ((clientY - rect.top) / rect.height) * 270)),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool !== 'draw') return;
    const pt = getSvgCoords(e.clientX, e.clientY);
    const sx = snapVal(pt.x);
    const sy = snapVal(pt.y);
    setDrawStart({ x: sx, y: sy });
    setDrawCurr({ x: sx, y: sy });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = getSvgCoords(e.clientX, e.clientY);
    if (tool === 'draw' && drawStart) {
      setDrawCurr({ x: snapVal(pt.x), y: snapVal(pt.y) });
      return;
    }
    if (!dragState) return;
    const dx = pt.x - dragState.startX;
    const dy = pt.y - dragState.startY;
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== dragState.roomId) return r;
        if (dragState.type === 'move') {
          return {
            ...r,
            x: Math.max(0, Math.min(370 - r.width, snapVal(dragState.orig.x + dx))),
            y: Math.max(0, Math.min(270 - r.height, snapVal(dragState.orig.y + dy))),
          };
        }
        return {
          ...r,
          width: Math.max(16, Math.min(370 - r.x, snapVal(dragState.orig.width + dx))),
          height: Math.max(16, Math.min(270 - r.y, snapVal(dragState.orig.height + dy))),
        };
      })
    );
  };

  const handlePointerUp = () => {
    if (tool === 'draw' && drawStart && drawCurr) {
      const x = Math.min(drawStart.x, drawCurr.x);
      const y = Math.min(drawStart.y, drawCurr.y);
      const width = Math.abs(drawCurr.x - drawStart.x);
      const height = Math.abs(drawCurr.y - drawStart.y);
      setDrawStart(null);
      setDrawCurr(null);
      if (width >= 16 && height >= 16) {
        const idx = rooms.length + 1;
        const newRoom: Room = {
          id: `r-${Date.now()}`,
          floorId: floor.id,
          code: `R-${100 + idx}`,
          name: `Ruangan ${idx}`,
          x,
          y,
          width,
          height,
        };
        commitRooms([...rooms, newRoom]);
        setSelectedRoomId(newRoom.id);
        setRightTab('props');
        setTool('select');
        setTimeout(() => nameInputRef.current?.focus(), 50);
      }
      return;
    }
    if (dragState) {
      commitRooms(rooms);
      setDragState(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateFloorRooms(floor.id, rooms);
      showToast('✓ Denah & ruangan berhasil disimpan ke Supabase.');
    } catch {
      showToast('Gagal menyimpan ke Supabase.');
    } finally {
      setSaving(false);
    }
  };

  const handleAutoDetectOcr = async () => {
    if (!blueprintUrl) {
      showToast('Unggah gambar denah terlebih dahulu di ADG-02.');
      return;
    }
    setOcrLoading(true);
    setOcrStatus('Memulai deteksi OCR...');
    try {
      const detected = await detectRoomsWithOcr(blueprintUrl, floor.id, (_pct, status) => {
        setOcrStatus(status);
      });
      if (detected.length > 0) {
        commitRooms([...rooms, ...detected]);
        setSelectedRoomId(detected[0].id);
        showToast(`✓ ${detected.length} ruangan berhasil terdeteksi via OCR (Zero Cost).`);
      } else {
        showToast('Tidak ada teks ruangan terbaca. Gunakan Gambar Ruangan (R).');
      }
    } catch {
      showToast('Deteksi OCR gagal. Gunakan Gambar Ruangan (R) secara manual.');
    } finally {
      setOcrLoading(false);
      setOcrStatus('');
    }
  };

  const handleLayerDrop = (targetId: string) => {
    if (!dragLayerId || dragLayerId === targetId) {
      setDragLayerId(null);
      setDragOverLayerId(null);
      return;
    }
    // displayedLayers is reversed (top layer first), so map indices back onto rooms array
    const rev = [...rooms].reverse();
    const fromIdx = rev.findIndex((r) => r.id === dragLayerId);
    const toIdx = rev.findIndex((r) => r.id === targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const [moved] = rev.splice(fromIdx, 1);
      rev.splice(toIdx, 0, moved);
      commitRooms(rev.reverse());
    }
    setDragLayerId(null);
    setDragOverLayerId(null);
  };

  const moveLayer = (roomId: string, dir: 'front' | 'back' | 'forward' | 'backward') => {
    const idx = rooms.findIndex((r) => r.id === roomId);
    if (idx === -1) return;
    const next = [...rooms];
    const [item] = next.splice(idx, 1);
    if (dir === 'front') next.push(item);
    else if (dir === 'back') next.unshift(item);
    else if (dir === 'forward') next.splice(Math.min(next.length, idx + 1), 0, item);
    else next.splice(Math.max(0, idx - 1), 0, item);
    commitRooms(next);
  };

  const overlappingIds = new Set<string>();
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      if (roomsOverlap(rooms[i], rooms[j])) {
        overlappingIds.add(rooms[i].id);
        overlappingIds.add(rooms[j].id);
      }
    }
  }

  const displayedLayers =
    layerFilter === 'overlap'
      ? rooms.filter((r) => overlappingIds.has(r.id)).slice().reverse()
      : rooms.slice().reverse();

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? null;

  const updateSelectedProp = (patch: Partial<Room>) => {
    if (!selectedRoom) return;
    commitRooms(rooms.map((r) => (r.id === selectedRoom.id ? { ...r, ...patch } : r)));
  };

  return (
    <DesktopShell
      section="building"
      title={`Editor Denah CAD Tracing — ${floor.name}`}
      subtitle="Gambar kotak ruangan presisi langsung di atas gambar denah (Shortcut: V Select, R Gambar, Del Hapus)"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-3.5 py-2 bg-[#226646] hover:bg-[#1b5238] disabled:bg-slate-400 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Menyimpan...' : 'Simpan Denah'}
          </button>
          <Link
            to={`/dashboard/building/assets/${floor.id}`}
            className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold"
          >
            Lanjut Penempatan Aset →
          </Link>
        </div>
      }
    >
      {toast && (
        <div className="mb-4 px-4 py-2.5 rounded-lg bg-[#EAF4EE] border border-[#226646]/30 text-[#226646] text-xs font-bold">
          {toast}
        </div>
      )}
      {!blueprintUrl && rooms.length === 0 && <NoFloorPlanModal />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTool('select')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  tool === 'select' ? 'bg-[#1F3864] text-white' : 'bg-white border border-slate-300 text-[#1F3864]'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" /> Select (V)
              </button>
              <button
                type="button"
                onClick={() => setTool('draw')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  tool === 'draw' ? 'bg-[#2563EB] text-white' : 'bg-white border border-slate-300 text-[#1F3864]'
                }`}
              >
                <Square className="w-3.5 h-3.5" /> Gambar Ruangan (R)
              </button>
              <button
                type="button"
                onClick={handleAutoDetectOcr}
                disabled={ocrLoading}
                className="px-2.5 py-1.5 rounded-lg bg-[#EAF4EE] border border-[#226646]/40 hover:bg-[#d5ebd9] text-[#226646] disabled:opacity-60 text-xs font-bold flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" /> {ocrLoading ? ocrStatus || 'Memindai...' : 'Deteksi Otomatis'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedRoom || lockedIds[selectedRoom.id]) return;
                  const next = rooms.filter((r) => r.id !== selectedRoom.id);
                  commitRooms(next);
                  setSelectedRoomId(next[0]?.id ?? '');
                }}
                disabled={!selectedRoom || Boolean(lockedIds[selectedRoom.id])}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-[#FDF1F0] text-[#C04842] disabled:opacity-40 text-xs font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <label className="flex items-center gap-1 cursor-pointer font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={snapEnabled}
                  onChange={(e) => setSnapEnabled(e.target.checked)}
                  className="accent-[#1F3864]"
                />
                Snap 16px
              </label>
              <div className="flex items-center gap-1 text-slate-600">
                <span>Opasitas:</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={bgOpacity}
                  onChange={(e) => setBgOpacity(Number(e.target.value))}
                  className="w-16 accent-[#1F3864]"
                />
              </div>
              <button
                type="button"
                onClick={undo}
                disabled={histIdx <= 0}
                className="p-1.5 rounded-lg bg-white border border-slate-300 disabled:opacity-40"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5 text-[#1F3864]" />
              </button>
              <button
                type="button"
                onClick={redo}
                disabled={histIdx >= history.length - 1}
                className="p-1.5 rounded-lg bg-white border border-slate-300 disabled:opacity-40"
                title="Redo (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5 text-[#1F3864]" />
              </button>
            </div>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 370 270"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`w-full h-auto bg-white border-2 border-[#1F3864] rounded-xl select-none ${
              tool === 'draw' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          >
            {blueprintUrl && (
              <image
                href={blueprintUrl}
                x="0"
                y="0"
                width="370"
                height="270"
                preserveAspectRatio="xMidYMid meet"
                opacity={bgOpacity}
              />
            )}

            {rooms.map((r) => {
              if (hiddenIds[r.id]) return null;
              const active = r.id === selectedRoomId;
              const locked = Boolean(lockedIds[r.id]);
              return (
                <g key={r.id}>
                  <rect
                    x={r.x}
                    y={r.y}
                    width={r.width}
                    height={r.height}
                    rx={2}
                    fill={active ? 'rgba(37, 99, 235, 0.24)' : 'rgba(37, 99, 235, 0.14)'}
                    stroke={active ? '#1D4ED8' : '#2563EB'}
                    strokeWidth={active ? 2 : 1.2}
                    className={tool === 'select' && !locked ? 'cursor-move' : 'cursor-default'}
                    onPointerDown={(e) => {
                      if (tool !== 'select') return;
                      e.stopPropagation();
                      setSelectedRoomId(r.id);
                      if (!locked) {
                        const pt = getSvgCoords(e.clientX, e.clientY);
                        setDragState({ type: 'move', roomId: r.id, startX: pt.x, startY: pt.y, orig: { ...r } });
                      }
                    }}
                  />
                  <text
                    x={r.x + r.width / 2}
                    y={r.y + r.height / 2 - 2}
                    textAnchor="middle"
                    fontSize={Math.max(6, Math.min(10, r.width / 7))}
                    fontWeight="bold"
                    fill="#1E3A8A"
                    className="pointer-events-none"
                  >
                    {r.code}
                  </text>
                  {r.height >= 28 && (
                    <text
                      x={r.x + r.width / 2}
                      y={r.y + r.height / 2 + 8}
                      textAnchor="middle"
                      fontSize={Math.max(5.5, Math.min(8, r.width / 9))}
                      fill="#1E40AF"
                      className="pointer-events-none"
                    >
                      {r.name.slice(0, 14)}
                    </text>
                  )}
                  {active && !locked && (
                    <>
                      <text
                        x={r.x + r.width / 2}
                        y={Math.max(8, r.y - 3)}
                        textAnchor="middle"
                        fontSize="6.5"
                        fill="#1D4ED8"
                        fontWeight="bold"
                        className="pointer-events-none"
                      >
                        {Math.round(r.width)} × {Math.round(r.height)}
                      </text>
                      <rect
                        x={r.x + r.width - 6}
                        y={r.y + r.height - 6}
                        width={8}
                        height={8}
                        rx={1.5}
                        fill="#1D4ED8"
                        stroke="#FFFFFF"
                        strokeWidth={1.2}
                        className="cursor-nwse-resize"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const pt = getSvgCoords(e.clientX, e.clientY);
                          setDragState({ type: 'resize', roomId: r.id, startX: pt.x, startY: pt.y, orig: { ...r } });
                        }}
                      />
                    </>
                  )}
                </g>
              );
            })}

            {/* Live drawing preview */}
            {tool === 'draw' && drawStart && drawCurr && (
              <g className="pointer-events-none">
                <rect
                  x={Math.min(drawStart.x, drawCurr.x)}
                  y={Math.min(drawStart.y, drawCurr.y)}
                  width={Math.abs(drawCurr.x - drawStart.x)}
                  height={Math.abs(drawCurr.y - drawStart.y)}
                  fill="rgba(37, 99, 235, 0.22)"
                  stroke="#1D4ED8"
                  strokeWidth={1.5}
                  strokeDasharray="4 2"
                />
                <text
                  x={Math.min(drawStart.x, drawCurr.x) + Math.abs(drawCurr.x - drawStart.x) / 2}
                  y={Math.max(8, Math.min(drawStart.y, drawCurr.y) - 3)}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="bold"
                  fill="#1D4ED8"
                >
                  {Math.round(Math.abs(drawCurr.x - drawStart.x))} × {Math.round(Math.abs(drawCurr.y - drawStart.y))}
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Right Panel: Properti & Layers Tabs (Canva-style) */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg text-xs font-bold">
            <button
              onClick={() => setRightTab('props')}
              className={`py-1.5 rounded-md flex items-center justify-center gap-1 ${
                rightTab === 'props' ? 'bg-white text-[#1F3864] shadow-sm' : 'text-slate-500'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" /> Properti
            </button>
            <button
              onClick={() => setRightTab('layers')}
              className={`py-1.5 rounded-md flex items-center justify-center gap-1 ${
                rightTab === 'layers' ? 'bg-white text-[#1F3864] shadow-sm' : 'text-slate-500'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Layers ({rooms.length})
            </button>
          </div>

          {rightTab === 'props' ? (
            selectedRoom ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Label Nama Ruangan</label>
                  <input
                    ref={nameInputRef}
                    value={selectedRoom.name}
                    onChange={(e) => updateSelectedProp({ name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kode Unik Ruangan</label>
                  <input
                    value={selectedRoom.code}
                    onChange={(e) => updateSelectedProp({ code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">X</label>
                    <input
                      type="number"
                      value={Math.round(selectedRoom.x)}
                      onChange={(e) => updateSelectedProp({ x: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Y</label>
                    <input
                      type="number"
                      value={Math.round(selectedRoom.y)}
                      onChange={(e) => updateSelectedProp({ y: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Width</label>
                    <input
                      type="number"
                      value={Math.round(selectedRoom.width)}
                      onChange={(e) => updateSelectedProp({ width: Math.max(16, Number(e.target.value)) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Height</label>
                    <input
                      type="number"
                      value={Math.round(selectedRoom.height)}
                      onChange={(e) => updateSelectedProp({ height: Math.max(16, Number(e.target.value)) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="font-semibold text-slate-600">Urutan Layer (Arrange)</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button onClick={() => moveLayer(selectedRoom.id, 'front')} className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold">
                      Paling Depan
                    </button>
                    <button onClick={() => moveLayer(selectedRoom.id, 'back')} className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold">
                      Paling Belakang
                    </button>
                    <button onClick={() => moveLayer(selectedRoom.id, 'forward')} className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold flex items-center justify-center gap-1">
                      <ArrowUp className="w-3 h-3" /> Maju
                    </button>
                    <button onClick={() => moveLayer(selectedRoom.id, 'backward')} className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold flex items-center justify-center gap-1">
                      <ArrowDown className="w-3 h-3" /> Mundur
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 py-6 text-center">
                Klik <strong>Gambar Ruangan (R)</strong> lalu tarik kotak di atas denah.
              </div>
            )
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex gap-1.5">
                <button
                  onClick={() => setLayerFilter('all')}
                  className={`flex-1 py-1.5 rounded-lg border font-bold ${
                    layerFilter === 'all' ? 'bg-[#E8EFF8] border-[#1F3864] text-[#1F3864]' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Semua ({rooms.length})
                </button>
                <button
                  onClick={() => setLayerFilter('overlap')}
                  className={`flex-1 py-1.5 rounded-lg border font-bold ${
                    layerFilter === 'overlap' ? 'bg-[#FDF1F0] border-[#C04842] text-[#C04842]' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Tumpang Tindih ({overlappingIds.size})
                </button>
              </div>
              <div className="space-y-1.5 max-h-72 overflow-y-auto">
                {displayedLayers.length === 0 ? (
                  <div className="text-center text-slate-400 py-6">Tidak ada layer.</div>
                ) : (
                  displayedLayers.map((r) => (
                    <div
                      key={r.id}
                      draggable
                      onDragStart={() => setDragLayerId(r.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverLayerId(r.id);
                      }}
                      onDragLeave={() => setDragOverLayerId(null)}
                      onDrop={() => handleLayerDrop(r.id)}
                      onClick={() => setSelectedRoomId(r.id)}
                      className={`p-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        dragOverLayerId === r.id ? 'border-t-2 border-t-[#1D4ED8]' : ''
                      } ${
                        r.id === selectedRoomId
                          ? 'bg-[#E8EFF8] border-[#1F3864]'
                          : 'bg-[#F8FAFC] border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-[#1F3864] truncate">
                            {r.code} — {r.name}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {Math.round(r.width)}×{Math.round(r.height)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setHiddenIds((p) => ({ ...p, [r.id]: !p[r.id] }))}
                          className="p-1 rounded hover:bg-white"
                          title="Sembunyikan/Tampilkan"
                        >
                          {hiddenIds[r.id] ? <EyeOff className="w-3.5 h-3.5 text-slate-400" /> : <Eye className="w-3.5 h-3.5 text-slate-600" />}
                        </button>
                        <button
                          onClick={() => setLockedIds((p) => ({ ...p, [r.id]: !p[r.id] }))}
                          className="p-1 rounded hover:bg-white"
                          title="Kunci/Buka"
                        >
                          {lockedIds[r.id] ? <Lock className="w-3.5 h-3.5 text-[#D9A030]" /> : <Unlock className="w-3.5 h-3.5 text-slate-500" />}
                        </button>
                        <button
                          onClick={() => {
                            const next = rooms.filter((x) => x.id !== r.id);
                            commitRooms(next);
                            if (selectedRoomId === r.id) setSelectedRoomId(next[0]?.id ?? '');
                          }}
                          className="p-1 rounded hover:bg-white text-[#C04842]"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </DesktopShell>
  );
};
