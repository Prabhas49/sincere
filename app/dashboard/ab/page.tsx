'use client';

import { useEffect, useMemo, useState } from 'react';
import ThemeWrapper from '@/components/ThemeWrapper';
import { ArrowLeft, LayoutDashboard, BarChart3, TrendingUp, RefreshCw } from 'lucide-react';
import Link from 'next/link';

type VariantKey = 'A' | 'B' | 'unknown';
type RegionKey = 'india' | 'international' | 'unknown';

interface RecentEvent {
  paymentId: string;
  productId: string;
  variant: VariantKey;
  region: RegionKey;
  receivedAt: string;
}

interface MetricsPayload {
  success: boolean;
  metrics: {
    updatedAt: string;
    totals: {
      payments: number;
    };
    byProduct: Record<string, number>;
    byVariant: Record<VariantKey, number>;
    byRegion: Record<RegionKey, number>;
    byRegionVariant: Record<RegionKey, Record<VariantKey, number>>;
    recent: RecentEvent[];
  };
}

function pct(value: number, total: number): string {
  if (!total) return '0.0%';
  return `${((value / total) * 100).toFixed(1)}%`;
}

function MetricBar({
  label,
  value,
  total,
  colorClass,
}: {
  label: string;
  value: number;
  total: number;
  colorClass: string;
}) {
  const width = total > 0 ? Math.max(3, (value / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span style={{ fontWeight: 700, color: '#7d5a5a' }}>{label}</span>
        <span style={{ color: '#ff85a1', fontWeight: 700 }}>{value} ({pct(value, total)})</span>
      </div>
      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
        <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export default function AbDashboardPage() {
  const DASHBOARD_PASSWORD = 'ynp@2005';
  const [keyInput, setKeyInput] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [dashboardPasswordInput, setDashboardPasswordInput] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payload, setPayload] = useState<MetricsPayload | null>(null);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem('ab_dashboard_unlocked') === 'true') {
        setIsUnlocked(true);
      }
    } catch { }
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem('metrics_api_key') || '';
      const url = new URL(window.location.href);
      const queryKey = url.searchParams.get('key') || '';
      const resolved = queryKey || stored;
      if (resolved) {
        setApiKey(resolved);
        setKeyInput(resolved);
      }
    } catch { }
  }, []);

  const fetchMetrics = async (key: string) => {
    setLoading(true);
    setError('');
    try {
      const headers: HeadersInit = {};
      if (key) headers['x-metrics-key'] = key;

      const res = await fetch('/api/metrics/ab', { headers });
      const data = await res.json();

      if (!res.ok) throw new Error(data?.error || 'Failed to load metrics');
      setPayload(data);
    } catch (err) {
      setPayload(null);
      setError(err instanceof Error ? err.message : 'Failed to load metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isUnlocked) return;
    fetchMetrics(apiKey);
  }, [apiKey, isUnlocked]);

  const totals = payload?.metrics.totals.payments || 0;
  const sortedProducts = useMemo(() => {
    const entries = Object.entries(payload?.metrics.byProduct || {});
    return entries.sort((a, b) => b[1] - a[1]);
  }, [payload]);

  const onApplyKey = () => {
    const trimmed = keyInput.trim();
    setApiKey(trimmed);
    try {
      if (trimmed) window.localStorage.setItem('metrics_api_key', trimmed);
      else window.localStorage.removeItem('metrics_api_key');
    } catch { }
  };

  const onUnlock = () => {
    if (dashboardPasswordInput === DASHBOARD_PASSWORD) {
      setIsUnlocked(true);
      setAuthError('');
      try {
        window.sessionStorage.setItem('ab_dashboard_unlocked', 'true');
      } catch { }
      return;
    }
    setAuthError('Wrong password');
  };

  if (!isUnlocked) {
    return (
        <ThemeWrapper>
             <div className="og-card modal">
                <p className="eyebrow">Sincere Internal</p>
                <h1>AB Dashboard</h1>
                <p className="desc">Enter password to view metrics.</p>

                <div className="input-group">
                    <input
                        type="password"
                        value={dashboardPasswordInput}
                        onChange={(e) => setDashboardPasswordInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') onUnlock(); }}
                        placeholder="Password"
                        className="og-input"
                    />
                    <button type="button" onClick={onUnlock} className="btn-og btn-og-primary unlock-btn">
                        Unlock Mode ✨
                    </button>
                    {authError && <p className="error-msg">{authError}</p>}
                </div>
            </div>
            <style jsx>{`
                .modal { padding: 3rem 2.5rem; max-width: 400px; text-align: center; }
                .eyebrow { font-size: 0.7rem; letter-spacing: 2px; color: var(--og-pink-accent); font-weight: 700; text-transform: uppercase; margin-bottom: 8px; }
                h1 { font-family: var(--font-gaegu), cursive; font-size: 3rem; color: var(--og-pink-accent); margin-top: 0; line-height: 1; }
                .desc { margin-bottom: 2rem; color: #7d5a5a; opacity: 0.8; }
                .input-group { display: flex; flex-direction: column; gap: 15px; }
                .og-input { background: white; border: 2px solid var(--og-pink-soft); border-radius: 12px; padding: 12px 18px; outline: none; focus: border-color: var(--og-pink-accent); }
                .unlock-btn { padding: 12px; font-size: 1rem; }
                .error-msg { color: #ff4d6d; font-size: 0.85rem; font-weight: 700; }
            `}</style>
        </ThemeWrapper>
    );
  }

  return (
    <ThemeWrapper containerClass="dashboard-container">
        <header className="header">
            <Link href="/" className="btn-og btn-og-secondary back-btn">
                <ArrowLeft size={16} style={{ marginRight: '8px' }} />
                Home
            </Link>
            <div className="brand">Sincere Metrics.</div>
        </header>

        <div className="og-card dashboard-card">
            <header className="card-header">
                <span className="eyebrow">Realtime A/B Insights ✨</span>
                <h1>Revenue Dashboard</h1>
                
                <div className="api-config">
                    <input
                        type="password"
                        value={keyInput}
                        onChange={(e) => setKeyInput(e.target.value)}
                        placeholder="Metrics API Key"
                        className="og-input"
                    />
                    <button onClick={onApplyKey} className="btn-og btn-og-primary small-btn">Apply</button>
                    <button onClick={() => fetchMetrics(apiKey)} className="btn-og btn-og-secondary small-btn"><RefreshCw size={14} /></button>
                </div>
            </header>

            <section className="stats-row">
                <div className="stat-box">
                    <span className="label">Total Payments</span>
                    <strong className="value">{loading ? '...' : totals}</strong>
                </div>
                <div className="stat-box">
                    <span className="label">Top Product</span>
                    <strong className="value-sm">{sortedProducts[0]?.[0] || '-'}</strong>
                </div>
            </section>

            <section className="metrics-grid">
                <div className="metric-card">
                    <h2><TrendingUp size={18} /> Performance</h2>
                    <MetricBar label="Variant A" value={payload?.metrics.byVariant.A || 0} total={totals} colorClass="bg-pink-400" />
                    <MetricBar label="Variant B" value={payload?.metrics.byVariant.B || 0} total={totals} colorClass="bg-purple-400" />
                </div>
                <div className="metric-card">
                    <h2><LayoutDashboard size={18} /> Region</h2>
                    <MetricBar label="India" value={payload?.metrics.byRegion.india || 0} total={totals} colorClass="bg-emerald-400" />
                    <MetricBar label="Global" value={payload?.metrics.byRegion.international || 0} total={totals} colorClass="bg-sky-400" />
                </div>
            </section>

             <section className="recent-section">
                <h2><BarChart3 size={18} /> Recent Activity</h2>
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Time</th>
                                <th>Variant</th>
                                <th>Region</th>
                                <th>Amt</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(payload?.metrics.recent || []).slice(0, 10).map((row) => (
                                <tr key={row.paymentId}>
                                    <td>{new Date(row.receivedAt).toLocaleTimeString()}</td>
                                    <td>{row.variant}</td>
                                    <td>{row.region === 'india' ? '🇮🇳' : '🌎'}</td>
                                    <td>{row.region === 'india' ? '₹99' : '$9'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>

        <style jsx>{`
            :global(.dashboard-container) { width: 100%; max-width: 800px; margin: 0 auto; z-index: 10; position: relative; }
            
            .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding: 0 16px; }
            .back-btn { padding: 8px 16px; font-size: 0.85rem; }
            .brand { font-family: var(--font-gaegu), cursive; font-size: 2.2rem; color: var(--og-pink-accent); font-weight: 700; }

            .dashboard-card { padding: 2.5rem 2rem; text-align: left; }
            
            .card-header { margin-bottom: 2.5rem; border-bottom: 1px solid rgba(0,0,0,0.05); padding-bottom: 1.5rem; }
            .eyebrow { font-size: 0.8rem; letter-spacing: 1px; color: var(--og-pink-accent); font-weight: 700; text-transform: uppercase; }
            h1 { font-family: var(--font-gaegu), cursive; font-size: 3.5rem; color: var(--og-pink-accent); margin: 0; line-height: 1; }

            .api-config { display: flex; gap: 8px; margin-top: 15px; }
            .og-input { flex: 1; background: white; border: 2px solid var(--og-pink-soft); border-radius: 12px; padding: 8px 15px; font-size: 0.85rem; outline: none; }
            .small-btn { padding: 8px 15px; font-size: 0.8rem; box-shadow: none; }

            .stats-row { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 1.5rem; }
            .stat-box { background: white; border-radius: 20px; padding: 20px; border: 2px solid var(--og-pink-soft); display: flex; flex-direction: column; }
            .stat-box .label { font-size: 0.75rem; color: #7d5a5a; text-transform: uppercase; font-weight: 700; margin-bottom: 5px; }
            .stat-box .value { font-size: 2.5rem; color: var(--og-pink-accent); line-height: 1; }
            .stat-box .value-sm { font-size: 1.1rem; color: var(--og-pink-accent); }

            .metrics-grid { display: grid; gap: 15px; margin-bottom: 1.5rem; }
            @media (min-width: 600px) { .metrics-grid { grid-template-columns: 1fr 1fr; } }
            
            .metric-card { background: rgba(255,255,255,0.4); border-radius: 20px; padding: 20px; border: 2px solid white; }
            .metric-card h2 { font-family: var(--font-gaegu), cursive; font-size: 1.8rem; color: var(--og-pink-accent); display: flex; align-items: center; gap: 8px; margin: 0 0 1rem; }

            .recent-section { background: rgba(255,255,255,0.4); border-radius: 24px; padding: 20px; border: 2px solid white; }
            .recent-section h2 { font-family: var(--font-gaegu), cursive; font-size: 1.8rem; color: var(--og-pink-accent); display: flex; align-items: center; gap: 8px; margin: 0 0 1rem; }
            
            .table-wrapper { overflow-x: auto; }
            table { width: 100%; text-align: left; border-collapse: collapse; font-size: 0.85rem; }
            th { color: #ff85a1; padding: 8px 10px; border-bottom: 2px solid var(--og-pink-soft); }
            td { padding: 10px; border-bottom: 1px solid rgba(0,0,0,0.03); color: #7d5a5a; }
            
            :global(.bg-pink-400) { background-color: #ff85a1; }
            :global(.bg-purple-400) { background-color: #a855f7; }
            :global(.bg-emerald-400) { background-color: #10b981; }
            :global(.bg-sky-400) { background-color: #0ea5e9; }
        `}</style>
    </ThemeWrapper>
  );
}
