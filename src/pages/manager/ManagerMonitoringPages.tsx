import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Radio, Zap } from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { PriorityBadge, StatusBadge, formatDateTimeID } from '../../components/ui/Badges';
import { useHyperview } from '../../context/HyperviewContext';

const STATUS_PIN_COLOR: Record<string, string> = {
  normal: '#226646',
  warning: '#D9A030',
  critical: '#C04842',
  offline: '#94A3B8',
};

// MGR-08: Live Monitoring Denah
export const MgrLiveMapPage: React.FC = () => {
  const { buildings, assets } = useHyperview();
  const floor = buildings[0].floors[0];
  const floorAssets = assets.filter((a) => a.floorId === floor.id);
  const [selectedId, setSelectedId] = useState(floorAssets[0]?.id ?? '');
  const selected = floorAssets.find((a) => a.id === selectedId);

  return (
    <DesktopShell
      section="manager"
      title="Live Monitoring Denah"
      subtitle="Pin sensor IoT real-time: Hijau (normal), Merah (kritis), Abu-abu (offline > 2 mnt) (MGR-08)"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#226646]" /> Normal</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#D9A030]" /> Warning</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#C04842]" /> Kritis / Alarm</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#94A3B8]" /> Offline &gt; 2 mnt</span>
          </div>

          <svg viewBox="0 0 370 270" className="w-full h-auto bg-slate-50 border border-slate-200 rounded-xl">
            {floor.rooms.map((r) => (
              <g key={r.id}>
                <rect x={r.x} y={r.y} width={r.width} height={r.height} rx={8} fill={r.color ?? '#F6F6F6'} stroke="#94A3B8" strokeWidth={1.5} />
                <text x={r.x + 10} y={r.y + 18} fontSize="10" fontWeight="bold" fill="#1F3864">{r.code} — {r.name}</text>
              </g>
            ))}
            {floorAssets.map((a) => {
              const color = STATUS_PIN_COLOR[a.status] ?? '#94A3B8';
              const isSel = a.id === selectedId;
              return (
                <g key={a.id} onClick={() => setSelectedId(a.id)} className="cursor-pointer">
                  {a.status === 'critical' && (
                    <circle cx={a.x} cy={a.y} r={16} fill={color} opacity={0.25} />
                  )}
                  <circle cx={a.x} cy={a.y} r={isSel ? 11 : 9} fill={color} stroke="white" strokeWidth={2.5} />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-[#1F3864]">
            <Radio className="w-4 h-4 text-[#226646]" /> Detail Telemetri Sensor
          </div>
          {selected ? (
            <div className="space-y-2 text-xs">
              <div className="font-bold text-base text-[#1F3864]">{selected.name}</div>
              <div className="font-mono text-slate-500">{selected.qrCode} · {selected.roomName}</div>
              <div className="p-3 rounded-xl bg-[#F6F6F6] border border-slate-200">
                <div className="text-slate-500">Pembacaan Terkini</div>
                <div className="text-lg font-bold mt-0.5">{selected.sensorValue ?? '-'}</div>
                <div className="text-[11px] text-slate-400 mt-1">Terakhir aktif: {selected.lastSeen ?? '-'}</div>
              </div>
              <Link
                to="/dashboard/manager/alarms"
                className="block w-full text-center py-2.5 bg-[#C04842] text-white font-bold rounded-lg mt-2"
              >
                Lihat Alarm Kritis →
              </Link>
            </div>
          ) : (
            <div className="text-xs text-slate-400">Klik pin sensor pada denah.</div>
          )}
        </div>
      </div>
    </DesktopShell>
  );
};

// MGR-09: Alarm Kritis & Tiket Darurat Otomatis
export const MgrAlarmsPage: React.FC = () => {
  const { tickets, assets, triggerIoTAlarm } = useHyperview();
  const iotTickets = tickets.filter((t) => t.source === 'iot_alarm' || t.priority === 'darurat');

  const simulateAlarm = () => {
    const created = triggerIoTAlarm('ast-04', '36.8°C (CRITICAL)');
    alert(`Simulasi berhasil! Tiket darurat otomatis dibuat: ${created.code}`);
  };

  return (
    <DesktopShell
      section="manager"
      title="Alarm Kritis & Tiket Darurat IoT"
      subtitle="Daftar alarm melampaui ambang batas & tiket darurat otomatis (MGR-09)"
      actions={
        <button
          onClick={simulateAlarm}
          className="px-4 py-2 bg-[#C04842] hover:bg-[#a63a35] text-white rounded-lg text-sm font-bold flex items-center gap-2"
        >
          <Zap className="w-4 h-4" /> Simulasi Alarm IoT
        </button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {assets.filter((a) => a.status !== 'normal').map((a) => (
            <div key={a.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#1F3864]">{a.qrCode}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    a.status === 'critical'
                      ? 'bg-[#FDF1F0] text-[#C04842]'
                      : a.status === 'warning'
                      ? 'bg-[#FEF6E7] text-[#9A6B12]'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {a.status}
                </span>
              </div>
              <div className="font-bold text-sm">{a.name}</div>
              <div className="text-xs text-slate-500">{a.roomName} · {a.sensorValue}</div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="font-bold text-sm text-[#1F3864] flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-[#C04842]" /> Tiket Darurat / Otomatis dari Sensor
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b">
                <th className="py-2">Kode</th>
                <th className="py-2">Keterangan</th>
                <th className="py-2">Prioritas</th>
                <th className="py-2">Status</th>
                <th className="py-2">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {iotTickets.map((t) => (
                <tr key={t.id}>
                  <td className="py-3 font-mono text-xs font-bold text-[#1F3864]">
                    <Link to={`/dashboard/manager/tickets/${t.id}`} className="hover:underline">{t.code}</Link>
                  </td>
                  <td className="py-3 font-semibold text-xs">{t.title}</td>
                  <td className="py-3"><PriorityBadge priority={t.priority} /></td>
                  <td className="py-3"><StatusBadge status={t.status} /></td>
                  <td className="py-3 text-xs text-slate-500">{formatDateTimeID(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DesktopShell>
  );
};
