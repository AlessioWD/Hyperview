import React, { useState } from 'react';
import { CheckCircle2, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { MobileShell } from '../../components/ui/MobileShell';
import { formatDateTimeID } from '../../components/ui/Badges';
import { useHyperview } from '../../context/HyperviewContext';

// TEC-07 & TEC-08: Mode Offline, Antrean Sinkronisasi & Modal Sinkronisasi Berhasil
export const TechOfflineQueuePage: React.FC = () => {
  const { offlineQueue, isOffline, setOfflineMode, syncOfflineQueue } = useHyperview();
  const [syncResult, setSyncResult] = useState<{ synced: number; failed: number } | null>(null);

  const pendingCount = offlineQueue.filter((q) => q.status !== 'synced').length;

  const handleSync = () => {
    const res = syncOfflineQueue();
    setSyncResult(res);
  };

  return (
    <MobileShell title="Antrean Offline" mode="technician" showBack backTo="/tech/tasks">
      <div className="space-y-4">
        <div
          className={`rounded-2xl p-4 border text-xs flex items-center justify-between ${
            isOffline
              ? 'bg-[#FEF6E7] border-[#D9A030] text-[#9A6B12]'
              : 'bg-[#EAF4EE] border-[#226646]/30 text-[#226646]'
          }`}
        >
          <span className="flex items-center gap-2 font-bold">
            {isOffline ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
            {isOffline ? 'Mode Offline Aktif (NF-09)' : 'Terhubung ke Server'}
          </span>
          <button
            onClick={() => setOfflineMode(!isOffline)}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold text-[#1F3864]"
          >
            {isOffline ? 'Aktifkan Online' : 'Simulasi Offline'}
          </button>
        </div>

        <button
          onClick={handleSync}
          disabled={pendingCount === 0}
          className="w-full min-h-[48px] bg-[#1F3864] disabled:bg-slate-300 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Coba Sinkron Sekarang ({pendingCount})
        </button>

        <div className="space-y-2.5">
          {offlineQueue.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Antrean lokal kosong. Aktifkan mode offline lalu kirim bukti perbaikan di <strong>TEC-06</strong> untuk menguji ketahanan <em>localStorage</em> (ATR-10).
            </div>
          ) : (
            offlineQueue.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#1F3864]">{item.ticketCode}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      item.status === 'synced'
                        ? 'bg-[#EAF4EE] text-[#226646]'
                        : item.status === 'failed'
                        ? 'bg-[#FDF1F0] text-[#C04842]'
                        : 'bg-[#FEF6E7] text-[#9A6B12]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="text-xs text-slate-700">{item.actionNote}</div>
                <div className="text-[10px] text-slate-400">
                  Disimpan lokal: {formatDateTimeID(item.createdAt)} · Strategi: last-write-wins (ATR-10)
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* TEC-08: Sinkronisasi Berhasil Modal */}
      {syncResult && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#EAF4EE] text-[#226646] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-lg text-[#1F3864]">Sinkronisasi Berhasil (TEC-08)</h3>
            <p className="text-xs text-slate-600">
              <strong>{syncResult.synced}</strong> item antrean berhasil dikirim ke server dan status tiket diperbarui menjadi <strong>Resolved</strong>.
            </p>
            <button
              onClick={() => setSyncResult(null)}
              className="w-full min-h-[44px] bg-[#1F3864] text-white font-bold rounded-xl text-sm"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </MobileShell>
  );
};
