import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, LogIn, ShieldCheck } from 'lucide-react';
import { useHyperview } from '../context/HyperviewContext';
import { UserRole } from '../types/hyperview';

const ROLE_HOME: Record<UserRole, string> = {
  penghuni: '/app/home',
  teknisi: '/tech/tasks',
  manajer: '/dashboard/manager',
  admin_gedung: '/dashboard/building',
  admin_it: '/dashboard/it/users',
  pimpinan: '/dashboard/exec',
};

const ROLE_INFO: Record<UserRole, { label: string; email: string }> = {
  penghuni: { label: 'Penghuni Gedung (A-01)', email: 'penghuni@hyperview.id' },
  teknisi: { label: 'Teknisi Lapangan (A-03)', email: 'teknisi@hyperview.id' },
  manajer: { label: 'Manajer Gedung (A-02)', email: 'manajer@hyperview.id' },
  admin_gedung: { label: 'Admin Gedung (A-04)', email: 'gedung@hyperview.id' },
  admin_it: { label: 'Admin IT (A-05 · 2FA)', email: 'adminit@hyperview.id' },
  pimpinan: { label: 'Pimpinan Gedung (A-06)', email: 'pimpinan@hyperview.id' },
};

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login } = useHyperview();

  const roleParam = (params.get('role') as UserRole) || 'manajer';
  const nextPath = params.get('next');
  const defaultEmail = ROLE_INFO[roleParam]?.email ?? '';

  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const res = login(email.trim(), password);
    if (!res.ok) {
      if (res.requires2FA) {
        navigate('/dashboard/it/login');
        return;
      }
      setError(res.error ?? 'Login gagal.');
      return;
    }

    if (res.user) {
      if (res.user.role === 'admin_it') {
        navigate('/dashboard/it/login');
        return;
      }
      const target = nextPath && nextPath.startsWith('/') ? nextPath : ROLE_HOME[res.user.role];
      navigate(target, { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[#1F3864] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-xl">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#1F3864] text-white flex items-center justify-center mx-auto font-bold text-xl">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1F3864]">Login Hyperview</h1>
          <p className="text-xs text-slate-500">
            {ROLE_INFO[roleParam]
              ? `Autentikasi diperlukan untuk ${ROLE_INFO[roleParam].label}`
              : 'Masuk dengan akun terdaftar untuk mengakses sistem'}
          </p>
        </div>

        {error && (
          <div className="bg-[#FDF1F0] border border-[#C04842]/30 text-[#C04842] text-xs font-medium px-3 py-2.5 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@hyperview.id"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2E5597]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2E5597]"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[#1F3864] hover:bg-[#2E5597] text-white font-semibold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <LogIn className="w-4 h-4" /> Masuk
          </button>
        </form>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600 space-y-1.5">
          <div className="font-semibold text-[#1F3864] flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Akun Demo (Sandi: password123)
          </div>
          <div className="grid grid-cols-1 gap-1">
            {(Object.keys(ROLE_INFO) as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setEmail(ROLE_INFO[role].email);
                  setPassword('password123');
                  setError('');
                }}
                className="text-left px-2 py-1 rounded hover:bg-[#E8EFF8] text-[#1F3864] transition-colors"
              >
                <strong>{ROLE_INFO[role].label}:</strong> {ROLE_INFO[role].email}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center">
          <Link to="/" className="text-xs font-semibold text-[#2E5597] hover:underline">
            ← Kembali ke Portal Hyperview
          </Link>
        </div>
      </div>
    </div>
  );
};
