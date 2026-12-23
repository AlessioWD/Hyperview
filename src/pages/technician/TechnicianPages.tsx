import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Plus,
  QrCode,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { MobileShell } from '../../components/ui/MobileShell';
import {
  PriorityBadge,
  StatusBadge,
  formatDateTimeID,
  formatSlaRemaining,
} from '../../components/ui/Badges';
import { useHyperview } from '../../context/HyperviewContext';
import { SAMPLE_PHOTO_AFTER } from '../../data/mockData';
import { SparePart } from '../../types/hyperview';

// TEC-01: Daftar Tugas
export const TechTasksPage: React.FC = () => {
  const { tickets, isOffline, setOfflineMode } = useHyperview();
  const [priorityFilter, setPriorityFilter] = useState('all');

  const tasks = tickets
    .filter((t) => ['assigned', 'in_progress', 'waiting_parts'].includes(t.status))
    .filter((t) => (priorityFilter === 'all' ? true : t.priority === priorityFilter))
    .sort((a, b) => new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime());

  return (
    <MobileShell title="Daftar Tugas Teknisi" mode="technician">
      <div className="space-y-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold">
            {isOffline ? (
              <span className="flex items-center gap-1.5 text-[#9A6B12]">
                <WifiOff className="w-4 h-4" /> Offline (Simulasi)
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-[#226646]">
                <Wifi className="w-4 h-4" /> Online
              </span>
            )}
          </div>
          <button
            onClick={() => setOfflineMode(!isOffline)}
            className="min-h-[36px] px-3 rounded-lg bg-[#E8EFF8] text-[#1F3864] text-xs font-semibold"
          >
            Toggle {isOffline ? 'Online' : 'Offline'}
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['all', 'darurat', 'tinggi', 'sedang', 'rendah'].map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              className={`min-h-[36px] px-3 rounded-full text-xs font-semibold capitalize whitespace-nowrap ${
                priorityFilter === p
                  ? 'bg-[#1F3864] text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {p === 'all' ? 'Semua Prioritas' : p}
            </button>
          ))}
        </div>

        {tasks.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-500 border border-slate-200">
            Tidak ada tugas aktif saat ini.
          </div>
        ) : (
          tasks.map((t) => {
            const sla = formatSlaRemaining(t.slaDeadline);
            return (
              <Link
                key={t.id}
                to={`/tech/tasks/${t.id}`}
                className="block bg-white rounded-2xl p-4 border border-slate-200 hover:border-[#2E5597] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <PriorityBadge priority={t.priority} />
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                      sla.urgent ? 'text-[#C04842]' : 'text-slate-600'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" /> {sla.text}
                  </span>
                </div>
                <div className="font-bold text-sm text-[#1F3864]">{t.title}</div>
                <div className="text-xs text-slate-500 flex items-center justify-between">
                  <span>{t.roomName} · {t.assetQr}</span>
                  <StatusBadge status={t.status} />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </MobileShell>
  );
};

// TEC-02: Detail Tugas
export const TechTaskDetailPage: React.FC = () => {
  const { id } = useParams();
  const { tickets } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);

  if (!ticket) {
    return (
      <MobileShell title="Detail Tugas" mode="technician" showBack>
        <div className="text-center text-xs text-slate-500 py-10">Tugas tidak ditemukan.</div>
      </MobileShell>
    );
  }

  return (
    <MobileShell title={ticket.code} mode="technician" showBack backTo="/tech/tasks">
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
          <h2 className="font-bold text-base text-[#1F3864]">{ticket.title}</h2>
          <p className="text-xs text-slate-600">{ticket.description}</p>
          <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 space-y-0.5">
            <div><strong>Ruangan:</strong> {ticket.roomName}</div>
            <div><strong>Aset:</strong> {ticket.assetName}</div>
            <div><strong>Kode QR Wajib:</strong> <span className="font-mono font-bold text-[#1F3864]">{ticket.assetQr}</span></div>
          </div>
        </div>

        {ticket.revisionNote && (
          <div className="p-3 rounded-xl bg-[#FEF6E7] border border-[#D9A030]/50 text-xs text-[#9A6B12]">
            <strong>Catatan Revisi Manajer:</strong> {ticket.revisionNote}
          </div>
        )}

        {ticket.photosBefore.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs font-bold text-[#1F3864] mb-2">Foto Kerusakan</div>
            <img src={ticket.photosBefore[0]} alt="sebelum" className="w-full h-40 object-cover rounded-xl" />
          </div>
        )}

        {ticket.status === 'assigned' ? (
          <Link
            to={`/tech/tasks/${ticket.id}/verify-qr`}
            className="block w-full min-h-[48px] leading-[48px] text-center bg-[#1F3864] text-white font-bold rounded-xl"
          >
            Mulai Kerja (Verifikasi QR)
          </Link>
        ) : (
          <Link
            to={`/tech/tasks/${ticket.id}/work`}
            className="block w-full min-h-[48px] leading-[48px] text-center bg-[#2E5597] text-white font-bold rounded-xl"
          >
            Lanjutkan Pekerjaan
          </Link>
        )}
      </div>
    </MobileShell>
  );
};

// TEC-03 & TEC-04: Verifikasi QR Aset + State Galat Tidak Cocok (ATR-03)
export const TechVerifyQrPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tickets, startTicketWork } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);
  const [scanned, setScanned] = useState('');
  const [mismatch, setMismatch] = useState<string | null>(null);

  if (!ticket) return null;

  const verify = (code: string) => {
    const res = startTicketWork(ticket.id, code);
    if (!res.ok) {
      setMismatch(code || '(kosong)');
      return;
    }
    setMismatch(null);
    navigate(`/tech/tasks/${ticket.id}/work`);
  };

  return (
    <MobileShell title="Verifikasi QR Aset" mode="technician" showBack backTo={`/tech/tasks/${ticket.id}`}>
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-1">
          <div className="text-slate-500">Aset pada tiket {ticket.code}:</div>
          <div className="font-bold text-sm text-[#1F3864]">{ticket.assetName}</div>
          <div className="font-mono font-bold text-[#2E5597]">{ticket.assetQr}</div>
        </div>

        {mismatch !== null && (
          <div className="bg-[#FDF1F0] border border-[#C04842] rounded-2xl p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#C04842]">
              <AlertTriangle className="w-4 h-4" /> QR Tidak Cocok (TEC-04 / ATR-03)
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 bg-white rounded-lg border border-slate-200">
                <div className="text-slate-400">Di Tiket</div>
                <div className="font-mono font-bold text-[#1F3864]">{ticket.assetQr}</div>
              </div>
              <div className="p-2 bg-white rounded-lg border border-[#C04842]/40">
                <div className="text-slate-400">Dipindai</div>
                <div className="font-mono font-bold text-[#C04842]">{mismatch}</div>
              </div>
            </div>
            <div className="text-[#C04842]">Status tiket tetap <strong>Assigned</strong> sampai QR cocok.</div>
          </div>
        )}

        <div className="bg-[#1F3864] text-white rounded-2xl p-5 text-center space-y-2">
          <QrCode className="w-16 h-16 mx-auto text-white/90" />
          <div className="text-xs text-white/80">Pindai QR pada unit atau masukkan kode manual</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <label className="block text-xs font-bold text-[#1F3864]">Input Manual Kode Aset (Fallback)</label>
          <input
            value={scanned}
            onChange={(e) => setScanned(e.target.value)}
            placeholder={`Ketik ${ticket.assetQr}`}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm uppercase"
          />
          <button
            onClick={() => verify(scanned)}
            className="w-full min-h-[44px] bg-[#1F3864] text-white rounded-xl text-sm font-bold"
          >
            Verifikasi Kode
          </button>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => verify(ticket.assetQr)}
              className="min-h-[40px] bg-[#EAF4EE] text-[#226646] border border-[#226646]/30 rounded-xl text-xs font-semibold"
            >
              Simulasi QR Cocok
            </button>
            <button
              onClick={() => verify('HV-SALAH-999')}
              className="min-h-[40px] bg-[#FDF1F0] text-[#C04842] border border-[#C04842]/30 rounded-xl text-xs font-semibold"
            >
              Simulasi QR Salah
            </button>
          </div>
        </div>
      </div>
    </MobileShell>
  );
};

// TEC-05: Pekerjaan Berlangsung
export const TechWorkPage: React.FC = () => {
  const { id } = useParams();
  const { tickets, markWaitingParts } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);
  const [seconds, setSeconds] = useState(125);
  const [partNote, setPartNote] = useState('');

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  if (!ticket) return null;

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <MobileShell title="Pekerjaan Berlangsung" mode="technician" showBack backTo="/tech/tasks">
      <div className="space-y-4">
        <div className="bg-[#1F3864] text-white rounded-2xl p-5 text-center">
          <div className="text-xs text-white/75 flex items-center justify-center gap-1.5">
            <Wrench className="w-4 h-4" /> Status: {ticket.status === 'waiting_parts' ? 'Menunggu Suku Cadang' : 'In Progress'}
          </div>
          <div className="text-4xl font-mono font-bold mt-2 tracking-wider">00:{mm}:{ss}</div>
          <div className="text-xs text-white/70 mt-1">{ticket.assetName} · {ticket.roomName}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold text-[#1F3864]">Opsi Menunggu Suku Cadang</div>
          <input
            value={partNote}
            onChange={(e) => setPartNote(e.target.value)}
            placeholder="Mis. Menunggu kapasitor 25uF dari gudang"
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs"
          />
          <button
            onClick={() => {
              markWaitingParts(ticket.id, partNote || 'Menunggu ketersediaan suku cadang');
              alert('Status diubah menjadi Menunggu Suku Cadang.');
            }}
            className="w-full min-h-[44px] bg-[#FEF6E7] text-[#9A6B12] border border-[#D9A030]/40 rounded-xl text-xs font-bold"
          >
            Tandai Menunggu Suku Cadang
          </button>
        </div>

        <Link
          to={`/tech/tasks/${ticket.id}/evidence`}
          className="block w-full min-h-[48px] leading-[48px] text-center bg-[#226646] text-white font-bold rounded-xl"
        >
          Selesai &amp; Unggah Bukti
        </Link>
      </div>
    </MobileShell>
  );
};

// TEC-06: Bukti Perbaikan
export const TechEvidencePage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tickets, submitEvidence, isOffline } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);
  const [actionNote, setActionNote] = useState('Pembersihan unit dan pengecekan arus listrik selesai.');
  const [finalCondition, setFinalCondition] = useState('Berfungsi Normal');
  const [parts, setParts] = useState<SparePart[]>([{ name: 'Kabel / Konektor', qty: 1 }]);
  const [newPartName, setNewPartName] = useState('');

  if (!ticket) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitEvidence({
      ticketId: ticket.id,
      actionNote,
      spareParts: parts,
      finalCondition,
      photosAfter: [SAMPLE_PHOTO_AFTER],
    });
    if (res.mode === 'queued') {
      navigate('/tech/offline-queue');
    } else {
      navigate('/tech/history');
    }
  };

  return (
    <MobileShell title="Bukti Perbaikan" mode="technician" showBack backTo={`/tech/tasks/${ticket.id}/work`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {isOffline && (
          <div className="p-3 rounded-xl bg-[#FEF6E7] border border-[#D9A030] text-xs text-[#9A6B12]">
            Anda sedang <strong>Offline</strong>. Bukti akan disimpan ke antrean lokal (<strong>TEC-07</strong>) dan bisa disinkronkan saat koneksi kembali.
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold text-[#1F3864]">Foto Sesudah Perbaikan</div>
          <div className="relative rounded-xl overflow-hidden border border-slate-200">
            <img src={SAMPLE_PHOTO_AFTER} alt="sesudah" className="w-full h-36 object-cover" />
            <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded flex items-center gap-1">
              <Camera className="w-3 h-3" /> Foto Terlampir
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">Catatan Tindakan *</label>
            <textarea
              rows={3}
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 text-xs"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Daftar Suku Cadang</label>
            <div className="space-y-1.5 mb-2">
              {parts.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-[#F6F6F6] px-3 py-2 rounded-lg">
                  <span>{p.name} (×{p.qty})</span>
                  <button
                    type="button"
                    onClick={() => setParts(parts.filter((_, i) => i !== idx))}
                    className="text-[#C04842] font-bold"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newPartName}
                onChange={(e) => setNewPartName(e.target.value)}
                placeholder="Nama suku cadang"
                className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newPartName.trim()) return;
                  setParts([...parts, { name: newPartName.trim(), qty: 1 }]);
                  setNewPartName('');
                }}
                className="min-h-[40px] px-3 rounded-xl bg-[#E8EFF8] text-[#1F3864] text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Kondisi Akhir Aset</label>
            <select
              value={finalCondition}
              onChange={(e) => setFinalCondition(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option>Berfungsi Normal</option>
              <option>Berfungsi Dengan Catatan</option>
              <option>Perlu Penggantian Unit</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] bg-[#226646] text-white font-bold rounded-xl"
        >
          {isOffline ? 'Simpan ke Antrean Offline' : 'Kirim Bukti & Tandai Resolved'}
        </button>
      </form>
    </MobileShell>
  );
};

// TEC-09: Riwayat Tugas
export const TechHistoryPage: React.FC = () => {
  const { tickets } = useHyperview();
  const done = tickets.filter((t) => ['resolved', 'closed'].includes(t.status));

  return (
    <MobileShell title="Riwayat Tugas" mode="technician">
      <div className="space-y-3">
        {done.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-500">
            Belum ada riwayat pekerjaan selesai.
          </div>
        ) : (
          done.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-slate-500">{t.code}</span>
                <StatusBadge status={t.status} />
              </div>
              <div className="font-bold text-sm text-[#1F3864]">{t.title}</div>
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#226646]" />
                {t.finalCondition ?? 'Selesai'} · {formatDateTimeID(t.updatedAt)}
              </div>
            </div>
          ))
        )}
      </div>
    </MobileShell>
  );
};
