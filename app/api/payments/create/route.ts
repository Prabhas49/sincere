import { NextRequest, NextResponse } from 'next/server';
import { createCashfreeOrder } from '@/lib/cashfree';
import { savePendingGift } from '@/lib/storage';
import { createTraceId, getErrorDetails, logError, logInfo, logWarn, maskEmail } from '@/lib/server-logging';

function isValidEmail(value?: string): boolean {
    if (!value) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function fallbackEmail(value: string | undefined, fallback: string): string {
    const trimmed = String(value || '').trim();
    return trimmed || fallback;
}

function clampText(value: unknown, max: number): string {
    return String(value ?? '').trim().slice(0, max);
}

function normalizeLetterStyle(value: unknown): 'classic' | 'cute' | 'golden' | 'scrapbook' {
    return value === 'cute' || value === 'golden' || value === 'scrapbook' ? value : 'classic';
}

function resolveDodoProductId(region: 'india' | 'international'): string | null {
    const indiaProductId = process.env.DODO_PRODUCT_ID_INDIA?.trim();
    const internationalProductId = process.env.DODO_PRODUCT_ID_INTL?.trim();
    const genericProductId = process.env.DODO_PRODUCT_ID?.trim();

    if (region === 'india') {
        return indiaProductId || genericProductId || internationalProductId || null;
    }

    return internationalProductId || genericProductId || indiaProductId || null;
}

function packLetterData(data: {
    occasion: string;
    mode: string;
    relationship: string;
    tone: string;
    letterStyle: 'classic' | 'cute' | 'golden' | 'scrapbook';
    recipientName: string;
    recipientEmail: string;
    senderName: string;
    senderEmail: string;
    isAnonymous: boolean;
    scheduledDate: string;
    scheduledTime: string;
    timezone: string;
    region: 'india' | 'international';
}): string {
    return JSON.stringify({
        m: data.mode,
        oc: data.occasion,
        rel: data.relationship,
        t: data.tone,
        ls: data.letterStyle,
        rn: data.recipientName,
        re: data.recipientEmail,
        sn: data.senderName,
        se: data.senderEmail,
        an: data.isAnonymous ? 1 : 0,
        sd: data.scheduledDate,
        st: data.scheduledTime,
        tz: data.timezone,
        rg: data.region,
    });
}

export async function POST(request: NextRequest) {
    const traceId = createTraceId();
    try {
        const body = await request.json();
        const {
            recipientName,
            recipientEmail,
            senderName,
            senderEmail,
            isAnonymous,
            letterData, // The full form data to store
            formData, // Backward compatibility for older client payload
            region // 'india' or 'international'
        } = body;

        const resolvedRegion: 'india' | 'international' = region === 'india' ? 'india' : 'international';
        const resolvedLetterData = letterData ?? formData ?? null;
        const resolvedRecipientName = String(recipientName || '').trim();
        const resolvedRecipientEmail = fallbackEmail(
            typeof recipientEmail === 'string' ? recipientEmail : undefined,
            'customer@sincere.com',
        );
        const resolvedSenderName = String(senderName || '').trim();
        const resolvedSenderEmail = fallbackEmail(
            typeof senderEmail === 'string' ? senderEmail : undefined,
            'customer@sincere.com',
        );

        logInfo('api.payments.create.request.received', {
            traceId,
            region: resolvedRegion,
            hasLetterData: Boolean(resolvedLetterData),
            recipientEmail: maskEmail(resolvedRecipientEmail),
            senderEmail: maskEmail(resolvedSenderEmail),
        });

        if (!resolvedRecipientName || !resolvedSenderName) {
            logWarn('api.payments.create.request.validation_failed', {
                traceId,
                reason: 'missing_required_names',
            });
            return NextResponse.json(
                { error: 'Missing required name fields' },
                { status: 400 }
            );
        }

        if (!isValidEmail(resolvedRecipientEmail) || !isValidEmail(resolvedSenderEmail)) {
            logWarn('api.payments.create.request.validation_failed', {
                traceId,
                reason: 'invalid_email',
                recipientEmail: maskEmail(resolvedRecipientEmail),
                senderEmail: maskEmail(resolvedSenderEmail),
            });
            return NextResponse.json(
                { error: 'Invalid recipient or sender email' },
                { status: 400 }
            );
        }

        const isIndia = resolvedRegion === 'india';
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
        const cashfreeAmount = Number(process.env.CASHFREE_PRICE_INR || '99');
        const resolvedCashfreeAmount = Number.isFinite(cashfreeAmount) && cashfreeAmount > 0
            ? cashfreeAmount
            : 99;

        const pendingId = await savePendingGift(resolvedLetterData);
        logInfo('api.payments.create.pending_saved', { traceId, pendingId });

        if (isIndia) {
            logInfo('api.payments.create.cashfree.started', {
                traceId,
                amount: resolvedCashfreeAmount,
                currency: 'INR',
                customerEmail: maskEmail(resolvedSenderEmail || resolvedRecipientEmail),
            });

            const cashfreeOrder = await createCashfreeOrder({
                orderAmount: resolvedCashfreeAmount,
                orderCurrency: 'INR',
                customerName: resolvedSenderName || resolvedRecipientName || 'Customer',
                customerEmail: resolvedSenderEmail || resolvedRecipientEmail,
                customerPhone: '9876543210',
                orderNote: `Premium Gift Unlock`,
                metadata: {
                    ld: pendingId, // Pass the pending ID instead of packed data
                },
            });

            logInfo('api.payments.create.cashfree.succeeded', {
                traceId,
                orderId: cashfreeOrder.order_id,
                hasSessionId: Boolean(cashfreeOrder.payment_session_id),
            });

            return NextResponse.json({
                success: true,
                gateway: 'cashfree',
                paymentId: cashfreeOrder.order_id,
                paymentSessionId: cashfreeOrder.payment_session_id,
                checkoutUrl: `https://payments.cashfree.com/order/#${cashfreeOrder.payment_session_id}`,
            });
        }

        if (!process.env.DODO_PAYMENTS_API_KEY) {
            logError('api.payments.create.config.missing', {
                traceId,
                key: 'DODO_PAYMENTS_API_KEY',
            });
            return NextResponse.json({ error: 'DODO_PAYMENTS_API_KEY is not defined' }, { status: 500 });
        }

        const { default: DodoPayments } = await import('dodopayments');
        const dodo = new DodoPayments({
            bearerToken: process.env.DODO_PAYMENTS_API_KEY,
        });

        const productId = resolveDodoProductId(resolvedRegion);

        if (!productId) {
            logError('api.payments.create.dodo.config.invalid', {
                traceId,
                region: resolvedRegion,
            });
            return NextResponse.json(
                { error: 'Product not configured for this region' },
                { status: 500 }
            );
        }

        const payment = await dodo.payments.create({
            billing: {
                city: 'NA',
                country: isIndia ? 'IN' : 'US',
                state: 'NA',
                street: 'NA',
                zipcode: isIndia ? '000000' : '00000',
            },
            customer: {
                email: resolvedSenderEmail || resolvedRecipientEmail,
                name: resolvedSenderName || resolvedRecipientName,
            },
            product_cart: [
                {
                    product_id: productId,
                    quantity: 1,
                },
            ],
            payment_link: true,
            return_url: `${baseUrl}/payment/success`,
            metadata: {
                region: resolvedRegion,
                ld: pendingId, // Pass the pending ID
                product_id_used: productId,
            },
        });

        logInfo('api.payments.create.dodo.succeeded', {
            traceId,
            paymentId: payment.payment_id,
            region: resolvedRegion,
            productId,
        });

        return NextResponse.json({
            success: true,
            gateway: 'dodo',
            paymentLink: payment.payment_link,
            paymentId: payment.payment_id,
        });

    } catch (error) {
        console.error('PAYMENT_CREATE_CRASHED:', error);
        const err = error as any;
        const status = err?.status || err?.response?.status;
        const code = err?.code || err?.response?.data?.code;
        const message = err?.message || err?.response?.data?.message || 'Unknown error';

        // Log the full response data if available
        if (err?.response?.data) {
            console.error('PAYMENT_ERROR_RESPONSE_DATA:', JSON.stringify(err.response.data, null, 2));
        }

        logError('api.payments.create.request.failed', {
            traceId,
            status,
            code,
            message,
            error: getErrorDetails(error),
        });
        return NextResponse.json({
            error: message || 'Failed to create payment session',
            code: code || null,
            traceId,
        }, { status: 500 });
    }
}
