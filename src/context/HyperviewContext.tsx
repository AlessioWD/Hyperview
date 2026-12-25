import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, sbInsertAuditLog, sbSelect, sbUpsert } from '../lib/supabase';
import {
  AppNotification,
  Asset,
  AuditLogEntry,
  Building,
  NetworkDevice,
  OfflineQueueItem,
  Room,
  SparePart,
  Ticket,
  TicketCategory,
  TicketPriority,
  User,
  UserRole,
} from '../types/hyperview';
import {
  generateTicketCode,
  INITIAL_ASSETS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BUILDINGS,
  INITIAL_NETWORK_DEVICES,
  INITIAL_NOTIFICATIONS,
  INITIAL_TICKETS,
  INITIAL_USERS,
  SLA_BY_PRIORITY,
} from '../data/mockData';

const STORAGE_KEY = 'hyperview_prototype_state_v1';

interface LoginResult {
  ok: boolean;
  error?: string;
  requires2FA?: boolean;
  lockedUntil?: number;
  user?: User;
}

interface CreateTicketInput {
  title: string;
  description: string;
  category: TicketCategory;
  buildingName: string;
  floorName: string;
  roomId: string;
  roomName: string;
  assetId: string;
  assetQr: string;
  assetName: string;
  photosBefore: string[];
  priority?: TicketPriority;
  source?: 'manual' | 'iot_alarm';
}

interface SubmitEvidenceInput {
  ticketId: string;
  actionNote: string;
  spareParts: SparePart[];
  finalCondition: string;
  photosAfter: string[];
}

interface PersistedState {
  currentUser: User | null;
  users: User[];
  buildings: Building[];
  assets: Asset[];
  tickets: Ticket[];
  notifications: AppNotification[];
  offlineQueue: OfflineQueueItem[];
  auditLogs: AuditLogEntry[];
  networkDevices: NetworkDevice[];
  isOffline: boolean;
  failedAttempts: Record<string, number>;
  lockedUntil: Record<string, number>;
}

const DEFAULT_STATE: PersistedState = {
  currentUser: null,
  users: INITIAL_USERS,
  buildings: INITIAL_BUILDINGS,
  assets: INITIAL_ASSETS,
  tickets: INITIAL_TICKETS,
  notifications: INITIAL_NOTIFICATIONS,
  offlineQueue: [],
  auditLogs: INITIAL_AUDIT_LOGS,
  networkDevices: INITIAL_NETWORK_DEVICES,
  isOffline: false,
  failedAttempts: {},
  lockedUntil: {},
};

interface HyperviewContextValue extends PersistedState {
  login: (email: string, password: string, expectedRoleGroup?: 'admin_it' | 'any') => LoginResult;
  verify2FA: (email: string, otp: string) => { ok: boolean; error?: string; user?: User };
  logout: () => void;
  setOfflineMode: (offline: boolean) => void;
  createTicket: (input: CreateTicketInput) => Ticket;
  validateTicket: (ticketId: string, decision: 'accept' | 'reject', reason?: string) => void;
  assignTicket: (ticketId: string, priority: TicketPriority, technicianId: string, fastTrack?: boolean) => void;
  startTicketWork: (ticketId: string, scannedQr: string) => { ok: boolean; error?: string };
  markWaitingParts: (ticketId: string, note: string) => void;
  submitEvidence: (input: SubmitEvidenceInput) => { mode: 'online' | 'queued' };
  syncOfflineQueue: () => { synced: number; failed: number };
  reviewTicket: (ticketId: string, decision: 'close' | 'revise', note?: string) => void;
  rateTicket: (ticketId: string, score: number, comment?: string) => void;
  markNotificationRead: (id: string) => void;
  addUser: (user: Omit<User, 'id'>) => { ok: boolean; error?: string };
  toggleUserActive: (userId: string) => void;
  registerNetworkDevice: (deviceId: string) => void;
  addAuditLog: (action: string, target: string, detail: string) => void;
  triggerIoTAlarm: (assetId: string, valueText: string) => Ticket;
  publishFloor: (buildingId: string, floorId: string) => void;
  updateFloorRooms: (floorId: string, rooms: Room[]) => Promise<void>;
  saveFloorAssetsToCloud: (updatedAssets: Asset[]) => Promise<void>;
  resetFloorplans: () => void;
  resetDemoData: () => void;
  findAssetByQr: (qr: string) => Asset | undefined;
}

const HyperviewContext = createContext<HyperviewContextValue | null>(null);

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return { ...DEFAULT_STATE, ...parsed };
  } catch {
    return DEFAULT_STATE;
  }
}

export const HyperviewProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const syncTimerRef = useRef<number | null>(null);
  const hasHydratedCloudRef = useRef(false);
  const isPullingRef = useRef(false);

  // Pull shared cloud data from Supabase on mount and every 5 seconds
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const pullFromCloud = async () => {
      if (isPullingRef.current || !navigator.onLine) return;
      isPullingRef.current = true;
      try {
        const [
          cloudTickets,
          cloudNotifications,
          cloudAuditLogs,
          cloudBuildings,
        ] = await Promise.all([
          sbSelect<Record<string, any>>('hv_tickets', 'order=updated_at.desc'),
          sbSelect<Record<string, any>>('hv_notifications', 'order=created_at.desc'),
          sbSelect<Record<string, any>>('hv_audit_logs', 'order=created_at.desc'),
          sbSelect<Record<string, any>>('hv_buildings'),
        ]);

        setState((prev) => {
          const nextTickets: Ticket[] =
            cloudTickets.length > 0
              ? cloudTickets.map((t) => ({
                  id: t.id,
                  code: t.code,
                  title: t.title,
                  description: t.description ?? '',
                  category: t.category as TicketCategory,
                  priority: t.priority as TicketPriority,
                  slaHours:
                    t.priority === 'darurat' ? 2 : t.priority === 'tinggi' ? 6 : 24,
                  slaDeadline:
                    prev.tickets.find((x) => x.id === t.id)?.slaDeadline ??
                    new Date(Date.now() + 6 * 3600_000).toISOString(),
                  status: t.status,
                  buildingName: t.building_name,
                  floorName: t.floor_name,
                  roomId: t.room_id,
                  roomName: t.room_name,
                  assetId: t.asset_id,
                  assetQr: t.asset_qr,
                  assetName: t.asset_name,
                  reporterId: t.reporter_id ?? 'u-occ-1',
                  reporterName:
                    prev.users.find((u) => u.id === t.reporter_id)?.name ??
                    prev.tickets.find((x) => x.id === t.id)?.reporterName ??
                    'Penghuni Gedung',
                  technicianId: t.assigned_technician_id ?? undefined,
                  technicianName: t.assigned_technician_id
                    ? prev.users.find((u) => u.id === t.assigned_technician_id)?.name
                    : undefined,
                  source: (t.source ?? 'manual') as 'manual' | 'iot_alarm',
                  photosBefore: Array.isArray(t.photos_before) ? t.photos_before : [],
                  photosAfter: Array.isArray(t.photos_after) ? t.photos_after : [],
                  spareParts: Array.isArray(t.spare_parts) ? t.spare_parts : [],
                  actionNote: t.action_note ?? undefined,
                  revisionNote: t.revision_note ?? undefined,
                  rejectionReason: t.rejection_reason ?? undefined,
                  rating: t.rating ?? undefined,
                  timeline: Array.isArray(t.timeline) ? t.timeline : [],
                  createdAt: t.created_at ?? new Date().toISOString(),
                  updatedAt: t.updated_at ?? new Date().toISOString(),
                }))
              : prev.tickets;

          const nextNotifs: AppNotification[] =
            cloudNotifications.length > 0
              ? cloudNotifications.map((n) => ({
                  id: n.id,
                  role: n.role as UserRole,
                  title: n.title,
                  message: n.message,
                  read: Boolean(n.read),
                  ticketCode: n.ticket_id ?? undefined,
                  severity: 'info',
                  createdAt: n.created_at ?? new Date().toISOString(),
                }))
              : prev.notifications;

          const nextAudit: AuditLogEntry[] =
            cloudAuditLogs.length > 0
              ? cloudAuditLogs.map((l) => ({
                  id: l.id,
                  timestamp: l.created_at ?? new Date().toISOString(),
                  actorName: l.actor_email ?? 'Sistem',
                  actorRole: (l.actor_role ?? 'admin_it') as UserRole,
                  action: l.action,
                  target: l.target,
                  detail: l.detail,
                }))
              : prev.auditLogs;

          const nextBuildings: Building[] =
            cloudBuildings.length > 0
              ? cloudBuildings.map((b) => ({
                  id: b.id,
                  name: b.name,
                  address: b.address,
                  floors: Array.isArray(b.floors) ? b.floors : [],
                }))
              : prev.buildings;

          return {
            ...prev,
            buildings: nextBuildings,
            tickets: nextTickets,
            notifications: nextNotifs,
            auditLogs: nextAudit,
          };
        });
      } catch {
        // Keep local cache if offline or temporary network error
      } finally {
        hasHydratedCloudRef.current = true;
        isPullingRef.current = false;
      }
    };

    pullFromCloud();
    const interval = window.setInterval(pullFromCloud, 5000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors in demo
    }

    if (!isSupabaseConfigured || !hasHydratedCloudRef.current) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      // Sync all 6-role collections to Supabase cloud tables
      sbUpsert(
        'hv_users',
        state.users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          active: u.active,
          requires_2fa: Boolean(u.requires2FA),
          department: u.department ?? null,
        }))
      ).catch(() => {});

      sbUpsert(
        'hv_buildings',
        state.buildings.map((b) => ({
          id: b.id,
          name: b.name,
          address: b.address,
          floors: b.floors,
        }))
      ).catch(() => {});

      sbUpsert(
        'hv_assets',
        state.assets.map((a) => ({
          id: a.id,
          qr_code: a.qrCode,
          name: a.name,
          category: a.category,
          building_id: a.buildingId,
          floor_id: a.floorId,
          room_id: a.roomId,
          room_name: a.roomName,
          x: a.x,
          y: a.y,
          sensor_telemetry: a.sensorValue ? { value: a.sensorValue, lastSeen: a.lastSeen ?? null } : null,
          status: a.status,
        }))
      ).catch(() => {});

      sbUpsert(
        'hv_tickets',
        state.tickets.map((t) => ({
          id: t.id,
          code: t.code,
          title: t.title,
          description: t.description ?? '',
          category: t.category,
          priority: t.priority,
          status: t.status,
          building_name: t.buildingName,
          floor_name: t.floorName,
          room_id: t.roomId,
          room_name: t.roomName,
          asset_id: t.assetId,
          asset_qr: t.assetQr,
          asset_name: t.assetName,
          reporter_id: t.reporterId ?? null,
          assigned_technician_id: t.technicianId ?? null,
          source: t.source ?? 'manual',
          photos_before: t.photosBefore ?? [],
          photos_after: t.photosAfter ?? [],
          spare_parts: t.spareParts ?? [],
          action_note: t.actionNote ?? null,
          revision_note: t.revisionNote ?? null,
          rejection_reason: t.rejectionReason ?? null,
          rating: t.rating ?? null,
          timeline: t.timeline ?? [],
        }))
      ).catch(() => {});

      sbUpsert(
        'hv_notifications',
        state.notifications.map((n) => ({
          id: n.id,
          role: n.role ?? 'penghuni',
          title: n.title,
          message: n.message,
          read: n.read,
          ticket_id: n.ticketCode ?? null,
        }))
      ).catch(() => {});

      sbUpsert(
        'hv_network_devices',
        state.networkDevices.map((d) => ({
          id: d.id,
          ip: d.ip,
          mac: d.ip,
          hostname: d.hostname,
          device_type: d.type,
          registered: d.registered,
        }))
      ).catch(() => {});
    }, 600);
  }, [state]);

  const appendAudit = (prev: PersistedState, action: string, target: string, detail: string, actor?: User | null): AuditLogEntry[] => {
    const actorUser = actor ?? prev.currentUser;
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      actorName: actorUser?.name ?? 'Sistem',
      actorRole: actorUser?.role ?? 'admin_it',
      action,
      target,
      detail,
    };
    if (isSupabaseConfigured) {
      sbInsertAuditLog({
        id: entry.id,
        actor_email: actorUser?.email ?? 'system@hyperview.id',
        actor_role: entry.actorRole,
        action: entry.action,
        target: entry.target,
        detail: entry.detail,
      }).catch(() => {});
    }
    return [entry, ...prev.auditLogs];
  };

  const addAuditLog = (action: string, target: string, detail: string) => {
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev, action, target, detail),
    }));
  };

  const login = (email: string, password: string, expectedRoleGroup: 'admin_it' | 'any' = 'any'): LoginResult => {
    const normalized = email.trim().toLowerCase();
    const lockTime = state.lockedUntil[normalized];
    if (lockTime && Date.now() < lockTime) {
      return {
        ok: false,
        lockedUntil: lockTime,
        error: 'Akun terkunci sementara selama 15 menit karena 5× gagal masuk (ATR-07).',
      };
    }

    const user = state.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user || user.password !== password) {
      const nextCount = (state.failedAttempts[normalized] ?? 0) + 1;
      const shouldLock = nextCount >= 5;
      const until = shouldLock ? Date.now() + 15 * 60_000 : 0;
      setState((prev) => ({
        ...prev,
        failedAttempts: { ...prev.failedAttempts, [normalized]: shouldLock ? 0 : nextCount },
        lockedUntil: shouldLock ? { ...prev.lockedUntil, [normalized]: until } : prev.lockedUntil,
      }));
      return {
        ok: false,
        error: shouldLock
          ? '5× percobaan gagal berturut-turut. Akun dikunci sementara 15 menit (ATR-07).'
          : `Email atau kata sandi salah. Percobaan ${nextCount}/5.`,
      };
    }

    if (!user.active) {
      return { ok: false, error: 'Akun ini sedang dinonaktifkan oleh Admin IT.' };
    }

    if (expectedRoleGroup === 'admin_it' && user.role !== 'admin_it') {
      return { ok: false, error: 'Akun ini bukan peran Admin IT.' };
    }

    if (user.requires2FA || user.role === 'admin_it') {
      return { ok: true, requires2FA: true, user };
    }

    setState((prev) => ({
      ...prev,
      currentUser: user,
      failedAttempts: { ...prev.failedAttempts, [normalized]: 0 },
      auditLogs: appendAudit(prev, 'AUTH_LOGIN', user.email, `Login berhasil sebagai ${user.role}.`, user),
    }));
    return { ok: true, user };
  };

  const verify2FA = (email: string, otp: string) => {
    const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) return { ok: false, error: 'Pengguna tidak ditemukan.' };
    if (otp.trim() !== '123456') {
      return { ok: false, error: 'Kode OTP tidak valid. Untuk prototipe gunakan kode 123456.' };
    }
    setState((prev) => ({
      ...prev,
      currentUser: user,
      failedAttempts: { ...prev.failedAttempts, [user.email.toLowerCase()]: 0 },
      auditLogs: appendAudit(prev, 'AUTH_2FA_VERIFIED', user.email, 'Verifikasi 2FA TOTP 6 digit berhasil.', user),
    }));
    return { ok: true, user };
  };

  const logout = () => {
    setState((prev) => ({
      ...prev,
      auditLogs: prev.currentUser
        ? appendAudit(prev, 'AUTH_LOGOUT', prev.currentUser.email, 'Pengguna keluar dari sesi.')
        : prev.auditLogs,
      currentUser: null,
    }));
  };

  const setOfflineMode = (offline: boolean) => {
    setState((prev) => ({ ...prev, isOffline: offline }));
  };

  const findAssetByQr = (qr: string) => {
    const clean = qr.trim().toUpperCase();
    return state.assets.find((a) => a.qrCode.toUpperCase() === clean || a.id.toUpperCase() === clean);
  };

  const createTicket = (input: CreateTicketInput): Ticket => {
    const code = generateTicketCode(state.tickets.length);
    const priority = input.priority ?? 'sedang';
    const slaHours = SLA_BY_PRIORITY[priority];
    const now = new Date().toISOString();
    const ticket: Ticket = {
      id: `tk-${Date.now()}`,
      code,
      title: input.title,
      description: input.description,
      category: input.category,
      priority,
      slaHours,
      slaDeadline: new Date(Date.now() + slaHours * 3600_000).toISOString(),
      status: 'reported',
      buildingName: input.buildingName,
      floorName: input.floorName,
      roomId: input.roomId,
      roomName: input.roomName,
      assetId: input.assetId,
      assetQr: input.assetQr,
      assetName: input.assetName,
      reporterId: state.currentUser?.id ?? 'u-occ-1',
      reporterName: state.currentUser?.name ?? 'Nadia Kusuma',
      photosBefore: input.photosBefore,
      photosAfter: [],
      source: input.source ?? 'manual',
      createdAt: now,
      updatedAt: now,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          timestamp: now,
          status: 'reported',
          title: 'Laporan kerusakan dikirim',
          actor: state.currentUser?.name ?? 'Nadia Kusuma',
          note: 'Menunggu validasi Manajer Gedung',
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      tickets: [ticket, ...prev.tickets],
      notifications: [
        {
          id: `n-${Date.now()}`,
          role: 'manajer',
          title: 'Laporan Baru Masuk',
          message: `${ticket.code}: ${ticket.title} di ${ticket.roomName}`,
          ticketCode: ticket.code,
          read: false,
          severity: 'info',
          createdAt: now,
        },
        ...prev.notifications,
      ],
      auditLogs: appendAudit(prev, 'TICKET_CREATE', ticket.code, `Membuat tiket baru untuk aset ${ticket.assetQr}.`),
    }));

    return ticket;
  };

  const validateTicket = (ticketId: string, decision: 'accept' | 'reject', reason?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const tickets = prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        if (decision === 'reject') {
          return {
            ...t,
            status: 'rejected' as const,
            rejectionReason: reason || 'Data laporan tidak lengkap.',
            updatedAt: now,
            timeline: [
              ...t.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: now,
                status: 'rejected' as const,
                title: 'Laporan ditolak oleh Manajer Gedung',
                actor: prev.currentUser?.name ?? 'Budi Santoso',
                note: reason || 'Data laporan tidak lengkap.',
              },
            ],
          };
        }
        return {
          ...t,
          updatedAt: now,
          timeline: [
            ...t.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              status: 'note' as const,
              title: 'Laporan divalidasi, siap ditugaskan',
              actor: prev.currentUser?.name ?? 'Budi Santoso',
            },
          ],
        };
      });
      const target = prev.tickets.find((t) => t.id === ticketId);
      return {
        ...prev,
        tickets,
        auditLogs: appendAudit(
          prev,
          decision === 'accept' ? 'TICKET_VALIDATE' : 'TICKET_REJECT',
          target?.code ?? ticketId,
          decision === 'accept' ? 'Validasi diterima.' : `Laporan ditolak: ${reason}`
        ),
      };
    });
  };

  const assignTicket = (ticketId: string, priority: TicketPriority, technicianId: string, fastTrack = false) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const tech = prev.users.find((u) => u.id === technicianId);
      const slaHours = SLA_BY_PRIORITY[priority];
      const tickets = prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        return {
          ...t,
          priority,
          slaHours,
          slaDeadline: new Date(Date.now() + slaHours * 3600_000).toISOString(),
          status: 'assigned' as const,
          technicianId,
          technicianName: tech?.name ?? 'Raka Pratama',
          fastTrack,
          updatedAt: now,
          timeline: [
            ...t.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              status: 'assigned' as const,
              title: `Ditugaskan ke ${tech?.name ?? 'Teknisi'} (SLA ${slaHours} jam)`,
              actor: prev.currentUser?.name ?? 'Budi Santoso',
              note: fastTrack ? 'Jalur cepat / darurat aktif.' : `Prioritas: ${priority}`,
            },
          ],
        };
      });
      const target = prev.tickets.find((t) => t.id === ticketId);
      return {
        ...prev,
        tickets,
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: 'teknisi',
            title: `Tugas Baru (${priority.toUpperCase()})`,
            message: `${target?.code ?? ''} — ${target?.title ?? ''} (SLA ${slaHours} jam)`,
            ticketCode: target?.code,
            read: false,
            severity: priority === 'darurat' ? 'danger' : 'warning',
            createdAt: now,
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          'TICKET_ASSIGN',
          target?.code ?? ticketId,
          `Prioritas ${priority} (SLA ${slaHours}j), teknisi: ${tech?.name ?? technicianId}.`
        ),
      };
    });
  };

  const startTicketWork = (ticketId: string, scannedQr: string) => {
    const ticket = state.tickets.find((t) => t.id === ticketId);
    if (!ticket) return { ok: false, error: 'Tiket tidak ditemukan.' };
    const clean = scannedQr.trim().toUpperCase();
    if (clean !== ticket.assetQr.toUpperCase() && clean !== ticket.assetId.toUpperCase()) {
      return {
        ok: false,
        error: `QR tidak cocok. Tiket mengharapkan ${ticket.assetQr}, namun dipindai ${clean || '(kosong)'}.`,
      };
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id !== ticketId
          ? t
          : {
              ...t,
              status: 'in_progress',
              updatedAt: now,
              timeline: [
                ...t.timeline,
                {
                  id: `tl-${Date.now()}`,
                  timestamp: now,
                  status: 'in_progress',
                  title: 'Verifikasi QR berhasil, pekerjaan dimulai',
                  actor: prev.currentUser?.name ?? 'Raka Pratama',
                  note: `QR cocok: ${clean}`,
                },
              ],
            }
      ),
      auditLogs: appendAudit(prev, 'TICKET_START', ticket.code, `Verifikasi QR ${clean} berhasil, status → in_progress.`),
    }));
    return { ok: true };
  };

  const markWaitingParts = (ticketId: string, note: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id !== ticketId
          ? t
          : {
              ...t,
              status: 'waiting_parts',
              updatedAt: now,
              timeline: [
                ...t.timeline,
                {
                  id: `tl-${Date.now()}`,
                  timestamp: now,
                  status: 'waiting_parts',
                  title: 'Menunggu suku cadang',
                  actor: prev.currentUser?.name ?? 'Raka Pratama',
                  note,
                },
              ],
            }
      ),
    }));
  };

  const submitEvidence = (input: SubmitEvidenceInput): { mode: 'online' | 'queued' } => {
    const now = new Date().toISOString();
    const target = state.tickets.find((t) => t.id === input.ticketId);
    if (state.isOffline) {
      const qItem: OfflineQueueItem = {
        id: `oq-${Date.now()}`,
        ticketId: input.ticketId,
        ticketCode: target?.code ?? input.ticketId,
        actionNote: input.actionNote,
        spareParts: input.spareParts,
        finalCondition: input.finalCondition,
        photosAfter: input.photosAfter,
        status: 'queued',
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        offlineQueue: [qItem, ...prev.offlineQueue],
        auditLogs: appendAudit(prev, 'OFFLINE_QUEUED', qItem.ticketCode, 'Bukti perbaikan disimpan di antrean lokal.'),
      }));
      return { mode: 'queued' };
    }

    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id !== input.ticketId
          ? t
          : {
              ...t,
              status: 'resolved',
              actionNote: input.actionNote,
              spareParts: input.spareParts,
              finalCondition: input.finalCondition,
              photosAfter: input.photosAfter,
              updatedAt: now,
              timeline: [
                ...t.timeline,
                {
                  id: `tl-${Date.now()}`,
                  timestamp: now,
                  status: 'resolved',
                  title: 'Bukti perbaikan diunggah teknisi',
                  actor: prev.currentUser?.name ?? 'Raka Pratama',
                  note: `${input.finalCondition} — ${input.actionNote}`,
                },
              ],
            }
      ),
      notifications: [
        {
          id: `n-${Date.now()}`,
          role: 'manajer',
          title: 'Siap Diperiksa',
          message: `Teknisi telah menyelesaikan ${target?.code ?? ''}.`,
          ticketCode: target?.code,
          read: false,
          severity: 'success',
          createdAt: now,
        },
        ...prev.notifications,
      ],
      auditLogs: appendAudit(prev, 'TICKET_RESOLVE', target?.code ?? input.ticketId, 'Bukti perbaikan diunggah, status → resolved.'),
    }));
    return { mode: 'online' };
  };

  const syncOfflineQueue = () => {
    const now = new Date().toISOString();
    let synced = 0;
    setState((prev) => {
      const pending = prev.offlineQueue.filter((q) => q.status !== 'synced');
      synced = pending.length;
      if (synced === 0) return prev;
      let nextTickets = [...prev.tickets];
      for (const item of pending) {
        nextTickets = nextTickets.map((t) =>
          t.id !== item.ticketId
            ? t
            : {
                ...t,
                status: 'resolved',
                actionNote: item.actionNote,
                spareParts: item.spareParts,
                finalCondition: item.finalCondition,
                photosAfter: item.photosAfter,
                updatedAt: now,
                timeline: [
                  ...t.timeline,
                  {
                    id: `tl-sync-${Date.now()}-${Math.random()}`,
                    timestamp: now,
                    status: 'resolved',
                    title: 'Disinkronkan dari antrean offline (last-write-wins)',
                    actor: prev.currentUser?.name ?? 'Raka Pratama',
                    note: item.actionNote,
                  },
                ],
              }
        );
      }
      return {
        ...prev,
        isOffline: false,
        tickets: nextTickets,
        offlineQueue: prev.offlineQueue.map((q) =>
          q.status !== 'synced' ? { ...q, status: 'synced' as const } : q
        ),
        auditLogs: appendAudit(prev, 'OFFLINE_SYNC', `${synced} item`, `Sinkronisasi offline berhasil (${synced} tiket diperbarui ke resolved).`),
      };
    });
    return { synced, failed: 0 };
  };

  const reviewTicket = (ticketId: string, decision: 'close' | 'revise', note?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      const tickets = prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        if (decision === 'revise') {
          return {
            ...t,
            status: 'assigned' as const,
            revisionNote: note || 'Mohon perbaiki dokumentasi & cek ulang unit.',
            updatedAt: now,
            timeline: [
              ...t.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: now,
                status: 'revision' as const,
                title: 'Diminta revisi oleh Manajer Gedung',
                actor: prev.currentUser?.name ?? 'Budi Santoso',
                note: note || 'Mohon perbaiki dokumentasi & cek ulang unit.',
              },
            ],
          };
        }
        return {
          ...t,
          status: 'closed' as const,
          updatedAt: now,
          timeline: [
            ...t.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              status: 'closed' as const,
              title: 'Disetujui & tiket ditutup',
              actor: prev.currentUser?.name ?? 'Budi Santoso',
              note: note || 'Hasil pekerjaan sesuai standar.',
            },
          ],
        };
      });
      return {
        ...prev,
        tickets,
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: decision === 'close' ? 'penghuni' : 'teknisi',
            title: decision === 'close' ? 'Tiket Ditutup' : 'Permintaan Revisi',
            message:
              decision === 'close'
                ? `${target?.code ?? ''} selesai. Beri rating kepuasan Anda.`
                : `Revisi diperlukan pada ${target?.code ?? ''}: ${note ?? ''}`,
            ticketCode: target?.code,
            read: false,
            severity: decision === 'close' ? 'success' : 'warning',
            createdAt: now,
          },
          ...prev.notifications,
        ],
        auditLogs: appendAudit(
          prev,
          decision === 'close' ? 'TICKET_CLOSE' : 'TICKET_REVISE',
          target?.code ?? ticketId,
          decision === 'close' ? 'Tiket disetujui & ditutup.' : `Diminta revisi: ${note}`
        ),
      };
    });
  };

  const rateTicket = (ticketId: string, score: number, comment?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      const isLow = score <= 2;
      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id !== ticketId || t.rating
            ? t
            : {
                ...t,
                rating: { score, comment, createdAt: now },
                updatedAt: now,
                timeline: [
                  ...t.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: now,
                    status: 'rating',
                    title: `Rating kepuasan: ${score}/5`,
                    actor: prev.currentUser?.name ?? 'Nadia Kusuma',
                    note: comment,
                  },
                ],
              }
        ),
        notifications: isLow
          ? [
              {
                id: `n-${Date.now()}`,
                role: 'manajer',
                title: `Peringatan Rating Rendah (${score}/5)`,
                message: `Tiket ${target?.code ?? ''} menerima rating ${score} bintang. Perlu evaluasi segera.`,
                ticketCode: target?.code,
                read: false,
                severity: 'danger',
                createdAt: now,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
        auditLogs: appendAudit(prev, 'TICKET_RATE', target?.code ?? ticketId, `Rating ${score}/5 disimpan (1× per tiket).`),
      };
    });
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const addUser = (user: Omit<User, 'id'>) => {
    const exists = state.users.some((u) => u.email.toLowerCase() === user.email.toLowerCase());
    if (exists) return { ok: false, error: 'Email sudah terdaftar. Gunakan alamat email lain.' };
    const created: User = { ...user, id: `u-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      users: [created, ...prev.users],
      auditLogs: appendAudit(prev, 'USER_CREATE', created.email, `Menambahkan pengguna baru dengan peran ${created.role}.`),
    }));
    return { ok: true };
  };

  const toggleUserActive = (userId: string) => {
    setState((prev) => {
      const target = prev.users.find((u) => u.id === userId);
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
        auditLogs: appendAudit(
          prev,
          'USER_STATUS_CHANGE',
          target?.email ?? userId,
          `Status akun diubah menjadi ${target?.active ? 'nonaktif' : 'aktif'}.`
        ),
      };
    });
  };

  const registerNetworkDevice = (deviceId: string) => {
    setState((prev) => {
      const dev = prev.networkDevices.find((d) => d.id === deviceId);
      return {
        ...prev,
        networkDevices: prev.networkDevices.map((d) => (d.id === deviceId ? { ...d, registered: true } : d)),
        auditLogs: appendAudit(prev, 'IT_ASSET_REGISTER', dev?.hostname ?? deviceId, `Mendaftarkan perangkat jaringan ${dev?.ip}.`),
      };
    });
  };

  const triggerIoTAlarm = (assetId: string, valueText: string): Ticket => {
    const asset = state.assets.find((a) => a.id === assetId) ?? state.assets[0];
    const building = state.buildings.find((b) => b.id === asset.buildingId);
    const floor = building?.floors.find((f) => f.id === asset.floorId);
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) =>
        a.id === asset.id ? { ...a, status: 'critical', sensorValue: valueText, lastSeen: 'Baru saja' } : a
      ),
    }));
    return createTicket({
      title: `Alarm IoT: ${asset.name} (${valueText})`,
      description: `Alarm otomatis dipicu oleh sensor IoT pada ${asset.name} (${asset.qrCode}) di ${asset.roomName}. Pembacaan terkini: ${valueText}.`,
      category: asset.category,
      priority: 'darurat',
      buildingName: building?.name ?? 'Gedung A',
      floorName: floor?.name ?? 'Lantai 1',
      roomId: asset.roomId,
      roomName: asset.roomName,
      assetId: asset.id,
      assetQr: asset.qrCode,
      assetName: asset.name,
      photosBefore: [],
      source: 'iot_alarm',
    });
  };

  const publishFloor = (buildingId: string, floorId: string) => {
    setState((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) =>
        b.id !== buildingId
          ? b
          : {
              ...b,
              floors: b.floors.map((f) =>
                f.id !== floorId ? f : { ...f, status: 'published' as const, version: 'v1.0-pub' }
              ),
            }
      ),
      auditLogs: appendAudit(prev, 'FLOORPLAN_PUBLISH', floorId, `Mempublikasikan denah lantai ${floorId}.`),
    }));
  };

  const updateFloorRooms = async (floorId: string, rooms: Room[]) => {
    const nextBuildings = state.buildings.map((b) => ({
      ...b,
      floors: b.floors.map((f) => (f.id !== floorId ? f : { ...f, rooms })),
    }));
    setState((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) => ({
        ...b,
        floors: b.floors.map((f) => (f.id !== floorId ? f : { ...f, rooms })),
      })),
      auditLogs: appendAudit(prev, 'FLOORPLAN_ROOMS_UPDATE', floorId, `Menyimpan ${rooms.length} ruangan pada denah ${floorId}.`),
    }));
    if (isSupabaseConfigured) {
      await sbUpsert(
        'hv_buildings',
        nextBuildings.map((b) => ({
          id: b.id,
          name: b.name,
          address: b.address,
          floors: b.floors,
        }))
      );
    }
  };

  const saveFloorAssetsToCloud = async (updatedAssets: Asset[]) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => updatedAssets.find((u) => u.id === a.id) ?? a).concat(
        updatedAssets.filter((u) => !prev.assets.some((a) => a.id === u.id))
      ),
      auditLogs: appendAudit(prev, 'ASSETS_COORDS_SAVE', `${updatedAssets.length} aset`, `Menyimpan posisi koordinat & metadata aset ke Supabase.`),
    }));
    if (isSupabaseConfigured) {
      await sbUpsert(
        'hv_assets',
        updatedAssets.map((a) => ({
          id: a.id,
          qr_code: a.qrCode,
          name: a.name,
          category: a.category,
          building_id: a.buildingId,
          floor_id: a.floorId,
          room_id: a.roomId,
          room_name: a.roomName,
          x: a.x,
          y: a.y,
          sensor_telemetry: a.sensorValue ? { value: a.sensorValue, lastSeen: a.lastSeen ?? null } : null,
          status: a.status,
        }))
      );
    }
  };

  const resetFloorplans = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('hyperview_floorplan_image_') || k.startsWith('hyperview_published_floorplan_image')) {
          localStorage.removeItem(k);
        }
      });
    } catch {}
    setState((prev) => ({
      ...prev,
      buildings: INITIAL_BUILDINGS.map((b) => ({
        ...b,
        floors: b.floors.map((f) => ({ ...f, status: 'draft' as const, version: 'v1.0-draft' })),
      })),
      auditLogs: appendAudit(prev, 'FLOORPLAN_RESET', 'ALL', 'Mereset seluruh denah & status publikasi Admin Gedung.'),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
  };

  return (
    <HyperviewContext.Provider
      value={{
        ...state,
        login,
        verify2FA,
        logout,
        setOfflineMode,
        createTicket,
        validateTicket,
        assignTicket,
        startTicketWork,
        markWaitingParts,
        submitEvidence,
        syncOfflineQueue,
        reviewTicket,
        rateTicket,
        markNotificationRead,
        addUser,
        toggleUserActive,
        registerNetworkDevice,
        addAuditLog,
        triggerIoTAlarm,
        publishFloor,
        updateFloorRooms,
        saveFloorAssetsToCloud,
        resetFloorplans,
        resetDemoData,
        findAssetByQr,
      }}
    >
      {children}
    </HyperviewContext.Provider>
  );
};

export function useHyperview() {
  const ctx = useContext(HyperviewContext);
  if (!ctx) throw new Error('useHyperview must be used inside HyperviewProvider');
  return ctx;
}
