import { createHmac } from 'node:crypto';

export function configureTurn({ urls, secret } = {}) {
  if (!urls && !secret) return null;
  const endpoints = (Array.isArray(urls) ? urls : String(urls || '').split(',')).map(x=>String(x).trim()).filter(Boolean);
  // Intentionally restrict the configured relay to a DNS name or IPv4 and an optional transport.
  if (!endpoints.length || endpoints.length > 4 ||
      endpoints.some(x=>!/^turns?:[a-z0-9.-]+:[1-9]\d{0,4}(?:\?transport=(?:udp|tcp))?$/i.test(x)) ||
      typeof secret !== 'string' || Buffer.byteLength(secret) < 32) {
    throw new Error('TURN requires valid WWATCHER_TURN_URLS and a secret of at least 32 bytes');
  }
  return {urls:endpoints, secret};
}
export function turnTicket(config, memberId, now) {
  if (!config) return undefined;
  const expires = Math.floor(now / 1000) + 6 * 3600;
  const username = expires + ':' + memberId;
  const credential = createHmac('sha1', config.secret).update(username).digest('base64');
  return { urls: config.urls, username, credential };
}
