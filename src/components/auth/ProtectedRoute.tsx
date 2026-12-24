import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useHyperview } from '../../context/HyperviewContext';
import { UserRole } from '../../types/hyperview';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  loginPath?: string;
  children: React.ReactElement;
}

const ROLE_LABELS: Record<UserRole, string> = {
  penghuni: 'Penghuni Gedung',
  teknisi: 'Teknisi Lapangan',
  manajer: 'Manajer Gedung',
  admin_gedung: 'Admin Gedung',
  admin_it: 'Admin IT',
  pimpinan: 'Pimpinan Gedung',
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  loginPath,
  children,
}) => {
  const { currentUser, logout } = useHyperview();
  const location = useLocation();

  if (!currentUser) {
    const defaultLogin = allowedRoles.includes('admin_it')
      ? '/dashboard/it/login'
      : allowedRoles.includes('penghuni')
        ? '/app/login'
        : `/login?role=${allowedRoles[0]}&next=${encodeURIComponent(location.pathname)}`;
    return <Navigate to={loginPath ?? defaultLogin} replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return (
      <div className="min-h-screen bg-[#F6F6F6] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#FDF1F0] text-[#C04842] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#1F3864]">Akses Ditolak (RBAC)</h1>
          <p className="text-sm text-slate-600">
            Akun Anda saat ini masuk sebagai <strong>{ROLE_LABELS[currentUser.role]}</strong> ({currentUser.email}).
            Halaman ini hanya dapat diakses oleh{' '}
            <strong>{allowedRoles.map((r) => ROLE_LABELS[r]).join(', ')}</strong>.
          </p>
          <div className="flex gap-2 justify-center pt-2">
            <Link
              to="/"
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"
            >
              Ke Portal
            </Link>
            <button
              onClick={logout}
              className="px-4 py-2 rounded-lg bg-[#1F3864] text-white text-sm font-semibold hover:bg-[#2E5597]"
            >
              Ganti Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
};
