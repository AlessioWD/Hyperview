import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Camera,
  CheckCircle2,
  Map,
  QrCode,
  Search,
  Star,
} from 'lucide-react';
import { MobileShell } from '../../components/ui/MobileShell';
import { CameraQrScanner } from '../../components/qr/CameraQrScanner';
import { extractAssetCode } from '../../lib/qrHelper';
import { PriorityBadge, StatusBadge, formatDateTimeID } from '../../components/ui/Badges';
import { useHyperview } from '../../context/HyperviewContext';
import { SAMPLE_PHOTO_BEFORE } from '../../data/mockData';
import { TicketCategory, TicketStatus } from '../../types/hyperview';

// OCC-04: Beranda Penghuni
export const OccHomePage: React.FC = () => {
  const { tickets, currentUser, notifications } = useHyperview();
  const activeTickets = tickets.filter((t) => !['closed', 'rejected'].includes(t.status));
  const unread = notifications.filter((n) => n.role === 'penghuni' && !n.read).length;

  return (
    <MobileShell title="Beranda Penghuni" mode="occupant">
      <div className="space-y-4">
        <div className="bg-[#1F3864] text-white rounded-2xl p-4">
          <div className="text-xs text-white/75">Selamat datang,</div>
          <div className="text-lg font-bold">{currentUser?.name ?? 'Nadia Kusuma'}</div>
          <div className="text-xs text-white/75 mt-1">
            {activeTickets.length} tiket aktif · {unread} notifikasi belum dibaca
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/app/floorplan"
            className="min-h-[88px] bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between hover:border-[#2E5597]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#E8EFF8] text-[#1F3864] flex items-center justify-center">
              <Map className="w-5 h-5" />
            </div>
            <div className="font-bold text-sm text-[#1F3864] mt-2">Pilih Ruangan</div>
          </Link>
          <Link
            to="/app/scan-qr"
            className="min-h-[88px] bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between hover:border-[#2E5597]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#226646] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="font-bold text-sm text-[#1F3864] mt-2">Scan QR Aset</div>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm text-[#1F3864]">Tiket Terbaru Saya</h2>
            <Link to="/app/tickets" className="text-xs font-semibold text-[#2E5597]">
              Lihat semua
            </Link>
          </div>
          <div className="space-y-2.5">
            {tickets.slice(0, 3).map((t) => (
              <Link
                key={t.id}
                to={`/app/tickets/${t.id}`}
                className="block p-3 rounded-xl bg-[#F6F6F6] hover:bg-[#E8EFF8] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-slate-600">{t.code}</span>
                  <StatusBadge status={t.status} />
                </div>
                <div className="text-sm font-semibold text-[#262626] mt-1 line-clamp-1">{t.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{t.roomName} · {t.assetQr}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </MobileShell>
  );
};

// OCC-05: Denah Digital & Pilih Ruangan
export const OccFloorplanPage: React.FC = () => {
  const { buildings, assets } = useHyperview();
  const navigate = useNavigate();
  const [buildingId, setBuildingId] = useState(buildings[0].id);
  const building = buildings.find((b) => b.id === buildingId) ?? buildings[0];
  const [floorId, setFloorId] = useState(building.floors[0].id);
  const floor = building.floors.find((f) => f.id === floorId) ?? building.floors[0];
  const [selectedRoomId, setSelectedRoomId] = useState<string>(floor.rooms[0]?.id ?? '');

  const roomAssets = assets.filter((a) => a.roomId === selectedRoomId);
  const selectedRoom = floor.rooms.find((r) => r.id === selectedRoomId);

  return (
    <MobileShell title="Denah Digital" mode="occupant" showBack backTo="/app/home">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <select
            value={buildingId}
            onChange={(e) => {
              const nb = buildings.find((b) => b.id === e.target.value) ?? buildings[0];
              setBuildingId(nb.id);
              setFloorId(nb.floors[0].id);
              setSelectedRoomId(nb.floors[0].rooms[0]?.id ?? '');
            }}
            className="min-h-[44px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium"
          >
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <select
            value={floorId}
            onChange={(e) => {
              setFloorId(e.target.value);
              const nf = building.floors.find((f) => f.id === e.target.value);
              setSelectedRoomId(nf?.rooms[0]?.id ?? '');
            }}
            className="min-h-[44px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium"
          >
            {building.floors.map((f) => (
              <option key={f.id} value={f.id}>{f.name} ({f.version})</option>
            ))}
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-3">
          <div className="text-[11px] text-slate-500 mb-2">
            {(() => {
              const pub =
                typeof window !== 'undefined'
                  ? localStorage.getItem(`hyperview_published_floorplan_image_${floor.id}`) ||
                    localStorage.getItem('hyperview_published_floorplan_image') ||
                    localStorage.getItem(`hyperview_floorplan_image_${floor.id}`)
                  : null;
              return pub
                ? 'Denah terbaru hasil publikasi Admin Gedung — ketuk area ruangan:'
                : 'Ketuk ruangan pada denah SVG di bawah:';
            })()}
          </div>
          <svg viewBox="0 0 370 270" className="w-full h-auto border border-slate-200 rounded-xl bg-white">
            {(() => {
              const pub =
                typeof window !== 'undefined'
                  ? localStorage.getItem(`hyperview_published_floorplan_image_${floor.id}`) ||
                    localStorage.getItem('hyperview_published_floorplan_image') ||
                    localStorage.getItem(`hyperview_floorplan_image_${floor.id}`)
                  : null;
              return (
                <>
                  {pub && (
                    <image
                      href={pub}
                      x="0"
                      y="0"
                      width="370"
                      height="270"
                      preserveAspectRatio="xMidYMid meet"
                      opacity="1"
                    />
                  )}
                  {floor.rooms.map((r) => {
                    const isSelected = r.id === selectedRoomId;
                    return (
                      <g key={r.id} onClick={() => setSelectedRoomId(r.id)} className="cursor-pointer">
                        <rect
                          x={r.x}
                          y={r.y}
                          width={r.width}
                          height={r.height}
                          rx={8}
                          fill={pub ? (isSelected ? 'rgba(31,56,100,0.14)' : 'transparent') : (isSelected ? '#DCE8F8' : r.color ?? '#F6F6F6')}
                          stroke={isSelected ? '#1F3864' : pub ? 'rgba(31,56,100,0.35)' : '#94A3B8'}
                          strokeWidth={isSelected ? 2.5 : 1.2}
                          strokeDasharray={pub ? '4 2' : undefined}
                        />
                        {!pub && (
                          <>
                            <text
                              x={r.x + r.width / 2}
                              y={r.y + r.height / 2 - 4}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight="bold"
                              fill="#1F3864"
                            >
                              {r.code}
                            </text>
                            <text
                              x={r.x + r.width / 2}
                              y={r.y + r.height / 2 + 12}
                              textAnchor="middle"
                              fontSize="9"
                              fill="#475569"
                            >
                              {r.name.slice(0, 18)}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}
                </>
              );
            })()}
          </svg>
        </div>

        {selectedRoom && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <div className="font-bold text-sm text-[#1F3864]">{selectedRoom.name}</div>
            <div className="text-xs text-slate-500">Pilih aset untuk dilaporkan kerusakannya:</div>
            {roomAssets.length === 0 ? (
              <button
                onClick={() => navigate(`/app/report/new?roomId=${selectedRoom.id}`)}
                className="w-full min-h-[44px] bg-[#1F3864] text-white rounded-xl text-xs font-semibold"
              >
                Buat Laporan di Ruangan Ini
              </button>
            ) : (
              roomAssets.map((a) => (
                <button
                  key={a.id}
                  onClick={() => navigate(`/app/report/new?assetQr=${a.qrCode}`)}
                  className="w-full min-h-[48px] text-left p-3 rounded-xl bg-[#F6F6F6] hover:bg-[#E8EFF8] border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-[#1F3864]">{a.name}</div>
                    <div className="text-[11px] font-mono text-slate-500">{a.qrCode} · {a.category}</div>
                  </div>
                  <span className="text-xs font-semibold text-[#2E5597]">Lapor →</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </MobileShell>
  );
};

// OCC-06: Scan QR Aset + Fallback Input Manual (URL-safe extraction)
export const OccScanQrPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { assets, findAssetByQr } = useHyperview();
  const [manualCode, setManualCode] = useState(params.get('code') ?? '');
  const [error, setError] = useState('');

  const handleSubmit = (rawInput: string) => {
    setError('');
    const extracted = extractAssetCode(rawInput);
    if (!extracted) {
      setError('Masukkan kode QR aset atau pindai melalui kamera.');
      return;
    }
    const found = findAssetByQr(extracted);
    if (!found) {
      setError(`Kode aset "${extracted}" tidak ditemukan. Coba: HV-AC-A101, HV-PRJ-A101, atau HV-SRV-A103.`);
      return;
    }
    navigate(`/app/report/new?assetQr=${found.qrCode}`);
  };

  return (
    <MobileShell title="Scan QR Aset" mode="occupant" showBack backTo="/app/home">
      <div className="space-y-4">
        <CameraQrScanner
          title="Kamera Pemindai QR Aset"
          onScan={(code) => handleSubmit(code)}
        />

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="font-bold text-sm text-[#1F3864]">Input Kode Aset Manual (Fallback)</div>
          {error && (
            <div className="p-2.5 rounded-lg bg-[#FDF1F0] text-[#C04842] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex gap-2">
            <input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Contoh: HV-AC-A101"
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm uppercase"
            />
            <button
              onClick={() => handleSubmit(manualCode)}
              className="min-h-[44px] px-4 rounded-xl bg-[#1F3864] text-white text-sm font-semibold"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold text-slate-600">Simulasi Cepat Hasil Scan QR:</div>
          <div className="grid grid-cols-1 gap-2">
            {assets.slice(0, 4).map((a) => (
              <button
                key={a.id}
                onClick={() => handleSubmit(a.qrCode)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F6F6] hover:bg-[#E8EFF8] text-left flex items-center justify-between text-xs"
              >
                <span className="font-semibold text-[#1F3864]">{a.name}</span>
                <span className="font-mono text-slate-500">{a.qrCode}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </MobileShell>
  );
};

// OCC-07 & OCC-08: Formulir Laporan Kerusakan + Validasi Error State (ATR-02)
export const OccReportNewPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { assets, buildings, createTicket } = useHyperview();

  const qrParam = params.get('assetQr');
  const roomParam = params.get('roomId');
  const initialAsset =
    assets.find((a) => a.qrCode === qrParam) ??
    assets.find((a) => a.roomId === roomParam) ??
    assets[0];

  const [assetId, setAssetId] = useState(initialAsset.id);
  const asset = assets.find((a) => a.id === assetId) ?? assets[0];
  const building = buildings.find((b) => b.id === asset.buildingId) ?? buildings[0];
  const floor = building.floors.find((f) => f.id === asset.floorId) ?? building.floors[0];

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TicketCategory>(asset.category);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([SAMPLE_PHOTO_BEFORE]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 5) nextErrors.title = 'Judul singkat minimal 5 karakter.';
    if (description.trim().length < 20)
      nextErrors.description = `Deskripsi wajib minimal 20 karakter (ATR-02). Saat ini: ${description.trim().length} karakter.`;
    if (photos.length < 1 || photos.length > 3)
      nextErrors.photos = 'Unggah 1 hingga 3 foto bukti kerusakan (ATR-02).';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const ticket = createTicket({
      title: title.trim(),
      description: description.trim(),
      category,
      buildingName: building.name,
      floorName: floor.name,
      roomId: asset.roomId,
      roomName: asset.roomName,
      assetId: asset.id,
      assetQr: asset.qrCode,
      assetName: asset.name,
      photosBefore: photos,
    });
    navigate(`/app/report/success/${ticket.code}?id=${ticket.id}`);
  };

  return (
    <MobileShell title="Laporan Kerusakan" mode="occupant" showBack backTo="/app/home">
      <form onSubmit={handleSubmit} className="space-y-4">
        {Object.keys(errors).length > 0 && (
          <div className="p-3 rounded-xl bg-[#FDF1F0] border border-[#C04842]/40 text-[#C04842] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Mohon perbaiki kolom yang ditandai merah sebelum mengirim laporan (OCC-08).</span>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="text-[11px] font-bold uppercase text-slate-400">Lokasi &amp; Aset Terpilih</div>
          <select
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
          >
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.qrCode}) — {a.roomName}
              </option>
            ))}
          </select>
          <div className="text-xs text-slate-500">
            {building.name} · {floor.name} · {asset.roomName}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Judul Kerusakan *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Mis. AC menetes di baris depan"
              className={`w-full min-h-[44px] px-3 rounded-xl border text-sm ${
                errors.title ? 'border-[#C04842]' : 'border-slate-300'
              }`}
            />
            {errors.title && <p className="text-[11px] text-[#C04842] mt-1">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Kategori *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TicketCategory)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {(['HVAC / AC', 'Kelistrikan', 'Plumbing / Air', 'Lift / Akses', 'Struktur / Sipil', 'Jaringan / IT', 'Lainnya'] as TicketCategory[]).map(
                (c) => (
                  <option key={c} value={c}>{c}</option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Deskripsi (minimal 20 karakter) *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi kerusakan, sejak kapan terjadi, dan dampaknya..."
              className={`w-full p-3 rounded-xl border text-sm ${
                errors.description ? 'border-[#C04842]' : 'border-slate-300'
              }`}
            />
            <div className="flex justify-between text-[11px] mt-1">
              <span className={errors.description ? 'text-[#C04842]' : 'text-slate-400'}>
                {errors.description || 'Memenuhi aturan ATR-02'}
              </span>
              <span className="font-mono text-slate-500">{description.trim().length}/20</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Foto Bukti (1–3 foto) *</label>
            <div className="flex gap-2 flex-wrap">
              {photos.map((p, idx) => (
                <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200">
                  <img src={p} alt="bukti" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos(photos.filter((_, i) => i !== idx))}
                    className="absolute top-0.5 right-0.5 bg-[#C04842] text-white text-[10px] w-5 h-5 rounded-full"
                    aria-label="Hapus foto"
                  >
                    ×
                  </button>
                </div>
              ))}
              {photos.length < 3 && (
                <>
                  <label className="w-20 h-20 rounded-xl border-2 border-dashed border-[#1F3864] bg-[#E8EFF8]/50 flex flex-col items-center justify-center text-[#1F3864] text-[10px] font-semibold cursor-pointer hover:bg-[#E8EFF8]">
                    <Camera className="w-5 h-5 mb-0.5" />
                    Kamera
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setPhotos((prev) => [...prev, reader.result as string].slice(0, 3));
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <label className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-600 text-[10px] font-semibold cursor-pointer hover:bg-slate-50">
                    <span className="text-base leading-none mb-0.5">+</span>
                    Galeri
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []).slice(0, 3 - photos.length);
                        files.forEach((file) => {
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setPhotos((prev) => [...prev, reader.result as string].slice(0, 3));
                            }
                          };
                          reader.readAsDataURL(file);
                        });
                        e.target.value = '';
                      }}
                    />
                  </label>
                </>
              )}
            </div>
            {errors.photos && <p className="text-[11px] text-[#C04842] mt-1">{errors.photos}</p>}
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] bg-[#1F3864] hover:bg-[#2E5597] text-white font-bold rounded-xl"
        >
          Kirim Laporan
        </button>
      </form>
    </MobileShell>
  );
};

// OCC-09: Laporan Terkirim
export const OccReportSuccessPage: React.FC = () => {
  const { code } = useParams();
  const [params] = useSearchParams();
  const id = params.get('id');

  return (
    <MobileShell title="Laporan Terkirim" mode="occupant">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4 mt-8">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#EAF4EE] text-[#226646] flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-lg font-bold text-[#1F3864]">Laporan Berhasil Dikirim!</h2>
        <p className="text-xs text-slate-600">
          Simpan nomor tiket unik Anda untuk memantau proses validasi hingga perbaikan selesai.
        </p>
        <div className="p-3 rounded-xl bg-[#F6F6F6] border border-slate-200 font-mono text-base font-bold text-[#1F3864]">
          {code}
        </div>
        <div className="space-y-2 pt-2">
          <Link
            to={id ? `/app/tickets/${id}` : '/app/tickets'}
            className="block w-full min-h-[44px] leading-[44px] bg-[#1F3864] text-white rounded-xl text-sm font-semibold"
          >
            Lacak Status Tiket
          </Link>
          <Link
            to="/app/home"
            className="block w-full min-h-[44px] leading-[44px] bg-[#F6F6F6] text-[#1F3864] rounded-xl text-sm font-semibold"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </MobileShell>
  );
};

// OCC-10: Daftar Laporan Saya
export const OccTicketsPage: React.FC = () => {
  const { tickets } = useHyperview();
  const [filter, setFilter] = useState<'all' | TicketStatus>('all');
  const filters: Array<{ key: 'all' | TicketStatus; label: string }> = [
    { key: 'all', label: 'Semua' },
    { key: 'reported', label: 'Reported' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'resolved', label: 'Resolved' },
    { key: 'closed', label: 'Closed' },
    { key: 'rejected', label: 'Rejected' },
  ];

  const list = filter === 'all' ? tickets : tickets.filter((t) => t.status === filter);

  return (
    <MobileShell title="Daftar Laporan Saya" mode="occupant">
      <div className="space-y-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`min-h-[36px] px-3 rounded-full text-xs font-semibold whitespace-nowrap ${
                filter === f.key
                  ? 'bg-[#1F3864] text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-500 border border-slate-200">
            Tidak ada tiket pada filter status ini.
          </div>
        ) : (
          list.map((t) => (
            <Link
              key={t.id}
              to={`/app/tickets/${t.id}`}
              className="block bg-white rounded-2xl p-4 border border-slate-200 hover:border-[#2E5597] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-slate-600">{t.code}</span>
                <StatusBadge status={t.status} />
              </div>
              <div className="font-bold text-sm text-[#1F3864]">{t.title}</div>
              <div className="text-xs text-slate-500 flex items-center justify-between">
                <span>{t.roomName}</span>
                <PriorityBadge priority={t.priority} />
              </div>
            </Link>
          ))
        )}
      </div>
    </MobileShell>
  );
};

// OCC-11: Detail Tiket & Linimasa
export const OccTicketDetailPage: React.FC = () => {
  const { id } = useParams();
  const { tickets } = useHyperview();
  const ticket = tickets.find((t) => t.id === id) ?? tickets[0];

  if (!ticket) {
    return (
      <MobileShell title="Detail Tiket" mode="occupant" showBack>
        <div className="text-center text-sm text-slate-500 py-10">Tiket tidak ditemukan.</div>
      </MobileShell>
    );
  }

  return (
    <MobileShell title={ticket.code} mode="occupant" showBack backTo="/app/tickets">
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <h2 className="font-bold text-base text-[#1F3864]">{ticket.title}</h2>
          <p className="text-xs text-slate-600">{ticket.description}</p>
          <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            <div><strong>Ruangan:</strong> {ticket.roomName}</div>
            <div><strong>Aset:</strong> {ticket.assetName} ({ticket.assetQr})</div>
            {ticket.technicianName && <div><strong>Teknisi:</strong> {ticket.technicianName}</div>}
          </div>
        </div>

        {ticket.photosBefore.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs font-bold text-[#1F3864] mb-2">Foto Laporan</div>
            <img src={ticket.photosBefore[0]} alt="foto" className="w-full h-40 object-cover rounded-xl" />
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="text-xs font-bold text-[#1F3864]">Linimasa Status</div>
          <div className="space-y-3 border-l-2 border-[#2E5597]/30 pl-4 ml-1">
            {ticket.timeline.map((item) => (
              <div key={item.id} className="relative">
                <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-[#1F3864]" />
                <div className="text-xs font-semibold text-[#262626]">{item.title}</div>
                <div className="text-[11px] text-slate-500">
                  {item.actor} · {formatDateTimeID(item.timestamp)}
                </div>
                {item.note && <div className="text-[11px] text-slate-600 mt-0.5 italic">{item.note}</div>}
              </div>
            ))}
          </div>
        </div>

        {ticket.status === 'closed' && !ticket.rating && (
          <Link
            to={`/app/tickets/${ticket.id}/rating`}
            className="block w-full min-h-[48px] leading-[48px] text-center bg-[#D9A030] text-white font-bold rounded-xl"
          >
            ★ Beri Rating Kepuasan
          </Link>
        )}
        {ticket.rating && (
          <div className="bg-[#EAF4EE] border border-[#226646]/30 rounded-2xl p-4 text-xs text-[#226646]">
            <strong>Rating terkirim ({ticket.rating.score}/5)</strong>
            {ticket.rating.comment && <p className="mt-1">"{ticket.rating.comment}"</p>}
          </div>
        )}
      </div>
    </MobileShell>
  );
};

// OCC-12: Rating Kepuasan (ATR-09: 1x per tiket; skor 1-2 picu alert Manajer)
export const OccRatingPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tickets, rateTicket } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');

  if (!ticket) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    rateTicket(ticket.id, score, comment.trim());
    navigate(`/app/tickets/${ticket.id}`);
  };

  return (
    <MobileShell title="Rating Kepuasan" mode="occupant" showBack backTo={`/app/tickets/${ticket.id}`}>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="text-center">
          <div className="text-xs font-mono text-slate-500">{ticket.code}</div>
          <h2 className="font-bold text-base text-[#1F3864] mt-1">Seberapa puas Anda dengan penanganan?</h2>
          <div className="flex justify-center gap-2 mt-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setScore(n)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <Star
                  className={`w-8 h-8 ${n <= score ? 'fill-[#D9A030] text-[#D9A030]' : 'text-slate-300'}`}
                />
              </button>
            ))}
          </div>
          {score <= 2 && (
            <div className="mt-2 text-[11px] text-[#C04842] font-semibold">
              Skor 1–2 akan memicu peringatan otomatis ke Dashboard Manajer (ATR-09).
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Komentar (opsional)</label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tulis masukan atau apresiasi Anda..."
            className="w-full p-3 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] bg-[#1F3864] text-white font-bold rounded-xl"
        >
          Kirim Rating (Hanya 1×)
        </button>
      </form>
    </MobileShell>
  );
};

// OCC-13: Notifikasi
export const OccNotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead } = useHyperview();
  const list = notifications.filter((n) => n.role === 'penghuni' || !n.role);

  return (
    <MobileShell title="Notifikasi" mode="occupant">
      <div className="space-y-2.5">
        {list.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-500">
            Belum ada notifikasi.
          </div>
        ) : (
          list.map((n) => (
            <button
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                n.read ? 'bg-white border-slate-200' : 'bg-[#E8EFF8] border-[#2E5597]/40'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Bell className={`w-4 h-4 mt-0.5 shrink-0 ${n.read ? 'text-slate-400' : 'text-[#1F3864]'}`} />
                <div className="flex-1">
                  <div className="text-xs font-bold text-[#1F3864]">{n.title}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  <div className="text-[10px] text-slate-400 mt-1">{formatDateTimeID(n.createdAt)}</div>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </MobileShell>
  );
};
