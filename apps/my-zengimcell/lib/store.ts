// In-memory store for the dev/test build. Swap for PostgreSQL behind the same functions later
// (docs/08-architecture.md). Data resets on every restart, which is fine for a test host.
import { randomUUID } from 'node:crypto';
import type { Charge, Creation, Subscriber, Tone } from './types';

interface Db {
  subscribers: Map<string, Subscriber>;
  tones: Map<string, Tone>;
  creations: Map<string, Creation>;
  charges: Charge[];
  /** Generated audio by variant id (in production: S3-compatible storage in Azerbaijan). */
  audio: Map<string, { data: Buffer; contentType: string }>;
}

const g = globalThis as unknown as { __mzDb?: Db };
export const db: Db = (g.__mzDb ??= {
  subscribers: new Map(),
  tones: new Map(),
  creations: new Map(),
  charges: [],
  audio: new Map(),
});

export const newId = () => randomUUID();
const nowIso = () => new Date().toISOString();

const DEMO_CATALOG = [
  { code: '7012', title: 'Sevgi nəğməsi - Demo ifaçı' },
  { code: '4519', title: 'Bakı axşamları - Demo ifaçı' },
];

/**
 * Test rule: every new number is a ZəngimCELL subscriber with one catalogue tone,
 * except numbers ending in 0, which start without a subscription (to test the join flow).
 */
export function getOrCreateSubscriber(msisdn: string): Subscriber {
  let s = db.subscribers.get(msisdn);
  if (s) return s;
  const subscribed = !msisdn.endsWith('0');
  s = { msisdn, subscribed, subscribedSince: subscribed ? nowIso() : null, createdAt: nowIso() };
  db.subscribers.set(msisdn, s);
  if (subscribed) {
    const c = DEMO_CATALOG[Number(msisdn.slice(-1)) % DEMO_CATALOG.length];
    const t: Tone = { id: newId(), msisdn, title: c.title, code: c.code, source: 'catalog', active: true, seed: Number(c.code), createdAt: nowIso() };
    db.tones.set(t.id, t);
  }
  return s;
}

export function tonesOf(msisdn: string): Tone[] {
  return [...db.tones.values()].filter((t) => t.msisdn === msisdn).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Only one tone plays to callers at a time. */
export function setActiveTone(msisdn: string, toneId: string | null) {
  for (const t of db.tones.values()) if (t.msisdn === msisdn) t.active = t.id === toneId;
}

export function chargesThisMonth(msisdn: string, now = new Date()): Charge[] {
  const ym = now.toISOString().slice(0, 7);
  return db.charges.filter((c) => c.msisdn === msisdn && c.createdAt.startsWith(ym));
}

/** ZəngimCELL AI creations connected this calendar month, paid or free. Deleting a tone does not return the free one. */
export function aiConnectedThisMonth(msisdn: string, now = new Date()): number {
  const ym = now.toISOString().slice(0, 7);
  return [...db.creations.values()].filter((c) => c.msisdn === msisdn && c.connectedAt?.startsWith(ym)).length;
}
