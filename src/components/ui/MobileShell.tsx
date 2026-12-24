import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  ClipboardList,
  History,
  Home,
  LogOut,
  Map,
  QrCode,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { useHyperview } from '../../context/HyperviewContext';

interface MobileShellProps {
  title: string;
  mode: 'occupant' | 'technician';
  showBack?: boolean;
  backTo?: string;
  children: React.ReactNode;
}

export const MobileShell: React.FC<MobileShellProps> = ({
  title,
  mode,
  showBack,
  backTo,
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isOffline, notifications, offlineQueue, logout } = useHyperview();

  const handleLogout = () => {
    logout();
    navigate(mode === 'occupant' ? '/app/login' : '/login?role=teknisi');
  };

  const unreadCount = notifications.filter(
    (n) => !n.read && (mode === 'occupant' ? n.role === 'penghuni' : n.role === 'teknisi')
  ).length;
  const queuedCount = offlineQueue.filter((q) => q.status !== 'synced').length;

  const occTabs = [
    { to: '/app/home', label: 'Beranda', icon: Home },
    { to: '/app/floorplan', label: 'Denah', icon: Map },
    { to: '/app/scan-qr', label: 'Scan QR', icon: QrCode },
    { to: '/app/tickets', label: 'Tiket', icon: ClipboardList },
    { to: '/app/notifications', label: 'Notif', icon: Bell, badge: unreadCount },
  ];

  const techTabs = [
    { to: '/tech/tasks', label: 'Tugas', icon: Wrench },
    { to: '/tech/offline-queue', label: 'Antrean', icon: WifiOff, badge: queuedCount },
    { to: '/tech/history', label: 'Riwayat', icon: History },
  ];

  const tabs = mode === 'occupant' ? occTabs : techTabs;

  return (
    <div className="min-h-screen bg-[#E9EDF2] py-0 sm:py-6 flex justify-center">
      <div className="mobile-frame w-full flex flex-col relative overflow-hidden sm:rounded-3xl border border-slate-200">
        <header className="bg-[#1F3864] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {showBack && (
              <button
                onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg hover:bg-white/10"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h1 className="font-semibold text-base truncate">{title}</h1>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              to="/"
              className="text-xs bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-lg whitespace-nowrap"
            >
              Portal
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-xs bg-white/15 hover:bg-[#C04842] px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors"
              title="Keluar"
              aria-label="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        {isOffline && (
          <div className="bg-[#D9A030] text-[#262626] px-4 py-2 text-xs font-semibold flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <WifiOff className="w-4 h-4" /> Mode Offline Aktif
            </span>
            <Link to="/tech/offline-queue" className="underline">
              Lihat Antrean ({queuedCount})
            </Link>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 pb-24 bg-[#F6F6F6]">{children}</main>

        <nav className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex items-center justify-around px-1 py-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = location.pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`relative min-h-[48px] min-w-[56px] flex flex-col items-center justify-center rounded-xl text-[11px] font-medium transition-colors ${
                  active ? 'text-[#1F3864] bg-[#E8EFF8]' : 'text-slate-500 hover:text-[#1F3864]'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span className="absolute top-1 right-2 bg-[#C04842] text-white text-[10px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                    {tab.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
