import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Building2, CheckCircle2, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';
import { vectorizeFloorplanToBlueprint } from '../../lib/floorplanVectorizer';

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

// ADG-02: Unggah Denah & Analisis AI (Simulasi progress bar AI Vision)
export const AdgUploadAiPage: React.FC = () => {
  const navigate = useNavigate();
  const [fileName, setFileName] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [fileError, setFileError] = useState<string>('');
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setFileError('Ukuran file maksimal 10 MB.');
      return;
    }
    setFileName(file.name);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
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

  const startAnalyze = () => {
    setRunning(true);
    setProgress(15);
    const steps = [35, 62, 84, 100];
    steps.forEach((val, idx) => {
      setTimeout(() => {
        setProgress(val);
        if (val === 100) setRunning(false);
      }, (idx + 1) * 450);
    });
  };

  return (
    <DesktopShell
      section="building"
      title="Unggah Denah & Analisis AI"
      subtitle="Unggah JPG/PNG/PDF untuk simulasi deteksi poligon ruangan AI Vision (ADG-02)"
    >
      <div className="max-w-2xl bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-3 bg-[#F6F6F6]">
          <Upload className="w-10 h-10 mx-auto text-[#1F3864]" />
          <div className="font-bold text-sm text-[#1F3864]">Pilih File Denah (JPG / PNG / PDF, maks. 10 MB)</div>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={handleFileChange}
            className="text-xs mx-auto"
          />
          {fileError && <div className="text-xs text-[#C04842] font-semibold">{fileError}</div>}
          {fileName && <div className="text-xs text-[#226646] font-semibold">File terpilih: {fileName}</div>}
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Pratinjau denah"
              className="max-h-56 mx-auto rounded-xl border border-slate-200 object-contain bg-white"
            />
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
                  <CheckCircle2 className="w-4 h-4" /> 4 poligon ruangan berhasil terdeteksi!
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

// ADG-03: Editor Denah Hasil AI
export const AdgEditorPage: React.FC = () => {
  const { id } = useParams();
  const { buildings } = useHyperview();
  const floor = buildings.flatMap((b) => b.floors).find((f) => f.id === id) ?? buildings[0].floors[0];
  const [selectedRoomId, setSelectedRoomId] = useState(floor.rooms[0]?.id ?? '');
  const [roomLabels, setRoomLabels] = useState<Record<string, string>>(
    Object.fromEntries(floor.rooms.map((r) => [r.id, r.name]))
  );
  const blueprintUrl =
    typeof window !== 'undefined'
      ? localStorage.getItem(`hyperview_floorplan_image_${floor.id}`) ||
        localStorage.getItem('hyperview_floorplan_image_f-a1')
      : null;

  return (
    <DesktopShell
      section="building"
      title={`Editor Denah 2D Hasil AI — ${floor.name}`}
      subtitle="Rancangan vektor 2D CAD hasil konversi otomatis sistem Hyperview dari gambar denah (ADG-03)"
      actions={
        <Link
          to={`/dashboard/building/assets/${floor.id}`}
          className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold"
        >
          Lanjut Penempatan Aset →
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-semibold text-[#1F3864]">
              Mode: {blueprintUrl ? '2D CAD Blueprint Hasil Olahan AI Vision' : '2D Architectural Vector Default'}
            </span>
            <span>Skala 1:100 · Grid 16px</span>
          </div>
          <svg viewBox="0 0 370 270" className="w-full h-auto bg-[#F8FAFC] border-2 border-[#1F3864] rounded-xl">
            <defs>
              <pattern id="cadGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="370" height="270" fill="url(#cadGrid)" />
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
                {floor.rooms.map((r) => {
                  const active = r.id === selectedRoomId;
                  return (
                    <g key={r.id} onClick={() => setSelectedRoomId(r.id)} className="cursor-pointer">
                      <rect
                        x={r.x}
                        y={r.y}
                        width={r.width}
                        height={r.height}
                        rx={2}
                        fill={active ? '#DCE8F8' : '#FFFFFF'}
                        stroke="#1F3864"
                        strokeWidth={active ? 3 : 2}
                      />
                      <line x1={r.x + 12} y1={r.y + r.height} x2={r.x + 28} y2={r.y + r.height} stroke="#FFFFFF" strokeWidth="3.5" />
                      <path
                        d={`M ${r.x + 12} ${r.y + r.height} A 16 16 0 0 0 ${r.x + 28} ${r.y + r.height - 16}`}
                        fill="none"
                        stroke="#2E5597"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                      <text x={r.x + r.width / 2} y={r.y + r.height / 2 - 4} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1F3864">
                        {r.code}
                      </text>
                      <text x={r.x + r.width / 2} y={r.y + r.height / 2 + 12} textAnchor="middle" fontSize="9" fill="#334155">
                        {(roomLabels[r.id] ?? r.name).slice(0, 20)}
                      </text>
                    </g>
                  );
                })}
              </>
            )}
          </svg>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="font-bold text-sm text-[#1F3864]">Properti Ruangan Terpilih</div>
          <div>
            <label className="block text-xs font-semibold mb-1">Label Nama Ruangan</label>
            <input
              value={roomLabels[selectedRoomId] ?? ''}
              onChange={(e) => setRoomLabels({ ...roomLabels, [selectedRoomId]: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="text-xs text-slate-500">
            Perubahan label disimpan pada sesi editor. Klik <strong>Lanjut Penempatan Aset</strong> untuk menaruh ikon aset/sensor.
          </div>
        </div>
      </div>
    </DesktopShell>
  );
};
