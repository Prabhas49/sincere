import { NextRequest, NextResponse } from 'next/server';
import { getLetter, getPaymentFinalization, listPaymentFinalizations } from '@/lib/storage';
import { createTraceId, getErrorDetails, logError, logInfo, maskEmail } from '@/lib/server-logging';

function isAuthorized(request: NextRequest): boolean {
    const expectedKey = process.env.RECOVERY_API_KEY || process.env.METRICS_API_KEY;
    if (!expectedKey) return true;

    const url = new URL(request.url);
    const providedHeader = request.headers.get('x-recovery-key');
    const providedQuery = url.searchParams.get('key');
    return providedHeader === expectedKey || providedQuery === expectedKey;
}

function buildShareUrl(request: NextRequest, letterId: string): string {
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const host = request.headers.get('host') || 'localhost:3000';
    return `${protocol}://${host}/letter/${letterId}`;
}

function matchesDate(recordIso: string, requestedDate?: string): boolean {
    if (!requestedDate) return true;
    return recordIso.slice(0, 10) === requestedDate;
}

export async function GET(request: NextRequest) {
    const traceId = createTraceId();

    if (!isAuthorized(request)) {
        logError('api.recovery.lookup.unauthorized', { traceId });
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const url = new URL(request.url);
        const paymentId = url.searchParams.get('paymentId')?.trim() || '';
        const gatewayParam = url.searchParams.get('gateway');
        const gateway: 'cashfree' | 'dodo' | 'all' =
            gatewayParam === 'cashfree' || gatewayParam === 'dodo' ? gatewayParam : 'all';
        const date = url.searchParams.get('date')?.trim() || '';
        const limitParam = Number(url.searchParams.get('limit') || '50');
        const limit = Number.isFinite(limitParam) ? Math.max(1, Math.min(limitParam, 100)) : 50;

        if (!paymentId && !date) {
            return NextResponse.json(
                { error: 'Provide at least a payment ID or a date' },
                { status: 400 },
            );
        }

        const matches: Array<{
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
        }> = [];

        if (paymentId) {
            const gateways = gateway === 'all' ? (['cashfree', 'dodo'] as const) : [gateway];
            for (const currentGateway of gateways) {
                const record = await getPaymentFinalization(currentGateway, paymentId);
                if (!record) continue;

                const letter = await getLetter(record.letterId);
                matches.push({
                    gateway: currentGateway,
                    paymentId: record.paymentId,
                    finalizedAt: record.finalizedAt,
                    letterId: record.letterId,
                    shareUrl: buildShareUrl(request, record.letterId),
                    pendingId: record.pendingId,
                    senderName: letter?.senderName,
                    recipientName: letter?.recipientName,
                    senderEmail: maskEmail(letter?.senderEmail),
                    recipientEmail: maskEmail(letter?.recipientEmail),
                });
            }
        } else {
            const records = await listPaymentFinalizations(limit * 4);
            const scopedRecords = records.filter((record) => {
                if (gateway !== 'all' && record.gateway !== gateway) return false;
                if (!matchesDate(record.finalizedAt, date || undefined)) return false;
                return true;
            }).slice(0, limit);

            for (const record of scopedRecords) {
                const letter = await getLetter(record.letterId);
                matches.push({
                    gateway: record.gateway,
                    paymentId: record.paymentId,
                    finalizedAt: record.finalizedAt,
                    letterId: record.letterId,
                    shareUrl: buildShareUrl(request, record.letterId),
                    pendingId: record.pendingId,
                    senderName: letter?.senderName,
                    recipientName: letter?.recipientName,
                    senderEmail: maskEmail(letter?.senderEmail),
                    recipientEmail: maskEmail(letter?.recipientEmail),
                });
            }
        }

        const filteredMatches = matches.filter((record) => matchesDate(record.finalizedAt, date || undefined));

        logInfo('api.recovery.lookup.succeeded', {
            traceId,
            paymentId: paymentId || null,
            gateway,
            date: date || null,
            results: filteredMatches.length,
        });

        return NextResponse.json({
            success: true,
            count: filteredMatches.length,
            results: filteredMatches.sort((a, b) => b.finalizedAt.localeCompare(a.finalizedAt)),
        });
    } catch (error) {
        logError('api.recovery.lookup.failed', {
            traceId,
            error: getErrorDetails(error),
        });
        return NextResponse.json({ error: 'Failed to look up recovery links' }, { status: 500 });
    }
}
