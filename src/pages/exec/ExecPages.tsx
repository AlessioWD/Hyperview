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
  const { addAuditLog, tickets } = useHyperview();
  const [showModal, setShowModal] = useState(false);
  const [format, setFormat] = useState<'PDF' | 'Excel'>('PDF');
  const [range, setRange] = useState('Desember 2026');
  const [building, setBuilding] = useState('Semua Gedung');

  const getFilteredData = () => {
    const energy =
      building === 'Semua Gedung'
        ? ENERGY_COMPARE
        : ENERGY_COMPARE.filter((e) =>
            e.gedung.toLowerCase().includes(building.split('—')[0].trim().toLowerCase())
          );
    const closedCount = tickets.filter((t) => t.status === 'closed').length;
    const rated = tickets.filter((t) => t.rating);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((sum, t) => sum + (t.rating?.score ?? 0), 0) / rated.length).toFixed(1)
        : '4.6';
    const filteredTickets =
      building === 'Semua Gedung'
        ? tickets
        : tickets.filter((t) =>
            t.buildingName.toLowerCase().includes(building.split('—')[0].trim().toLowerCase())
          );
    return { energy, closedCount, avgRating, filteredTickets };
  };

  const buildReportHtml = () => {
    const { energy, closedCount, avgRating, filteredTickets } = getFilteredData();
    const totalKwh = energy.reduce((sum, e) => sum + e.kwh, 0);
    const printedAt = new Date().toLocaleString('id-ID');

    return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Laporan Eksekutif Hyperview — ${range}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; margin: 28px; font-size: 12px; }
    .header { border-bottom: 3px solid #1F3864; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .header h1 { color: #1F3864; margin: 0; font-size: 20px; }
    .header p { margin: 4px 0 0; color: #64748b; font-size: 11px; }
    .meta { text-align: right; font-size: 11px; color: #475569; }
    .kpi-grid { display: table; width: 100%; border-collapse: separate; border-spacing: 10px 0; margin: 0 -10px 20px; }
    .kpi-card { display: table-cell; width: 25%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; background: #f8fafc; }
    .kpi-label { font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: bold; }
    .kpi-value { font-size: 20px; font-weight: bold; color: #1F3864; margin-top: 4px; }
    h2 { font-size: 14px; color: #1F3864; margin: 18px 0 8px; border-left: 4px solid #2E5597; padding-left: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th, td { border: 1px solid #000000; padding: 7px 10px; text-align: left; }
    th { background: #1F3864; color: #ffffff; font-size: 11px; border: 1px solid #000000; }
    tr:nth-child(even) td { background: #f8fafc; }
    .footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
    @media print {
      body { margin: 12mm; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Laporan Eksekutif Kinerja &amp; Energi — Hyperview</h1>
      <p>Sistem Manajemen Fasilitas, Pelaporan Kerusakan &amp; Monitoring IoT (PMP-03)</p>
    </div>
    <div class="meta">
      <div><strong>Periode:</strong> ${range}</div>
      <div><strong>Gedung:</strong> ${building}</div>
      <div><strong>Dicetak:</strong> ${printedAt}</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Rata-rata MTTR</div>
      <div class="kpi-value">2.8 jam</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Tiket Selesai</div>
      <div class="kpi-value">${122 + closedCount}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Rating Kepuasan</div>
      <div class="kpi-value">${avgRating} / 5.0</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Energi</div>
      <div class="kpi-value">${totalKwh.toLocaleString('id-ID')} kWh</div>
    </div>
  </div>

  <h2>1. Tren Tiket Selesai &amp; MTTR Bulanan</h2>
  <table>
    <thead>
      <tr>
        <th>Bulan</th>
        <th>Tiket Selesai</th>
        <th>MTTR (Jam)</th>
      </tr>
    </thead>
    <tbody>
      ${EXEC_TREND.map(
        (row) => `<tr><td>${row.bulan} 2026</td><td>${row.selesai}</td><td>${row.mttr}</td></tr>`
      ).join('')}
    </tbody>
  </table>

  <h2>2. Konsumsi Energi per Gedung</h2>
  <table>
    <thead>
      <tr>
        <th>Gedung</th>
        <th>Konsumsi Listrik (kWh)</th>
      </tr>
    </thead>
    <tbody>
      ${energy
        .map((row) => `<tr><td>${row.gedung}</td><td>${row.kwh.toLocaleString('id-ID')}</td></tr>`)
        .join('')}
      <tr>
        <td><strong>Total</strong></td>
        <td><strong>${totalKwh.toLocaleString('id-ID')}</strong></td>
      </tr>
    </tbody>
  </table>

  <h2>3. Ringkasan Tiket Fasilitas (${filteredTickets.length} Tiket)</h2>
  <table>
    <thead>
      <tr>
        <th>Kode</th>
        <th>Judul</th>
        <th>Gedung / Ruang</th>
        <th>Prioritas</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${filteredTickets
        .map(
          (t) =>
            `<tr><td>${t.code}</td><td>${t.title}</td><td>${t.buildingName} — ${t.roomName}</td><td>${t.priority}</td><td>${t.status}</td></tr>`
        )
        .join('')}
    </tbody>
  </table>

  <div class="footer">
    <span>Dokumen resmi Hyperview — Tercatat pada Audit Log (KF-34)</span>
    <span>Kepatuhan SLA: 94.2%</span>
  </div>
</body>
</html>`;
  };

  const handleDownload = () => {
    addAuditLog(
      'EXEC_REPORT_EXPORT',
      `PMP-03 (${format})`,
      `Mengunduh laporan ${building} periode ${range} dalam format ${format}.`
    );
    setShowModal(false);

    const safeRange = range.replace(/\s+/g, '_');
    const safeBuilding = building.replace(/[^a-zA-Z0-9]+/g, '_');
    const reportHtml = buildReportHtml();

    if (format === 'PDF') {
      const printWindow = window.open('', '_blank', 'width=960,height=720');
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(reportHtml);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 300);
      } else {
        // Fallback jika popup diblokir: unduh sebagai file HTML siap cetak
        const blob = new Blob([reportHtml], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Laporan_Eksekutif_${safeBuilding}_${safeRange}.html`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } else {
      // Ekspor Excel (.xls) dengan garis tabel hitam solid (#000000)
      const excelStyle = `<style>
        body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #000000; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 14px; }
        th, td { border: 1px solid #000000; padding: 6px 8px; text-align: left; }
        th { background-color: #1F3864; color: #FFFFFF; font-weight: bold; border: 1px solid #000000; }
        h1, h2 { color: #1F3864; }
      </style>`;
      const bodyContent = reportHtml
        .replace(/<!doctype html>[\s\S]*?<body>/i, '')
        .replace(/<\/body>[\s\S]*<\/html>/i, '');
      const excelHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8" />${excelStyle}</head>
<body>${bodyContent}</body>
</html>`;
      const blob = new Blob(['\uFEFF' + excelHtml], {
        type: 'application/vnd.ms-excel;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_Eksekutif_${safeBuilding}_${safeRange}.xls`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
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
