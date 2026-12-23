import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { useHyperview } from '../../context/HyperviewContext';

const MTTR_DATA = [
  { bulan: 'Agu', mttr: 4.8, tiket: 24 },
  { bulan: 'Sep', mttr: 4.1, tiket: 31 },
  { bulan: 'Okt', mttr: 3.6, tiket: 27 },
  { bulan: 'Nov', mttr: 3.2, tiket: 29 },
  { bulan: 'Des', mttr: 2.8, tiket: 19 },
];

// MGR-10: Analitik & Ekspor Laporan
export const MgrAnalyticsPage: React.FC = () => {
  const { tickets, addAuditLog } = useHyperview();

  const byCategory = tickets.reduce<Record<string, number>>((acc, t) => {
    acc[t.category] = (acc[t.category] ?? 0) + 1;
    return acc;
  }, {});
  const catData = Object.entries(byCategory).map(([name, jumlah]) => ({ name, jumlah }));

  const exportCsv = () => {
    const rows = [
      ['Kode', 'Judul', 'Kategori', 'Prioritas', 'Status', 'Ruangan'].join(','),
      ...tickets.map((t) =>
        [t.code, `"${t.title}"`, t.category, t.priority, t.status, `"${t.roomName}"`].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hyperview-laporan-tiket.csv';
    a.click();
    URL.revokeObjectURL(url);
    addAuditLog('REPORT_EXPORT', 'MGR-10 CSV', 'Ekspor laporan tiket format CSV/Excel.');
  };

  return (
    <DesktopShell
      section="manager"
      title="Analitik & Ekspor Laporan"
      subtitle="Grafik MTTR, tren kerusakan per kategori, dan ekspor PDF/Excel (MGR-10)"
      actions={
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            className="px-4 py-2 bg-[#226646] text-white rounded-lg text-sm font-semibold flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Ekspor CSV/Excel
          </button>
          <button
            onClick={() => {
              addAuditLog('REPORT_EXPORT', 'MGR-10 PDF', 'Cetak/ekspor laporan PDF.');
              window.print();
            }}
            className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold flex items-center gap-2"
          >
            <Printer className="w-4 h-4" /> Cetak PDF
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-bold text-sm text-[#1F3864] mb-4">Tren MTTR Bulanan (Jam)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MTTR_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bulan" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="mttr" name="MTTR (jam)" fill="#1F3864" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-bold text-sm text-[#1F3864] mb-4">Distribusi Tiket per Kategori</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="jumlah" name="Jumlah Tiket" fill="#2E5597" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DesktopShell>
  );
};
