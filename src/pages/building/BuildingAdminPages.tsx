import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Building2, CheckCircle2, Sparkles, Upload } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';

// ADG-01: Gedung, Lantai & Denah
export const AdgBuildingsPage: React.FC = () => {
  const { buildings } = useHyperview();

  return (
    <DesktopShell
      section="building"
      title="Gedung, Lantai & Denah"
      subtitle="Kelola versi denah digital dan status publikasi (ADG-01)"
      actions={
        <Link
          to="/dashboard/building/upload-ai"
          className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold hover:bg-[#2E5597]"
        >
          + Unggah Denah AI
        </Link>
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
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewUrl(reader.result);
          try {
            localStorage.setItem('hyperview_floorplan_image_f-a1', reader.result);
          } catch {
            setFileError('Gambar terlalu besar untuk disimpan di cache browser. Gunakan JPG/PNG terkompresi.');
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
  const uploadedBg =
    typeof window !== 'undefined'
      ? localStorage.getItem(`hyperview_floorplan_image_${floor.id}`) ||
        localStorage.getItem('hyperview_floorplan_image_f-a1')
      : null;
  const [showRoomOverlay, setShowRoomOverlay] = useState(!uploadedBg);

  return (
    <DesktopShell
      section="building"
      title={`Editor Denah Hasil AI — ${floor.name}`}
      subtitle="Koreksi label nama ruangan dan batas poligon sebelum penempatan aset (ADG-03)"
      actions={
        <div className="flex items-center gap-2">
          {uploadedBg && (
            <button
              onClick={() => setShowRoomOverlay((v) => !v)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                showRoomOverlay
                  ? 'bg-[#E8EFF8] border-[#1F3864] text-[#1F3864]'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {showRoomOverlay ? 'Sembunyikan Kotak Overlay' : 'Tampilkan Overlay Ruangan'}
            </button>
          )}
          <Link
            to={`/dashboard/building/assets/${floor.id}`}
            className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold"
          >
            Lanjut Penempatan Aset →
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <svg viewBox="0 0 370 270" className="w-full h-auto bg-white border border-slate-200 rounded-xl">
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
            {showRoomOverlay && floor.rooms.map((r) => {
              const active = r.id === selectedRoomId;
              return (
                <g key={r.id} onClick={() => setSelectedRoomId(r.id)} className="cursor-pointer">
                  <rect
                    x={r.x}
                    y={r.y}
                    width={r.width}
                    height={r.height}
                    rx={6}
                    fill={uploadedBg ? (active ? 'rgba(31,56,100,0.12)' : 'transparent') : (active ? '#DCE8F8' : r.color ?? '#F6F6F6')}
                    stroke={active ? '#1F3864' : '#64748B'}
                    strokeWidth={active ? 2.5 : 1.2}
                    strokeDasharray={active ? '6 3' : uploadedBg ? '4 2' : undefined}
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
