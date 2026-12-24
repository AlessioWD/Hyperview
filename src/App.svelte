<script>
  import { onMount } from 'svelte';

  const STORAGE_KEY = 'hyperview_svelte_pwa_v1';

  const ROOMS = [
    { id: 'r-101', name: 'Ruang Kelas 101', floor: 'Lantai 1', qr: 'QR-AC-101', asset: 'AC Split Daikin 2PK' },
    { id: 'r-102', name: 'Lab Komputer A', floor: 'Lantai 1', qr: 'QR-LMP-102', asset: 'Panel Listrik & Lampu LED' },
    { id: 'r-201', name: 'Ruang Rapat Utama', floor: 'Lantai 2', qr: 'QR-PRJ-201', asset: 'Proyektor Epson Laser' },
    { id: 'r-202', name: 'Ruang Server IT', floor: 'Lantai 2', qr: 'QR-SRV-202', asset: 'Sensor Suhu & UPS 10kVA' },
  ];

  const DEMO_USERS = [
    { email: 'penghuni@hyperview.id', name: 'Budi Santoso', role: 'penghuni', label: 'Penghuni Gedung' },
    { email: 'teknisi@hyperview.id', name: 'Andi Wijaya', role: 'teknisi', label: 'Teknisi Lapangan' },
  ];

  let user = $state(null);
  let email = $state('penghuni@hyperview.id');
  let password = $state('password123');
  let loginError = $state('');

  let tab = $state('home'); // home | floorplan | qr | tickets | offline
  let isOffline = $state(false);
  let installPrompt = $state(null);
  let toast = $state('');

  let tickets = $state([
    {
      id: 'T-001',
      code: 'HV-2026-001',
      title: 'AC tidak dingin di Ruang 101',
      room: 'Ruang Kelas 101',
      qr: 'QR-AC-101',
      priority: 'tinggi',
      status: 'in_progress',
      rating: 0,
      note: 'Menunggu pengecekan tekanan freon.',
      createdAt: '24 Des 2026',
    },
    {
      id: 'T-002',
      code: 'HV-2026-002',
      title: 'Lampu koridor berkedip',
      room: 'Lab Komputer A',
      qr: 'QR-LMP-102',
      priority: 'sedang',
      status: 'closed',
      rating: 5,
      note: 'Trafo LED telah diganti.',
      createdAt: '23 Des 2026',
    },
  ]);

  let offlineQueue = $state([]);

  // Report form
  let selectedRoom = $state(ROOMS[0]);
  let reportTitle = $state('');
  let reportPriority = $state('sedang');
  let qrInput = $state('');
  let workNote = $state('');

  function showToast(msg) {
    toast = msg;
    setTimeout(() => {
      if (toast === msg) toast = '';
    }, 3000);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, tickets, offlineQueue }));
    } catch {}
  }

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved) {
        user = saved.user ?? null;
        if (Array.isArray(saved.tickets)) tickets = saved.tickets;
        if (Array.isArray(saved.offlineQueue)) offlineQueue = saved.offlineQueue;
      }
    } catch {}

    isOffline = !navigator.onLine;
    const onOnline = () => {
      isOffline = false;
      syncQueue();
    };
    const onOffline = () => {
      isOffline = true;
    };
    const onInstall = (e) => {
      e.preventDefault();
      installPrompt = e;
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onInstall);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onInstall);
    };
  });

  function handleLogin(e) {
    e.preventDefault();
    loginError = '';
    const found = DEMO_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found || password !== 'password123') {
      loginError = 'Email atau kata sandi salah. Gunakan akun demo (sandi: password123).';
      return;
    }
    user = found;
    tab = found.role === 'teknisi' ? 'tickets' : 'home';
    saveState();
    showToast(`Selamat datang, ${found.name}`);
  }

  function handleLogout() {
    user = null;
    saveState();
  }

  async function installPwa() {
    if (installPrompt) {
      await installPrompt.prompt();
      installPrompt = null;
    } else {
      showToast('Buka menu browser (⋮) lalu pilih "Install app".');
    }
  }

  function createReport(e) {
    e.preventDefault();
    if (!reportTitle.trim()) return;
    const newTicket = {
      id: `T-${Date.now()}`,
      code: `HV-2026-${String(tickets.length + 1).padStart(3, '0')}`,
      title: reportTitle.trim(),
      room: selectedRoom.name,
      qr: selectedRoom.qr,
      priority: reportPriority,
      status: 'reported',
      rating: 0,
      note: 'Laporan dikirim melalui Hyperview Mobile PWA.',
      createdAt: 'Hari ini',
    };

    if (isOffline) {
      offlineQueue = [newTicket, ...offlineQueue];
      showToast('Mode offline: laporan disimpan ke antrean lokal.');
    } else {
      tickets = [newTicket, ...tickets];
      showToast(`Tiket ${newTicket.code} berhasil dibuat!`);
    }
    reportTitle = '';
    tab = 'tickets';
    saveState();
  }

  function scanQrLookup() {
    const found = ROOMS.find((r) => r.qr.toLowerCase() === qrInput.trim().toLowerCase());
    if (!found) {
      showToast('Kode QR tidak ditemukan. Coba: QR-AC-101');
      return;
    }
    selectedRoom = found;
    tab = 'floorplan';
    showToast(`Aset ditemukan: ${found.asset}`);
  }

  function setRating(id, stars) {
    tickets = tickets.map((t) => (t.id === id ? { ...t, rating: stars } : t));
    saveState();
    showToast(`Terima kasih! Rating ${stars} bintang tersimpan.`);
  }

  function completeTicket(id) {
    const item = tickets.find((t) => t.id === id);
    if (!item) return;
    if (isOffline) {
      offlineQueue = [{ ...item, status: 'closed', note: workNote || 'Selesai (offline).' }, ...offlineQueue];
      showToast('Bukti disimpan di antrean offline.');
    } else {
      tickets = tickets.map((t) =>
        t.id === id ? { ...t, status: 'closed', note: workNote || 'Perbaikan selesai.' } : t
      );
      showToast(`Tiket ${item.code} ditutup.`);
    }
    workNote = '';
    saveState();
  }

  function syncQueue() {
    if (offlineQueue.length === 0) return;
    const count = offlineQueue.length;
    offlineQueue.forEach((q) => {
      const exists = tickets.some((t) => t.id === q.id);
      if (exists) {
        tickets = tickets.map((t) => (t.id === q.id ? q : t));
      } else {
        tickets = [q, ...tickets];
      }
    });
    offlineQueue = [];
    saveState();
    showToast(`${count} data offline berhasil disinkronkan!`);
  }
</script>

{#if !user}
  <div class="login-wrap">
    <div class="login-card">
      <div class="logo-box">H</div>
      <div style="text-align:center">
        <h1 style="font-size:20px;color:#1F3864">Hyperview Mobile PWA</h1>
        <p style="font-size:12px;color:#64748B;margin-top:4px">
          Ringan (Svelte 5 + Vite PWA) · Tanpa Flutter/Kotlin
        </p>
      </div>

      {#if loginError}
        <div style="background:#FDF1F0;color:#C04842;font-size:12px;padding:10px;border-radius:10px">
          {loginError}
        </div>
      {/if}

      <form onsubmit={handleLogin} style="display:flex;flex-direction:column;gap:10px">
        <div>
          <label class="label" for="email">Email</label>
          <input id="email" class="input" type="email" bind:value={email} required />
        </div>
        <div>
          <label class="label" for="pass">Kata Sandi</label>
          <input id="pass" class="input" type="password" bind:value={password} required />
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;margin-top:4px">
          Masuk ke Aplikasi
        </button>
      </form>

      <div class="card" style="background:#F8FAFC;padding:10px;gap:6px">
        <div style="font-size:11px;font-weight:700;color:#1F3864">Akun Demo (Sandi: password123):</div>
        {#each DEMO_USERS as u}
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            style="justify-content:flex-start"
            onclick={() => { email = u.email; password = 'password123'; }}
          >
            {u.label}: {u.email}
          </button>
        {/each}
      </div>

      <button type="button" class="btn btn-secondary" onclick={installPwa}>
        📲 Install ke Layar Utama (PWA)
      </button>
    </div>
  </div>
{:else}
  <div class="phone-shell">
    <header class="topbar">
      <div>
        <h1>Hyperview</h1>
        <div class="topbar-sub">{user.label} · {user.name}</div>
      </div>
      <div style="display:flex;gap:6px">
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          onclick={() => { isOffline = !isOffline; }}
          title="Toggle simulasi offline"
        >
          {isOffline ? 'Offline' : 'Online'}
        </button>
        <button type="button" class="btn btn-ghost btn-sm" onclick={handleLogout}>
          Keluar
        </button>
      </div>
    </header>

    {#if isOffline}
      <div class="offline-bar">
        <span>Mode Offline Aktif ({offlineQueue.length} antrean)</span>
        <button type="button" class="btn btn-sm" style="background:#262626;color:#fff" onclick={syncQueue}>
          Sinkron
        </button>
      </div>
    {/if}

    {#if toast}
      <div style="position:fixed;top:64px;left:50%;transform:translateX(-50%);background:#1F3864;color:#fff;padding:8px 14px;border-radius:10px;font-size:12px;font-weight:600;z-index:50;box-shadow:0 4px 12px rgba(0,0,0,0.2)">
        {toast}
      </div>
    {/if}

    <main class="content">
      {#if tab === 'home'}
        <div class="card" style="background:linear-gradient(135deg,#1F3864,#2E5597);color:#fff;border:none">
          <div style="font-size:12px;opacity:0.85">Halo, {user.name}</div>
          <div style="font-size:18px;font-weight:800">Laporkan kerusakan dalam 30 detik</div>
          <div style="display:flex;gap:8px;margin-top:4px">
            <button class="btn btn-sm" style="background:#fff;color:#1F3864" onclick={() => tab = 'floorplan'}>
              Pilih Denah
            </button>
            <button class="btn btn-sm btn-ghost" onclick={() => tab = 'qr'}>
              Scan QR
            </button>
          </div>
        </div>

        <div class="grid-2">
          <div class="stat-box">
            <div class="stat-val">{tickets.filter((t) => t.status !== 'closed').length}</div>
            <div class="stat-lbl">Tiket Aktif</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">{tickets.filter((t) => t.status === 'closed').length}</div>
            <div class="stat-lbl">Tiket Selesai</div>
          </div>
        </div>

        <div class="card">
          <div style="font-size:14px;font-weight:700;color:#1F3864">Install Aplikasi PWA</div>
          <p style="font-size:12px;color:#64748B">
            Ukuran bundle ultra-ringan berkat Svelte 5 + Vite PWA, bekerja offline dan langsung terpasang di HP.
          </p>
          <button class="btn btn-primary" onclick={installPwa}>
            Download / Install PWA
          </button>
        </div>
      {/if}

      {#if tab === 'floorplan'}
        <div class="card">
          <div style="font-size:14px;font-weight:700;color:#1F3864">Denah Digital Interaktif</div>
          <p style="font-size:12px;color:#64748B">Pilih ruangan untuk mengisi data aset otomatis:</p>
          <div class="floor-map">
            {#each ROOMS as room}
              <button
                type="button"
                class="room-btn {selectedRoom.id === room.id ? 'selected' : ''}"
                onclick={() => selectedRoom = room}
              >
                <div class="room-name">{room.name}</div>
                <div class="room-meta">{room.floor} · {room.qr}</div>
              </button>
            {/each}
          </div>
        </div>

        <form class="card" onsubmit={createReport}>
          <div style="font-size:14px;font-weight:700;color:#1F3864">Lapor Kerusakan</div>
          <div style="font-size:12px;color:#64748B">
            Aset: <strong>{selectedRoom.asset}</strong> ({selectedRoom.qr})
          </div>
          <div>
            <label class="label" for="title">Judul Kerusakan</label>
            <input id="title" class="input" bind:value={reportTitle} placeholder="Contoh: AC bocor di sudut ruangan" required />
          </div>
          <div>
            <label class="label" for="prio">Prioritas</label>
            <select id="prio" class="select" bind:value={reportPriority}>
              <option value="darurat">Darurat</option>
              <option value="tinggi">Mendesak / Tinggi</option>
              <option value="sedang">Biasa / Sedang</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary">Kirim Laporan</button>
        </form>
      {/if}

      {#if tab === 'qr'}
        <div class="card">
          <div style="font-size:14px;font-weight:700;color:#1F3864">Pemindaian QR Aset</div>
          <p style="font-size:12px;color:#64748B">
            Masukkan kode QR aset fisik (contoh demo: <code>QR-AC-101</code>, <code>QR-LMP-102</code>, <code>QR-PRJ-201</code>, <code>QR-SRV-202</code>).
          </p>
          <input class="input" bind:value={qrInput} placeholder="QR-AC-101" />
          <button class="btn btn-primary" onclick={scanQrLookup}>Validasi & Isi Otomatis</button>
        </div>
      {/if}

      {#if tab === 'tickets'}
        <div style="font-size:14px;font-weight:700;color:#1F3864">
          {user.role === 'teknisi' ? 'Daftar Tugas Teknisi' : 'Daftar Tiket Saya'}
        </div>

        {#each tickets as t (t.id)}
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:12px;font-weight:800;color:#1F3864">{t.code}</span>
              <span class="badge {t.status === 'closed' ? 'badge-ok' : t.priority === 'darurat' ? 'badge-danger' : 'badge-warn'}">
                {t.status}
              </span>
            </div>
            <div style="font-size:14px;font-weight:700">{t.title}</div>
            <div style="font-size:12px;color:#64748B">{t.room} · {t.qr} · {t.createdAt}</div>
            <div style="font-size:12px;color:#475569">{t.note}</div>

            {#if user.role === 'teknisi' && t.status !== 'closed'}
              <input class="input" bind:value={workNote} placeholder="Catatan perbaikan..." />
              <button class="btn btn-ok btn-sm" onclick={() => completeTicket(t.id)}>
                Tandai Selesai {isOffline ? '(Offline)' : ''}
              </button>
            {/if}

            {#if user.role === 'penghuni' && t.status === 'closed'}
              <div style="display:flex;align-items:center;justify-content:space-between">
                <span style="font-size:12px;font-weight:600;color:#1F3864">Rating:</span>
                <div class="stars">
                  {#each [1, 2, 3, 4, 5] as s}
                    <button
                      type="button"
                      class="star-btn {t.rating >= s ? 'filled' : ''}"
                      onclick={() => setRating(t.id, s)}
                    >★</button>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
        {/each}
      {/if}

      {#if tab === 'offline'}
        <div class="card">
          <div style="font-size:14px;font-weight:700;color:#1F3864">Antrean Offline ({offlineQueue.length})</div>
          <p style="font-size:12px;color:#64748B">
            Data yang disimpan saat tidak ada internet akan otomatis tersinkronkan saat koneksi kembali.
          </p>
          {#if offlineQueue.length === 0}
            <div style="font-size:12px;color:#64748B;text-align:center;padding:12px">
              Tidak ada antrean tertunda.
            </div>
          {:else}
            {#each offlineQueue as q}
              <div style="border:1px solid #E2E8F0;border-radius:10px;padding:10px;font-size:12px">
                <strong>{q.code}</strong> — {q.title}
              </div>
            {/each}
            <button class="btn btn-primary" onclick={syncQueue}>Sinkronkan Sekarang</button>
          {/if}
        </div>
      {/if}
    </main>

    <nav class="bottom-nav">
      <button class="nav-item {tab === 'home' ? 'active' : ''}" onclick={() => tab = 'home'}>
        <span>🏠</span><span>Beranda</span>
      </button>
      <button class="nav-item {tab === 'floorplan' ? 'active' : ''}" onclick={() => tab = 'floorplan'}>
        <span>🗺️</span><span>Denah</span>
      </button>
      <button class="nav-item {tab === 'qr' ? 'active' : ''}" onclick={() => tab = 'qr'}>
        <span>📷</span><span>QR</span>
      </button>
      <button class="nav-item {tab === 'tickets' ? 'active' : ''}" onclick={() => tab = 'tickets'}>
        <span>📋</span><span>Tiket</span>
      </button>
      <button class="nav-item {tab === 'offline' ? 'active' : ''}" onclick={() => tab = 'offline'}>
        <span>📶</span><span>Offline</span>
      </button>
    </nav>
  </div>
{/if}
