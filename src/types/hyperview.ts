export type UserRole =
  | 'penghuni'   // A-01
  | 'manajer'    // A-02
  | 'teknisi'    // A-03
  | 'admin_gedung' // A-04
  | 'admin_it'   // A-05
  | 'pimpinan';  // A-06

export type TicketStatus =
  | 'reported'
  | 'assigned'
  | 'in_progress'
  | 'waiting_parts'
  | 'resolved'
  | 'closed'
  | 'rejected';

export type TicketPriority = 'darurat' | 'tinggi' | 'sedang' | 'rendah';

export type TicketCategory = 'HVAC / AC' | 'Kelistrikan' | 'Plumbing / Air' | 'Lift / Akses' | 'Struktur / Sipil' | 'Jaringan / IT' | 'Lainnya';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  active: boolean;
  requires2FA?: boolean;
  department?: string;
}

export interface Building {
  id: string;
  name: string;
  address: string;
  floors: Floor[];
}

export interface Floor {
  id: string;
  buildingId: string;
  name: string;
  level: number;
  status: 'draft' | 'published';
  version: string;
  rooms: Room[];
}

export interface Room {
  id: string;
  floorId: string;
  name: string;
  code: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
}

export interface Asset {
  id: string;
  qrCode: string;
  name: string;
  category: TicketCategory;
  buildingId: string;
  floorId: string;
  roomId: string;
  roomName: string;
  x: number;
  y: number;
  status: 'normal' | 'warning' | 'critical' | 'offline';
  sensorValue?: string;
  lastSeen?: string;
}

export interface TicketTimelineItem {
  id: string;
  timestamp: string;
  status: TicketStatus | 'note' | 'rating' | 'revision';
  title: string;
  actor: string;
  note?: string;
}

export interface SparePart {
  name: string;
  qty: number;
}

export interface Ticket {
  id: string;
  code: string; // ATR-01: TK-YYYYMMDD-XXXX
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  slaHours: number; // ATR-05: 2 / 6 / 24
  slaDeadline: string;
  status: TicketStatus;
  buildingName: string;
  floorName: string;
  roomId: string;
  roomName: string;
  assetId: string;
  assetQr: string;
  assetName: string;
  reporterId: string;
  reporterName: string;
  technicianId?: string;
  technicianName?: string;
  photosBefore: string[];
  photosAfter: string[];
  actionNote?: string;
  spareParts?: SparePart[];
  finalCondition?: string;
  rejectionReason?: string;
  revisionNote?: string;
  rating?: {
    score: number;
    comment?: string;
    createdAt: string;
  };
  source?: 'manual' | 'iot_alarm';
  fastTrack?: boolean;
  createdAt: string;
  updatedAt: string;
  timeline: TicketTimelineItem[];
}

export interface AppNotification {
  id: string;
  userId?: string;
  role?: UserRole;
  title: string;
  message: string;
  ticketCode?: string;
  read: boolean;
  severity: 'info' | 'warning' | 'danger' | 'success';
  createdAt: string;
}

export interface OfflineQueueItem {
  id: string;
  ticketId: string;
  ticketCode: string;
  actionNote: string;
  spareParts: SparePart[];
  finalCondition: string;
  photosAfter: string[];
  status: 'queued' | 'failed' | 'synced';
  conflictMarker?: boolean;
  createdAt: string;
  errorMessage?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  detail: string;
}

export interface NetworkDevice {
  id: string;
  ip: string;
  hostname: string;
  type: 'Switch' | 'Access Point' | 'IoT Gateway' | 'CCTV NVR' | 'Sensor Node';
  status: 'online' | 'offline';
  registered: boolean;
  latencyMs: number;
}
