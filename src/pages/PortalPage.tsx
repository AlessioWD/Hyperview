import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardList,
  Download,
  RefreshCcw,
  ShieldCheck,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { useHyperview } from '../context/HyperviewContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const ROLES = [
  {
    code: 'A-01',
    title: 'Penghuni Gedung',
    desc: 'Web App Mobile (390×844) — Lapor via denah/QR, lacak tiket, rating.',
    screens: 'OCC-01 s.d. OCC-13 (13 layar)',
    to: '/app/splash',
    icon: Smartphone,
    color: 'border-[#2E5597] hover:bg-[#E8EFF8]',
  },
  {
    code: 'A-03',
    title: 'Teknisi Lapangan',
    desc: 'Web App Mobile (390×844) — Daftar tugas SLA, verifikasi QR, offline queue.',
    screens: 'TEC-01 s.d. TEC-09 (9 layar)',
    to: '/tech/tasks',
    icon: Wrench,
    color: 'border-[#226646] hover:bg-[#EAF4EE]',
  },
  {
    code: 'A-02',
    title: 'Manajer Gedung',
    desc: 'Web Desktop — Validasi, penugasan SLA, review hasil, live map IoT.',
    screens: 'MGR-01 s.d. MGR-10 (10 layar)',
    to: '/dashboard/manager',
    icon: ClipboardList,
    color: 'border-[#1F3864] hover:bg-[#E8EFF8]',
  },
  {
    code: 'A-04',
    title: 'Admin Gedung',
    desc: 'Web Desktop — Unggah denah AI, editor poligon, posisi aset, label QR PDF.',
    screens: 'ADG-01 s.d. ADG-06 (6 layar)',
    to: '/dashboard/building',
    icon: Building2,
    color: 'border-[#D9A030] hover:bg-[#FEF6E7]',
  },
  {
    code: 'A-05',
    title: 'Admin IT',
    desc: 'Web Desktop — Login 2FA TOTP, pengguna/RBAC, scan jaringan, audit log.',
    screens: 'ADT-01 s.d. ADT-06 (6 layar)',
    to: '/dashboard/it/login',
    icon: ShieldCheck,
    color: 'border-[#C04842] hover:bg-[#FDF1F0]',
  },
  {
    code: 'A-06',
    title: 'Pimpinan Gedung',
    desc: 'Web Desktop — Ringkasan eksekutif MTTR, energi, ekspor PDF/Excel.',
    screens: 'PMP-01 s.d. PMP-03 (3 layar)',
    to: '/dashboard/exec',
    icon: BarChart3,
    color: 'border-[#1F3864] hover:bg-[#E8EFF8]',
  },
];

export const PortalPage: React.FC = () => {
  const { tickets, assets, resetDemoData } = useHyperview();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const installedHandler = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        setInstallPrompt(null);
      }
    } else {
      alert('Untuk memasang Hyperview sebagai PWA: buka menu browser (⋮) lalu pilih "Install app" / "Add to Home Screen".');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F6] text-[#262626]">
      <header className="bg-[#1F3864] text-white">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-xs font-medium mb-3">
              Prototipe Web App &amp; Web Desktop · 47 Layar Lengkap
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Hyperview</h1>
            <p className="text-white/80 text-sm mt-1">
              Sistem Manajemen Fasilitas, Pelaporan Kerusakan &amp; Monitoring IoT Terpadu
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-white/10 rounded-xl px-4 py-2 text-center">
              <div className="text-xl font-bold">{tickets.length}</div>
              <div className="text-[11px] text-white/75">Tiket Aktif/Arsip</div>
            </div>
            <div className="bg-white/10 rounded-xl px-4 py-2 text-center">
              <div className="text-xl font-bold">{assets.length}</div>
              <div className="text-[11px] text-white/75">Aset Terdata</div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-slate-600">
            Seluruh peran berbagi state yang sama di <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">localStorage</code>:
            tiket dari <strong>OCC-07</strong> langsung masuk ke <strong>MGR-02</strong>, ditugaskan di <strong>MGR-05</strong>,
            dikerjakan di <strong>TEC-01..06</strong>, dan ditutup di <strong>MGR-06</strong>.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && (
              <button
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1F3864] hover:bg-[#2E5597] px-3 py-2 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" /> Install PWA
              </button>
            )}
            <button
              onClick={() => {
                resetDemoData();
                alert('Data demo berhasil direset ke kondisi awal.');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F3864] bg-[#E8EFF8] hover:bg-[#d7e5f5] px-3 py-2 rounded-lg"
            >
              <RefreshCcw className="w-3.5 h-3.5" /> Reset Data Demo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ROLES.map((r) => {
            const Icon = r.icon;
            return (
              <Link
                key={r.code}
                to={r.to}
                className={`bg-white border-l-4 ${r.color} rounded-xl p-5 shadow-sm border border-slate-200 transition-colors flex flex-col gap-3`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#1F3864] text-white">
                    {r.code}
                  </span>
                  <Icon className="w-5 h-5 text-[#1F3864]" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#1F3864]">{r.title}</h2>
                  <p className="text-xs text-slate-600 mt-1">{r.desc}</p>
                </div>
                <div className="text-[11px] font-semibold text-[#2E5597] mt-auto pt-2 border-t border-slate-100">
                  {r.screens} →
                </div>
              </Link>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 text-xs text-slate-600 space-y-2">
          <div className="font-bold text-[#1F3864] text-sm">Kredensial Demo (Sandi semua akun: password123)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <div><strong>Penghuni:</strong> penghuni@hyperview.id</div>
            <div><strong>Manajer:</strong> manajer@hyperview.id</div>
            <div><strong>Teknisi:</strong> teknisi@hyperview.id</div>
            <div><strong>Admin Gedung:</strong> gedung@hyperview.id</div>
            <div><strong>Admin IT (2FA OTP: 123456):</strong> adminit@hyperview.id</div>
            <div><strong>Pimpinan:</strong> pimpinan@hyperview.id</div>
          </div>
        </div>
      </main>
    </div>
  );
};
