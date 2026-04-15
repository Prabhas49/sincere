import { promises as fs } from 'fs';
import path from 'path';

type VariantKey = 'A' | 'B' | 'unknown';
type RegionKey = 'india' | 'international' | 'unknown';

interface RecentEvent {
  paymentId: string;
  productId: string;
  variant: VariantKey;
  region: RegionKey;
  receivedAt: string;
}

interface AbMetricsStore {
  version: 1;
  updatedAt: string;
  totals: {
    payments: number;
  };
  byProduct: Record<string, number>;
  byVariant: Record<VariantKey, number>;
  byRegion: Record<RegionKey, number>;
  byRegionVariant: Record<RegionKey, Record<VariantKey, number>>;
  recent: RecentEvent[];
  processedPaymentIds: Record<string, string>;
}

export interface RecordPaymentMetricInput {
  paymentId: string;
  productId?: string | null;
  variant?: string | null;
  region?: string | null;
}

export interface RecordPaymentMetricResult {
  recorded: boolean;
  reason?: 'duplicate' | 'missing_payment_id';
}

const DATA_DIR = path.join(process.cwd(), 'data');
const METRICS_FILE = path.join(DATA_DIR, 'ab-metrics.json');
const MAX_RECENT_EVENTS = 200;
const MAX_PROCESSED_IDS = 5000;
const PROCESSED_TTL_SECONDS = 60 * 60 * 24 * 365;

const REDIS = {
  totals: 'ab:totals',
  byProduct: 'ab:by_product',
  byVariant: 'ab:by_variant',
  byRegion: 'ab:by_region',
  byRegionVariant: {
    india: 'ab:by_region_variant:india',
    international: 'ab:by_region_variant:international',
    unknown: 'ab:by_region_variant:unknown',
  },
  recent: 'ab:recent',
  updatedAt: 'ab:updated_at',
};

function defaultMetricsStore(): AbMetricsStore {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    totals: { payments: 0 },
    byProduct: {},
    byVariant: { A: 0, B: 0, unknown: 0 },
    byRegion: { india: 0, international: 0, unknown: 0 },
    byRegionVariant: {
      india: { A: 0, B: 0, unknown: 0 },
      international: { A: 0, B: 0, unknown: 0 },
      unknown: { A: 0, B: 0, unknown: 0 },
    },
    recent: [],
    processedPaymentIds: {},
  };
}

function normalizeVariant(value?: string | null): VariantKey {
  const normalized = (value || '').trim().toUpperCase();
  if (normalized === 'A') return 'A';
  if (normalized === 'B') return 'B';
  return 'unknown';
}

function normalizeRegion(value?: string | null): RegionKey {
  const normalized = (value || '').trim().toLowerCase();
  if (normalized === 'india') return 'india';
  if (normalized === 'international') return 'international';
  return 'unknown';
}

function isUpstashConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

function upstashConfig() {
  return {
    url: process.env.UPSTASH_REDIS_REST_URL as string,
    token: process.env.UPSTASH_REDIS_REST_TOKEN as string,
  };
}

type UpstashPipelineCommand = Array<string | number>;

async function upstashPipeline(commands: UpstashPipelineCommand[]): Promise<Array<{ result?: unknown; error?: string }>> {
  const { url, token } = upstashConfig();
  const res = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Upstash pipeline failed with status ${res.status}`);
  }

  return (await res.json()) as Array<{ result?: unknown; error?: string }>;
}

function parseHashResult(result: unknown): Record<string, number> {
  if (!result) return {};
  if (typeof result === 'object' && !Array.isArray(result)) {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(result as Record<string, unknown>)) {
      out[k] = Number(v || 0);
    }
    return out;
  }
  if (Array.isArray(result)) {
    const out: Record<string, number> = {};
    for (let i = 0; i < result.length; i += 2) {
      const k = String(result[i] || '');
      const v = Number(result[i + 1] || 0);
      if (k) out[k] = v;
    }
    return out;
  }
  return {};
}

function parseNumberResult(result: unknown): number {
  return Number(result || 0);
}

async function recordPaymentMetricRedis(input: RecordPaymentMetricInput): Promise<RecordPaymentMetricResult> {
  const paymentId = (input.paymentId || '').trim();
  if (!paymentId) {
    return { recorded: false, reason: 'missing_payment_id' };
  }

  const variant = normalizeVariant(input.variant);
  const region = normalizeRegion(input.region);
  const productId = (input.productId || 'unknown').trim() || 'unknown';
  const now = new Date().toISOString();
  const processedKey = `ab:processed:${paymentId}`;

  const dedupe = await upstashPipeline([
    ['SET', processedKey, now, 'EX', PROCESSED_TTL_SECONDS, 'NX'],
  ]);
  const setResult = dedupe[0]?.result;
  if (setResult !== 'OK') {
    return { recorded: false, reason: 'duplicate' };
  }

  const event: RecentEvent = {
    paymentId,
    productId,
    variant,
    region,
    receivedAt: now,
  };

  await upstashPipeline([
    ['HINCRBY', REDIS.totals, 'payments', 1],
    ['HINCRBY', REDIS.byProduct, productId, 1],
    ['HINCRBY', REDIS.byVariant, variant, 1],
    ['HINCRBY', REDIS.byRegion, region, 1],
    ['HINCRBY', REDIS.byRegionVariant[region], variant, 1],
    ['LPUSH', REDIS.recent, JSON.stringify(event)],
    ['LTRIM', REDIS.recent, 0, MAX_RECENT_EVENTS - 1],
    ['SET', REDIS.updatedAt, now],
  ]);

  return { recorded: true };
}

async function getAbMetricsRedis() {
  const responses = await upstashPipeline([
    ['HGET', REDIS.totals, 'payments'],
    ['HGETALL', REDIS.byProduct],
    ['HGETALL', REDIS.byVariant],
    ['HGETALL', REDIS.byRegion],
    ['HGETALL', REDIS.byRegionVariant.india],
    ['HGETALL', REDIS.byRegionVariant.international],
    ['HGETALL', REDIS.byRegionVariant.unknown],
    ['LRANGE', REDIS.recent, 0, MAX_RECENT_EVENTS - 1],
    ['GET', REDIS.updatedAt],
  ]);

  const totalPayments = parseNumberResult(responses[0]?.result);
  const byProduct = parseHashResult(responses[1]?.result);
  const variantRaw = parseHashResult(responses[2]?.result);
  const regionRaw = parseHashResult(responses[3]?.result);
  const byRegionVariantIndia = parseHashResult(responses[4]?.result);
  const byRegionVariantIntl = parseHashResult(responses[5]?.result);
  const byRegionVariantUnknown = parseHashResult(responses[6]?.result);
  const recentRaw = Array.isArray(responses[7]?.result) ? (responses[7]?.result as unknown[]) : [];
  const updatedAt = typeof responses[8]?.result === 'string' ? (responses[8]?.result as string) : new Date().toISOString();

  const recent: RecentEvent[] = recentRaw
    .map((item) => {
      try {
        return JSON.parse(String(item)) as RecentEvent;
      } catch {
        return null;
      }
    })
    .filter(Boolean) as RecentEvent[];

  return {
    version: 1 as const,
    updatedAt,
    totals: { payments: totalPayments },
    byProduct,
    byVariant: {
      A: Number(variantRaw.A || 0),
      B: Number(variantRaw.B || 0),
      unknown: Number(variantRaw.unknown || 0),
    },
    byRegion: {
      india: Number(regionRaw.india || 0),
      international: Number(regionRaw.international || 0),
      unknown: Number(regionRaw.unknown || 0),
    },
    byRegionVariant: {
      india: {
        A: Number(byRegionVariantIndia.A || 0),
        B: Number(byRegionVariantIndia.B || 0),
        unknown: Number(byRegionVariantIndia.unknown || 0),
      },
      international: {
        A: Number(byRegionVariantIntl.A || 0),
        B: Number(byRegionVariantIntl.B || 0),
        unknown: Number(byRegionVariantIntl.unknown || 0),
      },
      unknown: {
        A: Number(byRegionVariantUnknown.A || 0),
        B: Number(byRegionVariantUnknown.B || 0),
        unknown: Number(byRegionVariantUnknown.unknown || 0),
      },
    },
    recent,
  };
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readStore(): Promise<AbMetricsStore> {
  try {
    const raw = await fs.readFile(METRICS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as AbMetricsStore;
    return {
      ...defaultMetricsStore(),
      ...parsed,
      byVariant: { ...defaultMetricsStore().byVariant, ...parsed.byVariant },
      byRegion: { ...defaultMetricsStore().byRegion, ...parsed.byRegion },
      byRegionVariant: {
        india: { ...defaultMetricsStore().byRegionVariant.india, ...parsed.byRegionVariant?.india },
        international: { ...defaultMetricsStore().byRegionVariant.international, ...parsed.byRegionVariant?.international },
        unknown: { ...defaultMetricsStore().byRegionVariant.unknown, ...parsed.byRegionVariant?.unknown },
      },
      recent: Array.isArray(parsed.recent) ? parsed.recent : [],
      processedPaymentIds: parsed.processedPaymentIds || {},
    };
  } catch {
    return defaultMetricsStore();
  }
}

async function writeStore(store: AbMetricsStore): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(METRICS_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function trimProcessedIds(store: AbMetricsStore): void {
  const entries = Object.entries(store.processedPaymentIds);
  if (entries.length <= MAX_PROCESSED_IDS) return;

  entries.sort((a, b) => b[1].localeCompare(a[1]));
  store.processedPaymentIds = Object.fromEntries(entries.slice(0, MAX_PROCESSED_IDS));
}

async function recordPaymentMetricFile(input: RecordPaymentMetricInput): Promise<RecordPaymentMetricResult> {
  const paymentId = (input.paymentId || '').trim();
  if (!paymentId) {
    return { recorded: false, reason: 'missing_payment_id' };
  }

  const variant = normalizeVariant(input.variant);
  const region = normalizeRegion(input.region);
  const productId = (input.productId || 'unknown').trim() || 'unknown';
  const now = new Date().toISOString();

  const store = await readStore();
  if (store.processedPaymentIds[paymentId]) {
    return { recorded: false, reason: 'duplicate' };
  }

  store.totals.payments += 1;
  store.byProduct[productId] = (store.byProduct[productId] || 0) + 1;
  store.byVariant[variant] += 1;
  store.byRegion[region] += 1;
  store.byRegionVariant[region][variant] += 1;

  store.recent.unshift({
    paymentId,
    productId,
    variant,
    region,
    receivedAt: now,
  });
  store.recent = store.recent.slice(0, MAX_RECENT_EVENTS);

  store.processedPaymentIds[paymentId] = now;
  trimProcessedIds(store);
  store.updatedAt = now;

  await writeStore(store);
  return { recorded: true };
}

async function getAbMetricsFile() {
  const store = await readStore();
  return {
    version: store.version,
    updatedAt: store.updatedAt,
    totals: store.totals,
    byProduct: store.byProduct,
    byVariant: store.byVariant,
    byRegion: store.byRegion,
    byRegionVariant: store.byRegionVariant,
    recent: store.recent,
  };
}

export async function recordPaymentMetric(input: RecordPaymentMetricInput): Promise<RecordPaymentMetricResult> {
  if (isUpstashConfigured()) {
    return recordPaymentMetricRedis(input);
  }
  return recordPaymentMetricFile(input);
}

export async function getAbMetrics() {
  if (isUpstashConfigured()) {
    return getAbMetricsRedis();
  }
  return getAbMetricsFile();
}
