import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Star,
  XCircle,
} from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { PriorityBadge, StatusBadge, formatDateTimeID, formatSlaRemaining } from '../../components/ui/Badges';
import { useHyperview } from '../../context/HyperviewContext';
import { TicketPriority } from '../../types/hyperview';

// MGR-01: Dashboard Fasilitas
export const MgrDashboardPage: React.FC = () => {
  const { tickets, assets, notifications } = useHyperview();
  const reportedCount = tickets.filter((t) => t.status === 'reported').length;
  const activeCount = tickets.filter((t) => ['assigned', 'in_progress', 'waiting_parts'].includes(t.status)).length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved').length;
  const criticalSensors = assets.filter((a) => a.status === 'critical').length;
  const lowRatingAlerts = notifications.filter((n) => n.role === 'manajer' && n.severity === 'danger');

  return (
    <DesktopShell
      section="manager"
      title="Dashboard Fasilitas"
      subtitle="Ringkasan operasional tiket, SLA kritis, dan status sensor IoT"
      actions={
        <Link
          to="/dashboard/manager/queue"
          className="px-4 py-2 bg-[#1F3864] text-white text-sm font-semibold rounded-lg hover:bg-[#2E5597]"
        >
          Buka Antrean ({reportedCount})
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Tiket Baru (Reported)</div>
            <div className="text-3xl font-bold text-[#D9A030] mt-1">{reportedCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">Menunggu validasi Manajer</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Tiket Aktif</div>
            <div className="text-3xl font-bold text-[#2E5597] mt-1">{activeCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">Assigned / In Progress</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Menunggu Pemeriksaan</div>
            <div className="text-3xl font-bold text-[#226646] mt-1">{resolvedCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">Status Resolved siap ditutup</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Sensor Alarm Kritis</div>
            <div className="text-3xl font-bold text-[#C04842] mt-1">{criticalSensors}</div>
            <div className="text-[11px] text-slate-400 mt-1">Lihat Live Map &amp; Alarms</div>
          </div>
        </div>

        {lowRatingAlerts.length > 0 && (
          <div className="bg-[#FDF1F0] border border-[#C04842]/40 rounded-xl p-4 space-y-2">
            <div className="font-bold text-sm text-[#C04842] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Peringatan Kritis &amp; Rating Rendah (ATR-09)
            </div>
            {lowRatingAlerts.slice(0, 3).map((a) => (
              <div key={a.id} className="text-xs text-[#262626] flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200">
                <span><strong>{a.title}:</strong> {a.message}</span>
                <span className="text-[11px] text-slate-400">{formatDateTimeID(a.createdAt)}</span>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#1F3864]">Daftar Tiket Terbaru</h2>
            <Link to="/dashboard/manager/queue" className="text-xs font-semibold text-[#2E5597] hover:underline">
              Kelola semua →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-3">Kode</th>
                  <th className="py-2 pr-3">Judul &amp; Lokasi</th>
                  <th className="py-2 pr-3">Prioritas</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Rating</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F6F6F6]">
                    <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#1F3864]">{t.code}</td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[#262626]">{t.title}</div>
                      <div className="text-xs text-slate-500">{t.roomName} · {t.assetQr}</div>
                    </td>
                    <td className="py-3 pr-3"><PriorityBadge priority={t.priority} /></td>
                    <td className="py-3 pr-3"><StatusBadge status={t.status} /></td>
                    <td className="py-3 pr-3 text-xs">
                      {t.rating ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#D9A030]">
                          <Star className="w-3.5 h-3.5 fill-[#D9A030]" /> {t.rating.score}/5
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      {t.status === 'reported' && (
                        <Link to={`/dashboard/manager/tickets/${t.id}`} className="text-xs font-bold text-[#2E5597] hover:underline">
                          Validasi
                        </Link>
                      )}
                      {t.status === 'resolved' && (
                        <Link to={`/dashboard/manager/review/${t.id}`} className="text-xs font-bold text-[#226646] hover:underline">
                          Periksa Hasil
                        </Link>
                      )}
                      {['assigned', 'in_progress', 'waiting_parts', 'closed', 'rejected'].includes(t.status) && (
                        <Link to={`/dashboard/manager/tickets/${t.id}`} className="text-xs font-semibold text-slate-600 hover:underline">
                          Detail
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DesktopShell>
  );
};

// MGR-02: Antrean Laporan
export const MgrQueuePage: React.FC = () => {
  const { tickets } = useHyperview();
  const [statusFilter, setStatusFilter] = useState('reported');
  const [catFilter, setCatFilter] = useState('all');

  const rows = tickets.filter((t) => {
    const okStatus = statusFilter === 'all' ? true : t.status === statusFilter;
    const okCat = catFilter === 'all' ? true : t.category === catFilter;
    return okStatus && okCat;
  });

  return (
    <DesktopShell
      section="manager"
      title="Antrean Laporan"
      subtitle="Validasi laporan baru dari penghuni gedung (MGR-02)"
    >
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="reported">Status: Reported (Baru)</option>
            <option value="assigned">Status: Assigned</option>
            <option value="resolved">Status: Resolved (Siap Tutup)</option>
            <option value="all">Semua Status</option>
          </select>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="all">Semua Kategori</option>
            <option value="HVAC / AC">HVAC / AC</option>
            <option value="Kelistrikan">Kelistrikan</option>
            <option value="Plumbing / Air">Plumbing / Air</option>
            <option value="Jaringan / IT">Jaringan / IT</option>
          </select>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
              <th className="py-2">Kode</th>
              <th className="py-2">Laporan</th>
              <th className="py-2">Pelapor</th>
              <th className="py-2">SLA</th>
              <th className="py-2">Status</th>
              <th className="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400 text-xs">
                  Tidak ada laporan pada filter ini.
                </td>
              </tr>
            ) : (
              rows.map((t) => {
                const sla = formatSlaRemaining(t.slaDeadline);
                return (
                  <tr key={t.id} className="hover:bg-[#F6F6F6]">
                    <td className="py-3 font-mono text-xs font-bold text-[#1F3864]">{t.code}</td>
                    <td className="py-3">
                      <div className="font-semibold">{t.title}</div>
                      <div className="text-xs text-slate-500">{t.roomName} · {t.category}</div>
                    </td>
                    <td className="py-3 text-xs">{t.reporterName}</td>
                    <td className="py-3 text-xs">
                      <span className={`inline-flex items-center gap-1 font-semibold ${sla.urgent ? 'text-[#C04842]' : 'text-slate-600'}`}>
                        <Clock className="w-3.5 h-3.5" /> {sla.text}
                      </span>
                    </td>
                    <td className="py-3"><StatusBadge status={t.status} /></td>
                    <td className="py-3 text-right">
                      <Link
                        to={t.status === 'resolved' ? `/dashboard/manager/review/${t.id}` : `/dashboard/manager/tickets/${t.id}`}
                        className="px-3 py-1.5 rounded-lg bg-[#E8EFF8] text-[#1F3864] text-xs font-bold hover:bg-[#d7e5f5]"
                      >
                        {t.status === 'resolved' ? 'Periksa' : 'Buka Detail'}
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </DesktopShell>
  );
};

// MGR-03 & MGR-04: Detail & Validasi Laporan + Modal Tolak Laporan
export const MgrTicketDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tickets, validateTicket } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [reason, setReason] = useState('');

  if (!ticket) {
    return (
      <DesktopShell section="manager" title="Detail Laporan">
        <div className="text-sm text-slate-500">Tiket tidak ditemukan.</div>
      </DesktopShell>
    );
  }

  const handleReject = () => {
    if (!reason.trim()) return alert('Alasan penolakan wajib diisi.');
    validateTicket(ticket.id, 'reject', reason.trim());
    setShowRejectModal(false);
    navigate('/dashboard/manager/queue');
  };

  return (
    <DesktopShell
      section="manager"
      title={`Detail & Validasi — ${ticket.code}`}
      subtitle={`${ticket.buildingName} · ${ticket.floorName} · ${ticket.roomName}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <h2 className="text-lg font-bold text-[#1F3864]">{ticket.title}</h2>
            <p className="text-sm text-slate-700">{ticket.description}</p>
            <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-100">
              <div><strong>Aset:</strong> {ticket.assetName} ({ticket.assetQr})</div>
              <div><strong>Pelapor:</strong> {ticket.reporterName}</div>
              <div><strong>Kategori:</strong> {ticket.category}</div>
              <div><strong>Dibuat:</strong> {formatDateTimeID(ticket.createdAt)}</div>
            </div>
          </div>

          {ticket.photosBefore.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="text-sm font-bold text-[#1F3864] mb-3">Foto Bukti Kerusakan</div>
              <img src={ticket.photosBefore[0]} alt="bukti" className="w-full max-w-md rounded-xl border border-slate-200" />
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="text-sm font-bold text-[#1F3864]">Tindakan Validasi</div>
            {ticket.status === 'reported' ? (
              <>
                <button
                  onClick={() => {
                    validateTicket(ticket.id, 'accept');
                    navigate(`/dashboard/manager/tickets/${ticket.id}/assign`);
                  }}
                  className="w-full py-2.5 bg-[#226646] hover:bg-[#1b5238] text-white font-bold rounded-lg text-sm flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> Terima &amp; Lanjut Tugaskan
                </button>
                <button
                  onClick={() => setShowRejectModal(true)}
                  className="w-full py-2.5 bg-[#FDF1F0] hover:bg-[#fae0de] text-[#C04842] border border-[#C04842]/40 font-bold rounded-lg text-sm flex items-center justify-center gap-2"
                >
                  <XCircle className="w-4 h-4" /> Tolak Laporan (MGR-04)
                </button>
              </>
            ) : ticket.status === 'resolved' ? (
              <Link
                to={`/dashboard/manager/review/${ticket.id}`}
                className="block text-center w-full py-2.5 bg-[#1F3864] text-white font-bold rounded-lg text-sm"
              >
                Buka Pemeriksaan Hasil
              </Link>
            ) : (
              <Link
                to={`/dashboard/manager/tickets/${ticket.id}/assign`}
                className="block text-center w-full py-2.5 bg-[#E8EFF8] text-[#1F3864] font-bold rounded-lg text-sm"
              >
                Ubah Prioritas / Teknisi
              </Link>
            )}
          </div>
        </div>
      </div>

      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-[#C04842]">Tolak Laporan (MGR-04)</h3>
            <p className="text-xs text-slate-600">
              Wajib cantumkan alasan penolakan. Status tiket akan berubah menjadi <strong>Rejected</strong>.
            </p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Laporan duplikat atau foto tidak jelas."
              className="w-full p-3 border border-slate-300 rounded-xl text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold"
              >
                Batal
              </button>
              <button
                onClick={handleReject}
                className="px-4 py-2 rounded-lg bg-[#C04842] text-white text-sm font-bold"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </div>
        </div>
      )}
    </DesktopShell>
  );
};

// MGR-05: Prioritas & Penugasan Teknisi (ATR-05 SLA otomatis 2/6/24 jam)
export const MgrAssignPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tickets, users, assignTicket } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);
  const technicians = users.filter((u) => u.role === 'teknisi' && u.active);

  const [priority, setPriority] = useState<TicketPriority>(ticket?.priority ?? 'sedang');
  const [techId, setTechId] = useState(ticket?.technicianId ?? technicians[0]?.id ?? '');
  const [fastTrack, setFastTrack] = useState(false);

  if (!ticket) return null;

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    assignTicket(ticket.id, priority, techId, fastTrack);
    navigate('/dashboard/manager');
  };

  return (
    <DesktopShell
      section="manager"
      title={`Penugasan Teknisi — ${ticket.code}`}
      subtitle="Tetapkan prioritas SLA otomatis (ATR-05: 2 / 6 / 24 jam) dan teknisi pelaksana"
    >
      <form onSubmit={handleAssign} className="max-w-xl bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div>
          <div className="text-xs text-slate-500">Tiket yang ditugaskan:</div>
          <div className="font-bold text-base text-[#1F3864]">{ticket.title}</div>
          <div className="text-xs text-slate-500">{ticket.roomName} · {ticket.assetQr}</div>
        </div>

        <div>
          <label className="block text-sm font-bold text-[#1F3864] mb-2">Prioritas &amp; SLA Otomatis (ATR-05)</label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: 'darurat', label: 'Darurat — SLA 2 Jam' },
                { key: 'tinggi', label: 'Tinggi — SLA 6 Jam' },
                { key: 'sedang', label: 'Sedang — SLA 24 Jam' },
                { key: 'rendah', label: 'Rendah — SLA 24 Jam' },
              ] as Array<{ key: TicketPriority; label: string }>
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPriority(opt.key)}
                className={`p-3 rounded-xl border text-xs font-bold text-left ${
                  priority === opt.key
                    ? 'border-[#1F3864] bg-[#E8EFF8] text-[#1F3864]'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[#C04842]">
          <input type="checkbox" checked={fastTrack} onChange={(e) => setFastTrack(e.target.checked)} />
          Aktifkan flag Jalur Cepat / Darurat (catatan kuesioner Q7)
        </label>

        <div>
          <label className="block text-sm font-bold text-[#1F3864] mb-2">Pilih Teknisi Lapangan</label>
          <select
            value={techId}
            onChange={(e) => setTechId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {technicians.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.department})
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-[#1F3864] hover:bg-[#2E5597] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2"
        >
          <ClipboardCheck className="w-4 h-4" /> Tugaskan Teknisi
        </button>
      </form>
    </DesktopShell>
  );
};

// MGR-06 & MGR-07: Pemeriksaan Hasil Kerja + Modal Minta Revisi
export const MgrReviewPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tickets, reviewTicket } = useHyperview();
  const ticket = tickets.find((t) => t.id === id);
  const [showReviseModal, setShowReviseModal] = useState(false);
  const [note, setNote] = useState('');

  if (!ticket) return null;

  const handleClose = () => {
    reviewTicket(ticket.id, 'close', 'Pekerjaan disetujui & tiket ditutup.');
    navigate('/dashboard/manager');
  };

  const handleRevise = () => {
    if (!note.trim()) return alert('Catatan revisi wajib diisi.');
    reviewTicket(ticket.id, 'revise', note.trim());
    setShowReviseModal(false);
    navigate('/dashboard/manager');
  };

  return (
    <DesktopShell
      section="manager"
      title={`Pemeriksaan Hasil Kerja — ${ticket.code}`}
      subtitle="Bandingkan foto sebelum vs sesudah sebelum menutup tiket"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-bold text-[#C04842] mb-2">FOTO SEBELUM</div>
            {ticket.photosBefore[0] ? (
              <img src={ticket.photosBefore[0]} alt="sebelum" className="w-full rounded-lg border" />
            ) : (
              <div className="h-44 bg-slate-100 rounded-lg flex items-center justify-center text-xs text-slate-400">Tidak ada foto</div>
            )}
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-bold text-[#226646] mb-2">FOTO SESUDAH</div>
            {ticket.photosAfter[0] ? (
              <img src={ticket.photosAfter[0]} alt="sesudah" className="w-full rounded-lg border" />
            ) : (
              <div className="h-44 bg-slate-100 rounded-lg flex items-center justify-center text-xs text-slate-400">Belum diunggah</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-sm">
          <div><strong>Teknisi:</strong> {ticket.technicianName ?? '-'}</div>
          <div><strong>Catatan Tindakan:</strong> {ticket.actionNote ?? '-'}</div>
          <div><strong>Kondisi Akhir:</strong> {ticket.finalCondition ?? '-'}</div>
          <div>
            <strong>Suku Cadang:</strong>{' '}
            {ticket.spareParts?.length
              ? ticket.spareParts.map((p) => `${p.name} (×${p.qty})`).join(', ')
              : 'Tidak ada'}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleClose}
            className="px-6 py-3 bg-[#226646] hover:bg-[#1b5238] text-white font-bold rounded-xl text-sm"
          >
            Setujui &amp; Tutup Tiket (Closed)
          </button>
          <button
            onClick={() => setShowReviseModal(true)}
            className="px-6 py-3 bg-[#FEF6E7] text-[#9A6B12] border border-[#D9A030] font-bold rounded-xl text-sm"
          >
            Minta Revisi (MGR-07)
          </button>
        </div>
      </div>

      {showReviseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-[#9A6B12]">Minta Revisi (MGR-07)</h3>
            <p className="text-xs text-slate-600">
              Status tiket akan kembali ke <strong>Assigned</strong> agar teknisi memperbaiki pekerjaan.
            </p>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Mohon lampirkan foto selang pembuangan yang sudah dibersihkan."
              className="w-full p-3 border border-slate-300 rounded-xl text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowReviseModal(false)} className="px-4 py-2 rounded-lg border text-sm font-semibold">
                Batal
              </button>
              <button onClick={handleRevise} className="px-4 py-2 rounded-lg bg-[#D9A030] text-white text-sm font-bold">
                Kirim Permintaan Revisi
              </button>
            </div>
          </div>
        </div>
      )}
    </DesktopShell>
  );
};
