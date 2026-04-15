import { NextRequest, NextResponse } from 'next/server';
import { verifyCashfreeWebhookSignature } from '@/lib/cashfree';
import { finalizePaidGift } from '@/lib/payment-finalization';
import { createTraceId, getErrorDetails, logError, logInfo, logWarn } from '@/lib/server-logging';

function readOrderId(payload: any): string | null {
  const raw = payload?.data?.order?.order_id
    || payload?.order?.order_id
    || payload?.data?.order_id
    || payload?.order_id
    || null;

  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

function isSuccessfulCashfreeEvent(eventType: string, payload: any): boolean {
  const paymentStatus = String(
    payload?.data?.payment?.payment_status
    || payload?.payment?.payment_status
    || payload?.data?.payment_status
    || payload?.payment_status
    || '',
  ).toUpperCase();

  const orderStatus = String(
    payload?.data?.order?.order_status
    || payload?.order?.order_status
    || payload?.data?.order_status
    || payload?.order_status
    || '',
  ).toUpperCase();

  const normalizedEventType = eventType.toUpperCase();
  return paymentStatus === 'SUCCESS'
    || orderStatus === 'PAID'
    || normalizedEventType.includes('SUCCESS')
    || normalizedEventType.includes('PAID');
}

export async function POST(request: NextRequest) {
  const traceId = createTraceId();

  try {
    const body = await request.text();
    const signature = request.headers.get('x-webhook-signature');
    const timestamp = request.headers.get('x-webhook-timestamp');

    if (!signature || !timestamp) {
      logWarn('api.webhooks.cashfree.request.invalid_headers', {
        traceId,
        signaturePresent: Boolean(signature),
        timestampPresent: Boolean(timestamp),
      });
      return NextResponse.json({ error: 'Missing webhook signature headers' }, { status: 400 });
    }

    let verifiedEvent;
    try {
      verifiedEvent = verifyCashfreeWebhookSignature(signature, body, timestamp);
    } catch (error) {
      logWarn('api.webhooks.cashfree.request.signature_invalid', {
        traceId,
        error: getErrorDetails(error),
      });
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    let parsedBody: any = null;
    try {
      parsedBody = JSON.parse(body);
    } catch {
      parsedBody = null;
    }

    const payload = verifiedEvent?.object || parsedBody?.data || parsedBody || null;
    const eventType = verifiedEvent?.type || parsedBody?.type || parsedBody?.event || (payload as any)?.type || (payload as any)?.event || 'unknown';
    const orderId = readOrderId(payload);

    logInfo('api.webhooks.cashfree.event.received', {
      traceId,
      eventType,
      orderId,
      bodyLength: body.length,
      payload,
    });

    if (orderId && isSuccessfulCashfreeEvent(eventType, payload)) {
      try {
        const finalized = await finalizePaidGift('cashfree', orderId);
        logInfo('api.webhooks.cashfree.payment.finalized', {
          traceId,
          eventType,
          orderId,
          letterId: finalized.letterId,
          existing: finalized.existing,
        });
      } catch (error) {
        logError('api.webhooks.cashfree.payment.finalize_failed', {
          traceId,
          eventType,
          orderId,
          error: getErrorDetails(error),
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    logError('api.webhooks.cashfree.request.failed', {
      traceId,
      error: getErrorDetails(error),
    });
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
