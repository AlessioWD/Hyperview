import React from 'react';
import { TicketPriority, TicketStatus } from '../../types/hyperview';

const STATUS_MAP: Record<TicketStatus, { label: string; cls: string }> = {
  reported: { label: 'Reported', cls: 'bg-[#FEF6E7] text-[#9A6B12] border-[#D9A030]/40' },
  assigned: { label: 'Assigned', cls: 'bg-[#E8EFF8] text-[#1F3864] border-[#2E5597]/30' },
  in_progress: { label: 'In Progress', cls: 'bg-[#E8EFF8] text-[#2E5597] border-[#2E5597]/40' },
  waiting_parts: { label: 'Menunggu Part', cls: 'bg-[#FEF6E7] text-[#9A6B12] border-[#D9A030]/50' },
  resolved: { label: 'Resolved', cls: 'bg-[#EAF4EE] text-[#226646] border-[#226646]/30' },
  closed: { label: 'Closed', cls: 'bg-[#226646] text-white border-[#226646]' },
  rejected: { label: 'Rejected', cls: 'bg-[#FDF1F0] text-[#C04842] border-[#C04842]/40' },
};

const PRIORITY_MAP: Record<TicketPriority, { label: string; cls: string }> = {
  darurat: { label: 'Darurat (2j)', cls: 'bg-[#C04842] text-white' },
  tinggi: { label: 'Tinggi (6j)', cls: 'bg-[#D9A030] text-white' },
  sedang: { label: 'Sedang (24j)', cls: 'bg-[#2E5597] text-white' },
  rendah: { label: 'Rendah (24j)', cls: 'bg-[#6B7280] text-white' },
};

export const StatusBadge: React.FC<{ status: TicketStatus }> = ({ status }) => {
  const s = STATUS_MAP[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${s.cls}`}>
      {s.label}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: TicketPriority }> = ({ priority }) => {
  const p = PRIORITY_MAP[priority];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${p.cls}`}>
      {p.label}
    </span>
  );
};

export function formatDateTimeID(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatSlaRemaining(deadlineIso: string): { text: string; urgent: boolean } {
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  const absMins = Math.floor(Math.abs(diffMs) / 60_000);
  const h = Math.floor(absMins / 60);
  const m = absMins % 60;
  if (diffMs < 0) {
    return { text: `Terlambat ${h}j ${m}m`, urgent: true };
  }
  return { text: `Sisa ${h}j ${m}m`, urgent: diffMs < 2 * 3600_000 };
}
