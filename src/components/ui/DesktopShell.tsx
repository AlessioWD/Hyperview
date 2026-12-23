import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardCheck,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Network,
  QrCode,
  ShieldAlert,
  Users,
  AlertTriangle,
  Upload,
} from 'lucide-react';
import { useHyperview } from '../../context/HyperviewContext';

export type DashboardSection = 'manager' | 'building' | 'it' | 'exec';

interface DesktopShellProps {
  section: DashboardSection;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS: Record<DashboardSection, Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }> }>> = {
  manager: [
    { to: '/dashboard/manager', label: 'Dashboard Fasilitas', icon: LayoutDashboard },
    { to: '/dashboard/manager/queue', label: 'Antrean Laporan', icon: ClipboardCheck },
    { to: '/dashboard/manager/live-map', label: 'Live Monitoring Denah', icon: MapPin },
    { to: '/dashboard/manager/alarms', label: 'Alarm Kritis IoT', icon: AlertTriangle },
    { to: '/dashboard/manager/analytics', label: 'Analitik & Ekspor', icon: BarChart3 },
  ],
  building: [
    { to: '/dashboard/building', label: 'Gedung & Versi Denah', icon: Building2 },
    { to: '/dashboard/building/upload-ai', label: 'Unggah Denah & AI', icon: Upload },
    { to: '/dashboard/building/editor/f-a1', label: 'Editor Denah AI', icon: MapPin },
    { to: '/dashboard/building/assets/f-a1', label: 'Penempatan Aset', icon: Activity },
    { to: '/dashboard/building/publish/f-b1', label: 'Finalisasi & Publikasi', icon: ClipboardCheck },
    { to: '/dashboard/building/qr-labels', label: 'Label QR Aset (PDF)', icon: QrCode },
  ],
  it: [
    { to: '/dashboard/it/users', label: 'Pengguna & Hak Akses', icon: Users },
    { to: '/dashboard/it/network-scan', label: 'Pemindaian Jaringan', icon: Network },
    { to: '/dashboard/it/integrations', label: 'Integrasi & API Key', icon: KeyRound },
    { to: '/dashboard/it/audit-log', label: 'Audit Log (Append-Only)', icon: ShieldAlert },
  ],
  exec: [
    { to: '/dashboard/exec', label: 'Ringkasan Eksekutif', icon: LayoutDashboard },
    { to: '/dashboard/exec/reports', label: 'Laporan Kinerja & Energi', icon: FileText },
  ],
};

const SECTION_LABELS: Record<DashboardSection, string> = {
  manager: 'Manajer Gedung (A-02)',
  building: 'Admin Gedung (A-04)',
  it: 'Admin IT (A-05)',
  exec: 'Pimpinan Gedung (A-06)',
};

export const DesktopShell: React.FC<DesktopShellProps> = ({
  section,
  title,
  subtitle,
  actions,
  children,
}) => {
  const location = useLocation();
  const { currentUser, logout } = useHyperview();

  return (
    <div className="min-h-screen flex bg-[#F6F6F6] text-[#262626]">
      <aside className="w-64 bg-[#1F3864] text-white flex flex-col shrink-0 no-print">
        <div className="p-5 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#2E5597] flex items-center justify-center font-bold text-lg">
              H
            </div>
            <div>
              <div className="font-bold tracking-tight leading-tight">Hyperview</div>
              <div className="text-[11px] text-white/70">{SECTION_LABELS[section]}</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS[section].map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/dashboard/manager' || item.to === '/dashboard/building' || item.to === '/dashboard/exec'
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to.split('/').slice(0, 4).join('/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-[#2E5597] text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2 text-xs">
          <div className="px-3 py-2 bg-white/5 rounded-lg">
            <div className="font-semibold truncate">{currentUser?.name ?? 'Mode Demo'}</div>
            <div className="text-white/60 truncate">{currentUser?.email ?? 'Pilih peran di Portal'}</div>
          </div>
          <div className="flex gap-1.5">
            <Link
              to="/"
              className="flex-1 text-center py-2 rounded-lg bg-white/10 hover:bg-white/20 font-medium"
            >
              Ganti Peran
            </Link>
            {currentUser && (
              <button
                onClick={logout}
                className="px-3 py-2 rounded-lg bg-white/10 hover:bg-[#C04842] transition-colors"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4 no-print">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#1F3864] truncate">{title}</h1>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>

        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
};
