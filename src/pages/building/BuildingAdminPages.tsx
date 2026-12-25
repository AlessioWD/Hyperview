import React, { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Building2, CheckCircle2, MousePointer2, PlusSquare, Redo2, RotateCcw, Save, Sparkles, Trash2, Undo2, Upload } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';
import { Room } from '../../types/hyperview';
import { vectorizeFloorplanToBlueprint } from '../../lib/floorplanVectorizer';
import { detectRoomsFromImage } from '../../lib/roomDetector';
import { NoFloorPlanModal } from '../../components/floorplan/NoFloorPlanModal';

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
            + Unggah Denah AI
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

// ADG-02: Unggah Denah & Analisis AI (Drag & Drop + Crop Ratio Preset + AI Vision Vectorizer)
export const AdgUploadAiPage: React.FC = () => {
  const navigate = useNavigate();
  const { updateFloorRooms } = useHyperview();
  const [fileName, setFileName] = useState<string>('');
  const [fileSizeText, setFileSizeText] = useState<string>('');
  const [rawImageUrl, setRawImageUrl] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '4:3' | '16:9' | 'free'>('4:3');
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string>('');
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [detectedCount, setDetectedCount] = useState(0);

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
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          setRawImageUrl(reader.result);
          try {
            const blueprintUrl = await vectorizeFloorplanToBlueprint(reader.result);
            setPreviewUrl(blueprintUrl);
            localStorage.setItem('hyperview_floorplan_image_f-a1', blueprintUrl);
          } catch {
            setPreviewUrl(reader.result);
            try {
              localStorage.setItem('hyperview_floorplan_image_f-a1', reader.result);
            } catch {
              setFileError('Gambar terlalu besar untuk disimpan di cache browser.');
            }
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processSelectedFile(file);
  };

  const clearFile = () => {
    setFileName('');
    setFileSizeText('');
    setRawImageUrl('');
    setPreviewUrl('');
    setProgress(0);
    setFileError('');
  };

  const applyAspectCrop = async (ratio: '1:1' | '4:3' | '16:9' | 'free') => {
    setAspectRatio(ratio);
    if (!rawImageUrl) return;
    try {
      const blueprintUrl = await vectorizeFloorplanToBlueprint(rawImageUrl);
      setPreviewUrl(blueprintUrl);
      localStorage.setItem('hyperview_floorplan_image_f-a1', blueprintUrl);
    } catch {}
  };

  const startAnalyze = async () => {
    if (!fileName) {
      setFileError('Silakan unggah file denah JPG/PNG/PDF terlebih dahulu.');
      return;
    }
    setRunning(true);
    setProgress(25);
    const sourceUrl = rawImageUrl || previewUrl;
    if (sourceUrl) {
      try {
        localStorage.setItem('hyperview_floorplan_raw_f-a1', sourceUrl);
      } catch {}
      const detected = await detectRoomsFromImage(sourceUrl, 'f-a1', 140);
      setProgress(75);
      setDetectedCount(detected.length);
      if (detected.length > 0) {
        await updateFloorRooms('f-a1', detected).catch(() => {});
      }
    }
    setProgress(100);
    setRunning(false);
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
      title="Unggah Denah & Analisis AI"
      subtitle="Drag & Drop JPG/PNG/PDF, pilih rasio crop, lalu jalankan simulasi AI Vision (ADG-02)"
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
            onChange={handleFileChange}
            className="text-xs mx-auto"
          />
          {fileError && <div className="text-xs text-[#C04842] font-semibold">{fileError}</div>}
          {fileName && (
            <div className="flex items-center justify-center gap-2 text-xs text-[#226646] font-semibold">
              <span>{fileName} ({fileSizeText})</span>
              <button
                type="button"
                onClick={clearFile}
                className="text-[#C04842] hover:underline font-bold"
              >
                Hapus
              </button>
            </div>
          )}
          {previewUrl && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-center gap-1.5 text-[11px]">
                <span className="font-semibold text-slate-600">Rasio Crop:</span>
                {(['1:1', '4:3', '16:9', 'free'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => applyAspectCrop(r)}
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
                  alt="Pratinjau denah blueprint"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          )}
        </div>

        <button
          onClick={startAnalyze}
          disabled={running}
          className="w-full py-3 bg-[#1F3864] hover:bg-[#2E5597] disabled:bg-slate-400 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          {running ? 'Menganalisis Poligon Ruangan...' : 'Jalankan Simulasi AI Vision'}
        </button>

        {progress > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Progres Deteksi AI Vision</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2E5597] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            {progress === 100 && (
              <div className="p-4 rounded-xl bg-[#EAF4EE] border border-[#226646]/30 text-xs text-[#226646] flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> {detectedCount} poligon ruangan berhasil terdeteksi dari gambar denah!
                </span>
                <button
                  onClick={() => navigate('/dashboard/building/editor/f-a1')}
                  className="px-3 py-1.5 bg-[#226646] text-white rounded-lg font-bold"
                >
                  Buka Editor Denah →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </DesktopShell>
  );
};

const GRID = 16;
const snap = (v: number) => Math.round(v / GRID) * GRID;

// ADG-03: Interactive 2D CAD Floorplan Editor (Drag, Resize, Snap-to-Grid 16px, Undo/Redo, Save Supabase)
export const AdgEditorPage: React.FC = () => {
  const { id } = useParams();
  const { buildings, updateFloorRooms } = useHyperview();
  const floor = buildings.flatMap((b) => b.floors).find((f) => f.id === id) ?? buildings[0].floors[0];
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [rooms, setRooms] = useState<Room[]>(floor.rooms);
  const [history, setHistory] = useState<Room[][]>([floor.rooms]);
  const [histIdx, setHistIdx] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(floor.rooms[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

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

  const getSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 370,
      y: ((clientY - rect.top) / rect.height) * 270,
    };
  };

  const handleAddRoom = () => {
    const idx = rooms.length + 1;
    const newRoom: Room = {
      id: `r-${Date.now()}`,
      floorId: floor.id,
      code: `R-${100 + idx}`,
      name: `Ruang Baru ${idx}`,
      x: 32,
      y: 32,
      width: 96,
      height: 64,
    };
    commitRooms([...rooms, newRoom]);
    setSelectedRoomId(newRoom.id);
  };

  const handleDeleteRoom = () => {
    if (!selectedRoomId) return;
    const next = rooms.filter((r) => r.id !== selectedRoomId);
    commitRooms(next);
    setSelectedRoomId(next[0]?.id ?? '');
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState) return;
    const { x, y } = getSvgCoords(e.clientX, e.clientY);
    const dx = x - dragState.startX;
    const dy = y - dragState.startY;
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== dragState.roomId) return r;
        if (dragState.type === 'move') {
          return {
            ...r,
            x: Math.max(0, Math.min(370 - r.width, snap(dragState.orig.x + dx))),
            y: Math.max(0, Math.min(270 - r.height, snap(dragState.orig.y + dy))),
          };
        }
        return {
          ...r,
          width: Math.max(32, Math.min(370 - r.x, snap(dragState.orig.width + dx))),
          height: Math.max(32, Math.min(270 - r.y, snap(dragState.orig.height + dy))),
        };
      })
    );
  };

  const handlePointerUp = () => {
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

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? null;

  const updateSelectedProp = (patch: Partial<Room>) => {
    if (!selectedRoom) return;
    commitRooms(rooms.map((r) => (r.id === selectedRoom.id ? { ...r, ...patch } : r)));
  };

  return (
    <DesktopShell
      section="building"
      title={`Editor Denah 2D Hasil AI — ${floor.name}`}
      subtitle="Kanvas vektor 2D CAD interaktif: drag, resize, snap-to-grid 16px (ADG-03)"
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
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          {/* CAD Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="px-2.5 py-1.5 rounded-lg bg-[#1F3864] text-white text-xs font-semibold flex items-center gap-1"
              >
                <MousePointer2 className="w-3.5 h-3.5" /> Select
              </button>
              <button
                type="button"
                onClick={handleAddRoom}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-[#E8EFF8] text-[#1F3864] text-xs font-semibold flex items-center gap-1"
              >
                <PlusSquare className="w-3.5 h-3.5" /> Tambah Ruangan
              </button>
              <button
                type="button"
                onClick={handleDeleteRoom}
                disabled={!selectedRoom}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-[#FDF1F0] text-[#C04842] disabled:opacity-40 text-xs font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={undo}
                disabled={histIdx <= 0}
                className="p-1.5 rounded-lg bg-white border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
                title="Undo"
              >
                <Undo2 className="w-4 h-4 text-[#1F3864]" />
              </button>
              <button
                type="button"
                onClick={redo}
                disabled={histIdx >= history.length - 1}
                className="p-1.5 rounded-lg bg-white border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
                title="Redo"
              >
                <Redo2 className="w-4 h-4 text-[#1F3864]" />
              </button>
              <span className="text-[11px] text-slate-500 pl-2">Grid: 16px</span>
            </div>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 370 270"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full h-auto bg-[#F8FAFC] border-2 border-[#1F3864] rounded-xl select-none"
          >
            <defs>
              <pattern id="cadGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="370" height="270" fill="url(#cadGrid)" />
            {blueprintUrl && (
              <image
                href={blueprintUrl}
                x="0"
                y="0"
                width="370"
                height="270"
                preserveAspectRatio="xMidYMid meet"
                opacity="0.45"
              />
            )}
            <rect x="4" y="4" width="362" height="262" fill="none" stroke="#1F3864" strokeWidth="3" />
            {rooms.map((r) => {
              const active = r.id === selectedRoomId;
              return (
                <g key={r.id}>
                  <rect
                    x={r.x}
                    y={r.y}
                    width={r.width}
                    height={r.height}
                    rx={2}
                    fill={active ? 'rgba(220,232,248,0.85)' : 'rgba(255,255,255,0.75)'}
                    stroke="#1F3864"
                    strokeWidth={active ? 2.5 : 1.5}
                    className="cursor-move"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedRoomId(r.id);
                      const pt = getSvgCoords(e.clientX, e.clientY);
                      setDragState({ type: 'move', roomId: r.id, startX: pt.x, startY: pt.y, orig: { ...r } });
                    }}
                  />
                  <text
                    x={r.x + r.width / 2}
                    y={r.y + r.height / 2 - 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="bold"
                    fill="#1F3864"
                    className="pointer-events-none"
                  >
                    {r.code}
                  </text>
                  <text
                    x={r.x + r.width / 2}
                    y={r.y + r.height / 2 + 10}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#334155"
                    className="pointer-events-none"
                  >
                    {r.name.slice(0, 18)}
                  </text>
                  {active && (
                    <>
                      <text
                        x={r.x + r.width / 2}
                        y={r.y - 4}
                        textAnchor="middle"
                        fontSize="7"
                        fill="#2E5597"
                        fontWeight="bold"
                        className="pointer-events-none"
                      >
                        {r.width} × {r.height}
                      </text>
                      {/* Corner resize handle */}
                      <rect
                        x={r.x + r.width - 7}
                        y={r.y + r.height - 7}
                        width={10}
                        height={10}
                        rx={2}
                        fill="#1F3864"
                        stroke="#FFFFFF"
                        strokeWidth={1.5}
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
          </svg>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="font-bold text-sm text-[#1F3864]">Properti Ruangan Terpilih</div>
          {selectedRoom ? (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Label Nama Ruangan</label>
                <input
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
                  <label className="block font-semibold mb-1">Posisi X</label>
                  <input
                    type="number"
                    value={selectedRoom.x}
                    onChange={(e) => updateSelectedProp({ x: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Posisi Y</label>
                  <input
                    type="number"
                    value={selectedRoom.y}
                    onChange={(e) => updateSelectedProp({ y: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lebar (Width)</label>
                  <input
                    type="number"
                    value={selectedRoom.width}
                    onChange={(e) => updateSelectedProp({ width: Math.max(32, Number(e.target.value)) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tinggi (Height)</label>
                  <input
                    type="number"
                    value={selectedRoom.height}
                    onChange={(e) => updateSelectedProp({ height: Math.max(32, Number(e.target.value)) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Pilih atau tambah ruangan pada kanvas.</div>
          )}
        </div>
      </div>
    </DesktopShell>
  );
};
