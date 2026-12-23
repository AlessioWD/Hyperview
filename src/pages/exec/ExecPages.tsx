import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Star } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';

const EXEC_TREND = [
  { bulan: 'Agu', selesai: 22, mttr: 4.8 },
  { bulan: 'Sep', selesai: 29, mttr: 4.1 },
  { bulan: 'Okt', selesai: 25, mttr: 3.6 },
  { bulan: 'Nov', selesai: 28, mttr: 3.2 },
  { bulan: 'Des', selesai: 18, mttr: 2.8 },
];

const ENERGY_COMPARE = [
  { gedung: 'Gedung A (FT)', kwh: 4120 },
  { gedung: 'Gedung B (Rektorat)', kwh: 3250 },
  { gedung: 'Gedung C (Lab)', kwh: 2890 },
];

// PMP-01: Ringkasan Eksekutif (read-only)
export const PmpDashboardPage: React.FC = () => {
  const { tickets } = useHyperview();
  const closedCount = tickets.filter((t) => t.status === 'closed').length;
  const rated = tickets.filter((t) => t.rating);
  const avgRating =
    rated.length > 0
      ? (rated.reduce((sum, t) => sum + (t.rating?.score ?? 0), 0) / rated.length).toFixed(1)
      : '4.6';

  return (
    <DesktopShell
      section="exec"
      title="Ringkasan Eksekutif"
      subtitle="Pantau KPI MTTR, kepuasan penghuni, dan tren bulanan (PMP-01 · read-only)"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Rata-rata MTTR</div>
            <div className="text-3xl font-bold text-[#1F3864] mt-1">2.8 jam</div>
            <div className="text-[11px] text-[#226646] mt-1">↓ 12.5% dari bulan lalu</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Total Tiket Selesai</div>
            <div className="text-3xl font-bold text-[#226646] mt-1">{122 + closedCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">Kumulatif semester ini</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Rating Kepuasan</div>
            <div className="text-3xl font-bold text-[#D9A030] mt-1 flex items-center gap-1.5">
              {avgRating} <Star className="w-6 h-6 fill-[#D9A030]" />
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Target minimal 4.0 / 5.0</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Kepatuhan SLA</div>
            <div className="text-3xl font-bold text-[#2E5597] mt-1">94.2%</div>
            <div className="text-[11px] text-slate-400 mt-1">Berdasarkan ATR-05</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-bold text-sm text-[#1F3864] mb-4">Tren Tiket Selesai Bulanan</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={EXEC_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bulan" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="selesai" name="Tiket Selesai" stroke="#1F3864" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DesktopShell>
  );
};

// PMP-02 & PMP-03: Laporan Kinerja & Energi + Modal Unduh Laporan
export const PmpReportsPage: React.FC = () => {
  const { addAuditLog } = useHyperview();
  const [showModal, setShowModal] = useState(false);
  const [format, setFormat] = useState<'PDF' | 'Excel'>('PDF');
  const [range, setRange] = useState('Desember 2026');
  const [building, setBuilding] = useState('Semua Gedung');

  const handleDownload = () => {
    addAuditLog(
      'EXEC_REPORT_EXPORT',
      `PMP-03 (${format})`,
      `Mengunduh laporan ${building} periode ${range} dalam format ${format}.`
    );
    setShowModal(false);
    if (format === 'PDF') {
      window.print();
    } else {
      alert(`Laporan Excel (${building} — ${range}) berhasil disiapkan dan tercatat di Audit Log.`);
    }
  };

  return (
    <DesktopShell
      section="exec"
      title="Laporan Kinerja & Energi"
      subtitle="Perbandingan konsumsi energi antar-gedung & ekspor laporan resmi (PMP-02)"
      actions={
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold flex items-center gap-2"
        >
          <Download className="w-4 h-4" /> Unduh Laporan (PMP-03)
        </button>
      }
    >
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="font-bold text-sm text-[#1F3864] mb-4">Konsumsi Energi Antar-Gedung (kWh)</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ENERGY_COMPARE}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="gedung" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="kwh" name="Konsumsi (kWh)" fill="#2E5597" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-[#1F3864]">Unduh Laporan Eksekutif (PMP-03)</h3>
            <p className="text-xs text-slate-500">
              Setiap unduhan otomatis tercatat di <strong>audit_log</strong> (KF-34).
            </p>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Rentang Waktu</label>
                <select value={range} onChange={(e) => setRange(e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-white">
                  <option>Desember 2026</option>
                  <option>Kuartal IV 2026</option>
                  <option>Tahun 2026</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Gedung</label>
                <select value={building} onChange={(e) => setBuilding(e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-white">
                  <option>Semua Gedung</option>
                  <option>Gedung A — Fakultas Teknik</option>
                  <option>Gedung B — Rektorat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Format Berkas</label>
                <div className="flex gap-2">
                  {(['PDF', 'Excel'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFormat(f)}
                      className={`flex-1 py-2 rounded-lg border font-bold text-xs ${
                        format === f ? 'border-[#1F3864] bg-[#E8EFF8] text-[#1F3864]' : 'border-slate-200'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm font-semibold">
                Batal
              </button>
              <button onClick={handleDownload} className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-bold">
                Konfirmasi Unduh
              </button>
            </div>
          </div>
        </div>
      )}
    </DesktopShell>
  );
};
