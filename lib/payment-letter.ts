import DodoPayments from 'dodopayments';
import { getCashfreeOrder, getCashfreeOrderPayments } from '@/lib/cashfree';
import { getPendingGift } from '@/lib/storage';

export type PaymentGateway = 'cashfree' | 'dodo';

function safeJsonParse(raw: string): Record<string, unknown> | null {
    try {
        return JSON.parse(raw) as Record<string, unknown>;
    } catch {
        return null;
    }
}

function unpackLetterData(raw: unknown): any | null {
    if (typeof raw !== 'string' || !raw) return null;

    const data = safeJsonParse(raw);
    if (!data) return null;

    return {
        occasion: typeof data.oc === 'string' ? data.oc : null,
        mode: typeof data.m === 'string' ? data.m : null,
        relationship: typeof data.rel === 'string' ? data.rel : null,
        tone: typeof data.t === 'string' ? data.t : null,
        letterStyle: data.ls === 'cute' || data.ls === 'golden' || data.ls === 'scrapbook' ? data.ls : 'classic',
        recipientName: typeof data.rn === 'string' ? data.rn : null,
        recipientEmail: typeof data.re === 'string' ? data.re : null,
        senderName: typeof data.sn === 'string' ? data.sn : null,
        senderEmail: typeof data.se === 'string' ? data.se : null,
        isAnonymous: data.an === 1 || data.an === true || data.an === '1' || data.an === 'true',
        scheduledDate: typeof data.sd === 'string' ? data.sd : null,
        scheduledTime: typeof data.st === 'string' ? data.st : null,
        timezone: typeof data.tz === 'string' ? data.tz : null,
        region: data.rg === 'international' ? 'international' : 'india',
    };
}

function baseMetadataLetterData(metadata: Record<string, unknown>) {
    return {
        recipientName: metadata.recipientName,
        recipientEmail: metadata.recipientEmail,
        senderName: metadata.senderName,
        senderEmail: metadata.senderEmail,
        isAnonymous: metadata.isAnonymous === true || metadata.isAnonymous === 'true',
        region: metadata.region || 'india',
        occasion: metadata.occasion || null,
        mode: metadata.mode || null,
        relationship: metadata.relationship || null,
        tone: metadata.tone || null,
        letterStyle: metadata.letterStyle || 'classic',
        scheduledDate: metadata.scheduledDate || null,
        scheduledTime: metadata.scheduledTime || null,
        timezone: metadata.timezone || null,
    };
}

async function resolveLetterDataFromMetadata(metadata: Record<string, unknown>) {
    const ldValue = String(metadata.ld || metadata.letterData || '');

    if (ldValue.startsWith('pending_')) {
        const pendingData = await getPendingGift(ldValue);
        return {
            pendingId: ldValue,
            letterData: pendingData
                ? { ...pendingData, isPending: undefined }
                : null,
        };
    }

    return {
        pendingId: null,
        letterData: unpackLetterData(metadata.ld)
            || unpackLetterData(metadata.letterData)
            || (typeof metadata.letterData === 'string' ? safeJsonParse(metadata.letterData) : null)
            || baseMetadataLetterData(metadata),
    };
}

export async function resolvePaymentLetterData(paymentId: string, gateway: PaymentGateway) {
    if (gateway === 'cashfree') {
        const [order, payments] = await Promise.all([
            getCashfreeOrder(paymentId),
            getCashfreeOrderPayments(paymentId),
        ]);

        const hasSuccessfulPayment = Array.isArray(payments)
            && payments.some((payment: any) => payment?.payment_status === 'SUCCESS');
        const isOrderPaid = order?.order_status === 'PAID';

        if (!hasSuccessfulPayment && !isOrderPaid) {
            const error = new Error('Payment not successful');
            (error as Error & { status?: number }).status = 400;
            throw error;
        }

        const metadata = {
            ...((order?.order_meta || {}) as Record<string, unknown>),
            ...((order?.order_tags || {}) as Record<string, unknown>),
        };
        const resolved = await resolveLetterDataFromMetadata(metadata);

        return {
            paymentStatus: order?.order_status || null,
            metadata,
            ...resolved,
        };
    }

    if (!process.env.DODO_PAYMENTS_API_KEY) {
        throw new Error('DODO_PAYMENTS_API_KEY is not defined');
    }

    const dodo = new DodoPayments({
        bearerToken: process.env.DODO_PAYMENTS_API_KEY,
    });

    const payment = await dodo.payments.retrieve(paymentId);
    if (payment.status !== 'succeeded') {
        const error = new Error('Payment not successful');
        (error as Error & { status?: number }).status = 400;
        throw error;
    }

    const metadata = (payment.metadata || {}) as Record<string, unknown>;
    const resolved = await resolveLetterDataFromMetadata(metadata);

    return {
        paymentStatus: payment.status,
        metadata,
        ...resolved,
    };
}
