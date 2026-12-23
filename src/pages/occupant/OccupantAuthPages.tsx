import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, Map, QrCode, ShieldAlert } from 'lucide-react';
import { useHyperview } from '../../context/HyperviewContext';

// OCC-01: Splash Screen
export const OccSplashPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useHyperview();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentUser?.role === 'penghuni') navigate('/app/home');
      else navigate('/app/onboarding');
    }, 1000);
    return () => clearTimeout(timer);
  }, [currentUser, navigate]);

  return (
    <div className="min-h-screen bg-[#E9EDF2] flex justify-center sm:py-6">
      <div className="mobile-frame w-full bg-[#1F3864] text-white flex flex-col items-center justify-center p-8 sm:rounded-3xl">
        <div className="w-20 h-20 rounded-2xl bg-[#2E5597] flex items-center justify-center text-4xl font-bold shadow-lg mb-4">
          H
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Hyperview</h1>
        <p className="text-white/75 text-xs mt-1 text-center">
          Pelaporan Kerusakan Fasilitas &amp; Monitoring Gedung
        </p>
        <div className="mt-8 w-8 h-8 border-4 border-white/25 border-t-white rounded-full animate-spin" />
        <Link to="/app/onboarding" className="mt-8 text-xs text-white/70 underline">
          Lanjut sekarang
        </Link>
      </div>
    </div>
  );
};

// OCC-02: Onboarding
export const OccOnboardingPage: React.FC = () => {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const slides = [
    {
      title: 'Pilih Ruangan di Denah Digital',
      desc: 'Ketuk ruangan pada denah interaktif gedung untuk memilih lokasi kerusakan dengan cepat dan akurat.',
      icon: Map,
    },
    {
      title: 'Scan QR Aset atau Input Manual',
      desc: 'Pindai stiker QR pada unit AC, proyektor, atau lampu. Jika stiker rusak, tersedia input kode manual.',
      icon: QrCode,
    },
    {
      title: 'Lacak Status & Beri Rating',
      desc: 'Pantau linimasa perbaikan dari Reported hingga Closed dan berikan rating kepuasan layanan.',
      icon: CheckCircle2,
    },
  ];
  const SlideIcon = slides[step].icon;

  return (
    <div className="min-h-screen bg-[#E9EDF2] flex justify-center sm:py-6">
      <div className="mobile-frame w-full bg-white flex flex-col p-6 sm:rounded-3xl">
        <div className="flex justify-end">
          <button
            onClick={() => navigate('/app/login')}
            className="min-h-[44px] px-3 text-sm font-semibold text-slate-500 hover:text-[#1F3864]"
          >
            Lewati
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="w-24 h-24 rounded-3xl bg-[#E8EFF8] text-[#1F3864] flex items-center justify-center mb-6">
            <SlideIcon className="w-12 h-12" />
          </div>
          <h2 className="text-xl font-bold text-[#1F3864]">{slides[step].title}</h2>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">{slides[step].desc}</p>
          <div className="flex gap-2 mt-8">
            {slides.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all ${
                  i === step ? 'w-8 bg-[#1F3864]' : 'w-2 bg-slate-300'
                }`}
              />
            ))}
          </div>
        </div>
        <div className="space-y-2 pb-4">
          {step < slides.length - 1 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="w-full min-h-[48px] bg-[#1F3864] hover:bg-[#2E5597] text-white font-semibold rounded-xl"
            >
              Berikutnya
            </button>
          ) : (
            <button
              onClick={() => navigate('/app/login')}
              className="w-full min-h-[48px] bg-[#1F3864] hover:bg-[#2E5597] text-white font-semibold rounded-xl"
            >
              Mulai Gunakan Aplikasi
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// OCC-03: Masuk Aplikasi (Login + ATR-07 lockout 15m setelah 5x gagal)
export const OccLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useHyperview();
  const [email, setEmail] = useState('penghuni@hyperview.id');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(email, password);
    if (!res.ok) {
      setError(res.error || 'Gagal masuk.');
      return;
    }
    if (res.user?.role === 'teknisi') navigate('/tech/tasks');
    else if (res.user?.role === 'manajer') navigate('/dashboard/manager');
    else navigate('/app/home');
  };

  return (
    <div className="min-h-screen bg-[#E9EDF2] flex justify-center sm:py-6">
      <div className="mobile-frame w-full bg-white flex flex-col p-6 sm:rounded-3xl">
        <div className="mt-8 mb-6 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1F3864] text-white flex items-center justify-center text-2xl font-bold mb-3">
            H
          </div>
          <h1 className="text-xl font-bold text-[#1F3864]">Masuk Aplikasi Hyperview</h1>
          <p className="text-xs text-slate-500 mt-1">Gunakan akun Penghuni atau Teknisi</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FDF1F0] border border-[#C04842]/40 text-[#C04842] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#262626] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              placeholder="nama@hyperview.id"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#262626] mb-1">Kata Sandi</label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] pl-3 pr-10 rounded-xl border border-slate-300 text-sm"
                required
              />
              <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] bg-[#1F3864] hover:bg-[#2E5597] text-white font-semibold rounded-xl"
          >
            Masuk
          </button>
        </form>

        <div className="mt-5 p-3 rounded-xl bg-[#FEF6E7] border border-[#D9A030]/40 text-[11px] text-[#9A6B12] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Keamanan <strong>ATR-07</strong>: Akun akan dikunci sementara selama 15 menit setelah 5× percobaan gagal berturut-turut.
          </span>
        </div>

        <div className="mt-auto pt-6 text-center text-xs text-slate-500">
          <Link to="/" className="text-[#2E5597] font-semibold hover:underline">
            ← Kembali ke Portal Pilihan Peran
          </Link>
        </div>
      </div>
    </div>
  );
};
