/**
 * The address Cloudflare reports in CF-Connecting-IP.
 * A forged X-Forwarded-For is not read. A missing or unusable header
 * keeps the socket address, so the visitor does not receive a fresh budget.
 */
export function reportedVisitorAddress(cfConnectingIp: string | undefined, socketAddress: string): string {
  const reported = cfConnectingIp?.split(',')[0]?.trim() ?? '';
  if (isAddress(reported)) return reported;
  const socket = socketAddress.trim();
  return socket || 'unknown';
}

function isAddress(value: string): boolean {
  if (!value || value.length > 45) return false;
  if (!/^[0-9a-fA-F:.]+$/.test(value)) return false;
  return value.includes('.') || value.includes(':');
}
