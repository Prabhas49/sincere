import { NextRequest, NextResponse } from 'next/server';
import { PaymentGateway } from '@/lib/payment-letter';
import { finalizePaidGift } from '@/lib/payment-finalization';
import { createTraceId, getErrorDetails, logError, logInfo, logWarn } from '@/lib/server-logging';

function getViewUrl(request: NextRequest, letterId: string): string {
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const host = request.headers.get('host');
    return `${protocol}://${host}/letter/${letterId}`;
}

export async function POST(request: NextRequest) {
    const traceId = createTraceId();

    try {
        const body = await request.json();
        const paymentId = typeof body.paymentId === 'string' ? body.paymentId.trim() : '';
        const gateway: PaymentGateway = body.gateway === 'cashfree' ? 'cashfree' : 'dodo';

        if (!paymentId) {
            logWarn('api.payments.finalize.validation_failed', { traceId, reason: 'missing_payment_id' });
            return NextResponse.json({ error: 'Missing payment ID' }, { status: 400 });
        }

        const finalized = await finalizePaidGift(gateway, paymentId);

        logInfo('api.payments.finalize.succeeded', {
            traceId,
            gateway,
            paymentId,
            letterId: finalized.letterId,
            pendingId: finalized.pendingId,
            existing: finalized.existing,
        });

        return NextResponse.json({
            success: true,
            letterId: finalized.letterId,
            letterData: finalized.letterData,
            viewUrl: getViewUrl(request, finalized.letterId),
            existing: finalized.existing,
            senderEmail: finalized.senderEmail,
            senderName: finalized.senderName,
        });
    } catch (error) {
        const status = typeof (error as { status?: unknown })?.status === 'number'
            ? Number((error as { status?: unknown }).status)
            : 500;

        logError('api.payments.finalize.failed', {
            traceId,
            error: getErrorDetails(error),
        });

        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to finalize payment' },
            { status },
        );
    }
}
