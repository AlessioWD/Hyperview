/**
 * Extracts a clean uppercase asset QR code from either:
 * - A full URL like "https://hyperview-two.vercel.app/app/scan-qr?code=HV-PRJ-A101"
 * - A query string like "?code=HV-PRJ-A101"
 * - A raw code like "HV-PRJ-A101" or "hv-prj-a101"
 */
export function extractAssetCode(rawInput: string): string {
  const cleaned = rawInput.trim();
  if (!cleaned) return '';

  // Try URL parsing first
  if (cleaned.includes('://') || cleaned.includes('?code=')) {
    try {
      const url = new URL(cleaned.startsWith('http') ? cleaned : `https://hyperview.local/${cleaned.replace(/^\/+/, '')}`);
      const code = url.searchParams.get('code');
      if (code) return code.trim().toUpperCase();
    } catch {
      const match = cleaned.match(/[?&]code=([^&#]+)/i);
      if (match && match[1]) return decodeURIComponent(match[1]).trim().toUpperCase();
    }
  }

  return cleaned.toUpperCase();
}
