// Lightweight Supabase REST helper (no extra heavy SDK bundle required)
const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
export const SUPABASE_URL = env.VITE_SUPABASE_URL ?? 'https://igppkiwhniekapamdkbo.supabase.co';
export const SUPABASE_ANON_KEY =
  env.VITE_SUPABASE_ANON_KEY ?? 'sb_publishable_cWTFo6GU5yp19YSR5eOcKQ_qRkMMz06';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const headers = () => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
});

export async function sbSelect<T>(table: string, query = ''): Promise<T[]> {
  if (!isSupabaseConfigured) return [];
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ''}`, {
    headers: headers(),
  });
  if (!res.ok) throw new Error(`Supabase SELECT ${table} failed: ${res.status}`);
  return res.json();
}

export async function sbUpsert<T>(table: string, rows: T | T[]): Promise<void> {
  if (!isSupabaseConfigured) return;
  const payload = Array.isArray(rows) ? rows : [rows];
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      ...headers(),
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Supabase UPSERT ${table} failed: ${res.status}`);
}

export async function sbInsertAuditLog(entry: {
  id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  target: string;
  detail: string;
}): Promise<void> {
  if (!isSupabaseConfigured) return;
  await fetch(`${SUPABASE_URL}/rest/v1/hv_audit_logs`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(entry),
  });
}
