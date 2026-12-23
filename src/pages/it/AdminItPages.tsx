import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  KeyRound,
  Network,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { DesktopShell } from '../../components/ui/DesktopShell';
import { formatDateTimeID } from '../../components/ui/Badges';
import { useHyperview } from '../../context/HyperviewContext';
import { UserRole } from '../../types/hyperview';

// ADT-01: Login Admin & 2FA TOTP 6 digit (ATR-06)
export const AdtLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, verify2FA } = useHyperview();
  const [step, setStep] = useState<'creds' | 'otp'>('creds');
  const [email, setEmail] = useState('adminit@hyperview.id');
  const [password, setPassword] = useState('password123');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const handleCreds = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(email, password, 'admin_it');
    if (!res.ok) {
      setError(res.error || 'Login gagal.');
      return;
    }
    if (res.requires2FA) {
      setStep('otp');
    } else {
      navigate('/dashboard/it/users');
    }
  };

  const handleOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = verify2FA(email, otp);
    if (!res.ok) {
      setError(res.error || 'OTP salah.');
      return;
    }
    navigate('/dashboard/it/users');
  };

  return (
    <div className="min-h-screen bg-[#1F3864] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-8 space-y-5 shadow-2xl">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#1F3864] text-white flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1F3864]">Login Admin IT &amp; 2FA (ADT-01)</h1>
          <p className="text-xs text-slate-500">
            {step === 'creds' ? 'Langkah 1: Kredensial Administrator' : 'Langkah 2: Verifikasi TOTP 6 Digit (ATR-06)'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FDF1F0] border border-[#C04842]/40 text-xs text-[#C04842] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 'creds' ? (
          <form onSubmit={handleCreds} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Email Admin IT</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kata Sandi</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                required
              />
            </div>
            <button type="submit" className="w-full py-3 bg-[#1F3864] text-white font-bold rounded-xl text-sm">
              Lanjut ke Verifikasi 2FA
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtp} className="space-y-4">
            <div className="p-3 rounded-xl bg-[#E8EFF8] text-xs text-[#1F3864]">
              Untuk prototipe, masukkan kode OTP dummy: <strong>123456</strong>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kode TOTP 6 Digit</label>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                placeholder="123456"
                className="w-full px-3 py-3 rounded-xl border border-slate-300 text-center font-mono text-xl tracking-[0.4em]"
                required
              />
            </div>
            <button type="submit" className="w-full py-3 bg-[#226646] text-white font-bold rounded-xl text-sm">
              Verifikasi &amp; Masuk Dashboard IT
            </button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link to="/" className="text-[#2E5597] font-semibold hover:underline">
            ← Kembali ke Portal
          </Link>
        </div>
      </div>
    </div>
  );
};

// ADT-02 & ADT-03: Pengguna & Hak Akses + Modal Tambah Pengguna dengan Validasi Duplikat Email
export const AdtUsersPage: React.FC = () => {
  const { users, addUser, toggleUserActive } = useHyperview();
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('penghuni');
  const [department, setDepartment] = useState('');
  const [modalError, setModalError] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    const res = addUser({
      name: name.trim(),
      email: email.trim(),
      password: 'password123',
      role,
      active: true,
      department: department.trim() || 'Umum',
    });
    if (!res.ok) {
      setModalError(res.error || 'Gagal menambah pengguna.');
      return;
    }
    setShowModal(false);
    setName('');
    setEmail('');
    setDepartment('');
  };

  return (
    <DesktopShell
      section="it"
      title="Pengguna & Hak Akses (RBAC)"
      subtitle="Kelola akun multi-peran dan status aktif/nonaktif (ADT-02)"
      actions={
        <button
          onClick={() => {
            setModalError('');
            setShowModal(true);
          }}
          className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" /> Tambah Pengguna
        </button>
      }
    >
      <div className="bg-white rounded-xl border border-slate-200 p-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
              <th className="py-2">Nama</th>
              <th className="py-2">Email</th>
              <th className="py-2">Peran</th>
              <th className="py-2">Unit</th>
              <th className="py-2">Status</th>
              <th className="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 font-semibold text-[#1F3864]">{u.name}</td>
                <td className="py-3 text-xs font-mono text-slate-600">{u.email}</td>
                <td className="py-3 text-xs uppercase font-bold text-[#2E5597]">{u.role}</td>
                <td className="py-3 text-xs text-slate-500">{u.department ?? '-'}</td>
                <td className="py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      u.active ? 'bg-[#EAF4EE] text-[#226646]' : 'bg-[#FDF1F0] text-[#C04842]'
                    }`}
                  >
                    {u.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="py-3 text-right">
                  <button
                    onClick={() => toggleUserActive(u.id)}
                    className="text-xs font-semibold text-[#1F3864] hover:underline"
                  >
                    {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAdd} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-[#1F3864]">Tambah Pengguna Baru (ADT-03)</h3>
            {modalError && (
              <div className="p-3 rounded-xl bg-[#FDF1F0] border border-[#C04842]/40 text-xs text-[#C04842]">
                {modalError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Lengkap *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Peran</label>
              <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                <option value="penghuni">Penghuni (A-01)</option>
                <option value="manajer">Manajer Gedung (A-02)</option>
                <option value="teknisi">Teknisi (A-03)</option>
                <option value="admin_gedung">Admin Gedung (A-04)</option>
                <option value="admin_it">Admin IT (A-05)</option>
                <option value="pimpinan">Pimpinan (A-06)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unit / Departemen</label>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm font-semibold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-bold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </DesktopShell>
  );
};

// ADT-04: Pemindaian Jaringan & Aset IT
export const AdtNetworkScanPage: React.FC = () => {
  const { networkDevices, registerNetworkDevice } = useHyperview();
  const [subnet, setSubnet] = useState('10.10.1.0/24');
  const [scanning, setScanning] = useState(false);

  const runScan = () => {
    setScanning(true);
    setTimeout(() => setScanning(false), 900);
  };

  return (
    <DesktopShell
      section="it"
      title="Pemindaian Jaringan & Aset IT"
      subtitle="Deteksi perangkat aktif/offline pada subnet gedung (ADT-04)"
    >
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex gap-3 max-w-lg">
          <input
            value={subnet}
            onChange={(e) => setSubnet(e.target.value)}
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
          />
          <button
            onClick={runScan}
            className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold flex items-center gap-2"
          >
            <Network className="w-4 h-4" />
            {scanning ? 'Memindai...' : 'Scan Subnet'}
          </button>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500 border-b">
              <th className="py-2">IP Address</th>
              <th className="py-2">Hostname</th>
              <th className="py-2">Tipe</th>
              <th className="py-2">Status</th>
              <th className="py-2">Latensi</th>
              <th className="py-2 text-right">Aset</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {networkDevices.map((d) => (
              <tr key={d.id}>
                <td className="py-3 font-mono text-xs">{d.ip}</td>
                <td className="py-3 font-semibold text-[#1F3864]">{d.hostname}</td>
                <td className="py-3 text-xs">{d.type}</td>
                <td className="py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      d.status === 'online' ? 'bg-[#EAF4EE] text-[#226646]' : 'bg-[#FDF1F0] text-[#C04842]'
                    }`}
                  >
                    {d.status}
                  </span>
                </td>
                <td className="py-3 text-xs font-mono">{d.status === 'online' ? `${d.latencyMs} ms` : '-'}</td>
                <td className="py-3 text-right">
                  {d.registered ? (
                    <span className="text-xs font-semibold text-[#226646]">Terdaftar</span>
                  ) : (
                    <button
                      onClick={() => registerNetworkDevice(d.id)}
                      className="px-3 py-1 bg-[#E8EFF8] text-[#1F3864] rounded-lg text-xs font-bold"
                    >
                      Daftarkan Aset
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DesktopShell>
  );
};

// ADT-05: Integrasi & API Key
export const AdtIntegrationsPage: React.FC = () => {
  const [tested, setTested] = useState<string | null>(null);
  const { addAuditLog } = useHyperview();

  const testConn = (name: string) => {
    setTested(`${name}: Koneksi berhasil (200 OK · latensi 42 ms)`);
    addAuditLog('INTEGRATION_TEST', name, `Uji koneksi ${name} berhasil.`);
  };

  return (
    <DesktopShell
      section="it"
      title="Integrasi & API Key"
      subtitle="Konfigurasi layanan FCM, MQTT Broker IoT, dan Webhook (ADT-05)"
    >
      <div className="max-w-2xl space-y-4">
        {tested && (
          <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#226646]/30 text-xs text-[#226646] flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4" /> {tested}
          </div>
        )}
        {[
          { name: 'Firebase Cloud Messaging (FCM)', placeholder: 'AAAA...mock-fcm-server-key' },
          { name: 'MQTT Broker IoT (EMQX / Mosquitto)', placeholder: 'mqtts://broker.hyperview.id:8883' },
          { name: 'Webhook Notifikasi Eksternal', placeholder: 'https://hooks.hyperview.id/alerts' },
        ].map((item) => (
          <div key={item.name} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-[#1F3864]">
              <KeyRound className="w-4 h-4" /> {item.name}
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                defaultValue={item.placeholder}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
              <button
                onClick={() => testConn(item.name)}
                className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-xs font-bold"
              >
                Uji Koneksi
              </button>
            </div>
          </div>
        ))}
      </div>
    </DesktopShell>
  );
};

// ADT-06: Audit Log Append-Only (ATR-08 — tanpa tombol Edit/Hapus)
export const AdtAuditLogPage: React.FC = () => {
  const { auditLogs } = useHyperview();
  const [query, setQuery] = useState('');

  const filtered = auditLogs.filter(
    (l) =>
      l.actorName.toLowerCase().includes(query.toLowerCase()) ||
      l.action.toLowerCase().includes(query.toLowerCase()) ||
      l.target.toLowerCase().includes(query.toLowerCase())
  );

  const exportCsv = () => {
    const rows = [
      ['Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Detail'].join(','),
      ...filtered.map((l) =>
        [l.timestamp, l.actorName, l.actorRole, l.action, l.target, `"${l.detail}"`].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hyperview-audit-log.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DesktopShell
      section="it"
      title="Audit Log (Append-Only)"
      subtitle="Catatan baca-saja tanpa tombol Edit/Hapus sesuai aturan ATR-08 (ADT-06)"
      actions={
        <button
          onClick={exportCsv}
          className="px-4 py-2 bg-[#1F3864] text-white rounded-lg text-sm font-semibold flex items-center gap-2"
        >
          <Download className="w-4 h-4" /> Ekspor CSV
        </button>
      }
    >
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter aktor, aksi, atau target..."
          className="w-full max-w-md px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b">
                <th className="py-2 pr-3">Waktu</th>
                <th className="py-2 pr-3">Aktor</th>
                <th className="py-2 pr-3">Aksi</th>
                <th className="py-2 pr-3">Target</th>
                <th className="py-2">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-3 font-mono whitespace-nowrap">{formatDateTimeID(l.timestamp)}</td>
                  <td className="py-2.5 pr-3 font-semibold text-[#1F3864]">{l.actorName}</td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-[#2E5597]">{l.action}</td>
                  <td className="py-2.5 pr-3 font-mono">{l.target}</td>
                  <td className="py-2.5 text-slate-600">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DesktopShell>
  );
};
