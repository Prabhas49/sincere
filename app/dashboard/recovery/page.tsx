'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ThemeWrapper from '@/components/ThemeWrapper';
import { ArrowLeft, Copy, ExternalLink, KeyRound, Search, ShieldCheck } from 'lucide-react';

type GatewayFilter = 'all' | 'cashfree' | 'dodo';

interface RecoveryResult {
    gateway: 'cashfree' | 'dodo';
    paymentId: string;
    finalizedAt: string;
    letterId: string;
    shareUrl: string;
    pendingId?: string | null;
    senderName?: string;
    recipientName?: string;
    senderEmail?: string | null;
    recipientEmail?: string | null;
}

export default function RecoveryDashboardPage() {
    const [apiKeyInput, setApiKeyInput] = useState('');
    const [apiKey, setApiKey] = useState('');
    const [paymentId, setPaymentId] = useState('');
    const [date, setDate] = useState('');
    const [gateway, setGateway] = useState<GatewayFilter>('all');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [results, setResults] = useState<RecoveryResult[]>([]);
    const [copiedLink, setCopiedLink] = useState('');

    useEffect(() => {
        try {
            const storedKey = window.localStorage.getItem('recovery_api_key') || '';
            if (storedKey) {
                setApiKey(storedKey);
                setApiKeyInput(storedKey);
            }
        } catch { }
    }, []);

    const formattedSummary = useMemo(() => {
        if (!results.length) return 'No matches yet';
        return `${results.length} match${results.length === 1 ? '' : 'es'} found`;
    }, [results]);

    const onApplyKey = () => {
        const trimmed = apiKeyInput.trim();
        setApiKey(trimmed);
        try {
            if (trimmed) window.localStorage.setItem('recovery_api_key', trimmed);
            else window.localStorage.removeItem('recovery_api_key');
        } catch { }
    };

    const copyLink = async (value: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedLink(value);
            window.setTimeout(() => setCopiedLink(''), 1800);
        } catch { }
    };

    const search = async () => {
        if (!paymentId.trim() && !date) {
            setError('Enter a payment ID or pick a date.');
            setResults([]);
            return;
        }

        setLoading(true);
        setError('');

        try {
            const params = new URLSearchParams();
            if (paymentId.trim()) params.set('paymentId', paymentId.trim());
            if (date) params.set('date', date);
            if (gateway !== 'all') params.set('gateway', gateway);
            if (apiKey) params.set('key', apiKey);

            const headers: HeadersInit = {};
            if (apiKey) headers['x-recovery-key'] = apiKey;

            const res = await fetch(`/api/recovery/lookup?${params.toString()}`, { headers });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Lookup failed');

            setResults(Array.isArray(data.results) ? data.results : []);
        } catch (err) {
            setResults([]);
            setError(err instanceof Error ? err.message : 'Lookup failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <ThemeWrapper containerClass="recovery-container">
            <header className="header">
                <Link href="/" className="btn-og btn-og-secondary back-btn">
                    <ArrowLeft size={16} style={{ marginRight: '8px' }} />
                    Home
                </Link>
                <div className="brand">Sincere Recovery.</div>
            </header>

            <div className="og-card dashboard-card">
                <div className="hero">
                    <div>
                        <p className="eyebrow">Internal Link Rescue</p>
                        <h1>Recover a lost gift link.</h1>
                        <p className="desc">
                            Search by exact payment ID, or use a finalized date to scan through matching gifts and pull the share URL instantly.
                        </p>
                    </div>
                    <div className="hero-badge">
                        <ShieldCheck size={18} />
                        Private console
                    </div>
                </div>

                <div className="key-row">
                    <div className="key-input-wrap">
                        <KeyRound size={16} />
                        <input
                            type="password"
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            placeholder="Recovery API key"
                            className="og-input"
                        />
                    </div>
                    <button onClick={onApplyKey} className="btn-og btn-og-secondary small-btn">Apply Key</button>
                </div>

                <div className="search-grid">
                    <label className="field">
                        <span>Payment ID</span>
                        <input
                            type="text"
                            value={paymentId}
                            onChange={(e) => setPaymentId(e.target.value)}
                            placeholder="order_... or pay_..."
                            className="og-input"
                        />
                    </label>

                    <label className="field">
                        <span>Finalized Date</span>
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="og-input"
                        />
                    </label>

                    <label className="field">
                        <span>Gateway</span>
                        <select
                            value={gateway}
                            onChange={(e) => setGateway(e.target.value as GatewayFilter)}
                            className="og-input"
                        >
                            <option value="all">All gateways</option>
                            <option value="cashfree">Cashfree</option>
                            <option value="dodo">Dodo</option>
                        </select>
                    </label>
                </div>

                <div className="actions">
                    <button type="button" onClick={search} className="btn-og btn-og-primary search-btn" disabled={loading}>
                        <Search size={16} />
                        {loading ? 'Searching...' : 'Find Gift'}
                    </button>
                    <p className="summary">{formattedSummary}</p>
                </div>

                {error && <div className="error-banner">{error}</div>}

                <div className="results">
                    {results.map((result) => {
                        const finalizedLabel = new Date(result.finalizedAt).toLocaleString();
                        return (
                            <article key={`${result.gateway}-${result.paymentId}`} className="result-card">
                                <div className="result-top">
                                    <div>
                                        <p className="result-kicker">{result.gateway.toUpperCase()}</p>
                                        <h2>{result.paymentId}</h2>
                                    </div>
                                    <div className="result-time">{finalizedLabel}</div>
                                </div>

                                <div className="meta-grid">
                                    <div><span>Letter ID</span><strong>{result.letterId}</strong></div>
                                    <div><span>To</span><strong>{result.recipientName || '-'}</strong></div>
                                    <div><span>From</span><strong>{result.senderName || '-'}</strong></div>
                                    <div><span>Masked Email</span><strong>{result.senderEmail || result.recipientEmail || '-'}</strong></div>
                                </div>

                                <div className="link-box">
                                    <input type="text" readOnly value={result.shareUrl} className="og-input link-input" />
                                    <button type="button" className="btn-og btn-og-primary icon-btn" onClick={() => copyLink(result.shareUrl)}>
                                        <Copy size={16} />
                                        {copiedLink === result.shareUrl ? 'Copied' : 'Copy Link'}
                                    </button>
                                    <a href={result.shareUrl} target="_blank" rel="noreferrer" className="btn-og btn-og-secondary icon-btn">
                                        <ExternalLink size={16} />
                                        Open
                                    </a>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>

            <style jsx>{`
                :global(.recovery-container) { width: 100%; max-width: 980px; margin: 0 auto; position: relative; z-index: 10; }
                .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding: 0 16px; }
                .back-btn { padding: 8px 16px; font-size: 0.85rem; }
                .brand { font-family: var(--font-gaegu), cursive; font-size: 2.2rem; color: var(--og-pink-accent); font-weight: 700; }
                .dashboard-card { padding: 2.5rem 2rem; text-align: left; }
                .hero { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; padding-bottom: 24px; border-bottom: 1px solid rgba(0,0,0,0.05); }
                .eyebrow { font-size: 0.8rem; letter-spacing: 1px; color: var(--og-pink-accent); font-weight: 700; text-transform: uppercase; }
                h1 { font-family: var(--font-gaegu), cursive; font-size: 3.3rem; color: var(--og-pink-accent); margin: 0; line-height: 1; }
                .desc { margin-top: 10px; max-width: 640px; color: #7d5a5a; line-height: 1.6; }
                .hero-badge { white-space: nowrap; display: inline-flex; align-items: center; gap: 8px; padding: 12px 16px; border-radius: 999px; background: #fff6f7; border: 1px solid rgba(255,133,161,0.25); color: #c44d6b; font-weight: 700; }
                .key-row { display: flex; gap: 10px; margin-top: 22px; }
                .key-input-wrap { flex: 1; display: flex; align-items: center; gap: 8px; background: white; border: 2px solid var(--og-pink-soft); border-radius: 14px; padding: 0 12px; }
                .search-grid { display: grid; grid-template-columns: 1.4fr 1fr 0.8fr; gap: 14px; margin-top: 18px; }
                .field { display: grid; gap: 8px; }
                .field span { font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #b36b7c; }
                .og-input { width: 100%; background: white; border: 2px solid var(--og-pink-soft); border-radius: 14px; padding: 12px 14px; outline: none; font-size: 0.92rem; }
                .actions { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; }
                .search-btn, .small-btn { display: inline-flex; align-items: center; gap: 8px; }
                .summary { color: #7d5a5a; font-weight: 700; }
                .error-banner { margin-top: 16px; padding: 14px 16px; border-radius: 16px; background: #fff1f4; border: 1px solid rgba(232, 93, 117, 0.2); color: #c23a52; font-weight: 700; }
                .results { display: grid; gap: 16px; margin-top: 22px; }
                .result-card { background: rgba(255,255,255,0.72); border: 2px solid white; border-radius: 28px; padding: 20px; box-shadow: 0 16px 40px rgba(196,30,58,0.06); }
                .result-top { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
                .result-kicker { margin: 0 0 4px; color: #c44d6b; font-size: 0.72rem; letter-spacing: 1.5px; font-weight: 800; }
                h2 { margin: 0; font-size: 1.3rem; color: #47292f; word-break: break-word; }
                .result-time { color: #8a6a70; font-size: 0.86rem; font-weight: 700; text-align: right; }
                .meta-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
                .meta-grid div { background: #fff9fa; border-radius: 18px; padding: 12px; border: 1px solid rgba(255,133,161,0.12); }
                .meta-grid span { display: block; font-size: 0.68rem; text-transform: uppercase; letter-spacing: 1px; color: #b98490; margin-bottom: 6px; font-weight: 700; }
                .meta-grid strong { color: #5d3942; font-size: 0.92rem; word-break: break-word; }
                .link-box { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px; margin-top: 16px; align-items: center; }
                .link-input { min-width: 0; }
                .icon-btn { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
                @media (max-width: 760px) {
                    .hero, .actions, .result-top { display: grid; }
                    .search-grid, .meta-grid, .link-box { grid-template-columns: 1fr; }
                    h1 { font-size: 2.6rem; }
                }
            `}</style>
        </ThemeWrapper>
    );
}
