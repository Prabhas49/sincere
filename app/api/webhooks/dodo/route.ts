import DodoPayments from 'dodopayments';
import { NextRequest, NextResponse } from 'next/server';
import { recordPaymentMetric } from '@/lib/ab-metrics';
import { finalizePaidGift } from '@/lib/payment-finalization';
import { createTraceId, getErrorDetails, logError, logInfo, logWarn } from '@/lib/server-logging';

export async function POST(request: NextRequest) {
    const traceId = createTraceId();
    const webhookKey = process.env.DODO_PAYMENTS_WEBHOOK_KEY || process.env.DODO_WEBHOOK_SECRET || null;

    if (!process.env.DODO_PAYMENTS_API_KEY) {
        logError('api.webhooks.dodo.config.missing', {
            traceId,
            key: 'DODO_PAYMENTS_API_KEY',
        });
        return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const dodo = new DodoPayments({
        bearerToken: process.env.DODO_PAYMENTS_API_KEY,
        webhookKey,
    });

    try {
        const body = await request.text();
        const headers = Object.fromEntries(request.headers.entries());
        let event: any;

        if (webhookKey) {
            try {
                event = dodo.webhooks.unwrap(body, {
                    headers,
                    key: webhookKey,
                });
            } catch (err) {
                logWarn('api.webhooks.dodo.signature.invalid', {
                    traceId,
                    headerKeys: Object.keys(headers),
                });
                return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
            }
        } else {
            logWarn('api.webhooks.dodo.signature.skipped', {
                traceId,
                reason: 'missing_dodo_webhook_key',
            });
            try {
                event = dodo.webhooks.unsafeUnwrap(body);
            } catch {
                return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
            }
        }

        const eventType = event.type || event.event_type;
        logInfo('api.webhooks.dodo.event.received', {
            traceId,
            eventType,
        });

        switch (eventType) {
            case 'payment.completed':
            case 'payment.succeeded':
                await handlePaymentSuccess(event, traceId);
                break;
            case 'payment.failed':
                logWarn('api.webhooks.dodo.payment.failed', {
                    traceId,
                    paymentId: event.data?.id || event.id,
                });
                break;
            default:
                logInfo('api.webhooks.dodo.event.unhandled', {
                    traceId,
                    eventType,
                });
        }

        return NextResponse.json({ received: true });

    } catch (error) {
        logError('api.webhooks.dodo.request.failed', {
            traceId,
            error: getErrorDetails(error),
        });
        return NextResponse.json(
            { error: 'Webhook processing failed' },
            { status: 500 }
        );
    }
}

async function handlePaymentSuccess(event: any, traceId: string) {
    try {
        const data = event.data || event;
        const metadata = data.metadata || {};
        const paymentId = data.payment_id || data.id;
        const pendingId = typeof metadata.ld === 'string' ? metadata.ld : null;

        const metricResult = await recordPaymentMetric({
            paymentId: String(paymentId || ''),
            productId: metadata.product_id_used || data.product_id || null,
            variant: metadata.ab_test_variant || null,
            region: metadata.region || null,
        });

        let finalizedLetterId: string | null = null;
        if (paymentId) {
            const finalized = await finalizePaidGift('dodo', String(paymentId));
            finalizedLetterId = finalized.letterId;
        }

        logInfo('api.webhooks.dodo.payment.succeeded', {
            traceId,
            paymentId,
            pendingId,
            finalizedLetterId,
            productIdUsed: metadata.product_id_used || null,
            variant: metadata.ab_test_variant || null,
            region: metadata.region || null,
            metricsRecorded: metricResult.recorded,
            metricsReason: metricResult.reason || null,
        });

    } catch (e) {
        logError('api.webhooks.dodo.payment.succeeded_processing_failed', {
            traceId,
            error: getErrorDetails(e),
        });
    }
}
