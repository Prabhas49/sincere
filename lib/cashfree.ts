import { Cashfree, CFEnvironment } from "cashfree-pg";
import { createTraceId, getErrorDetails, logError, logInfo } from "./server-logging";


const appId = process.env.CASHFREE_APP_ID;
const secretKey = process.env.CASHFREE_SECRET_KEY;
const envName = (process.env.CASHFREE_ENVIRONMENT || "production").toLowerCase();
const mode = envName === "sandbox" ? CFEnvironment.SANDBOX : CFEnvironment.PRODUCTION;
const cashfree = appId && secretKey ? new Cashfree(mode, appId, secretKey) : null;

export interface CashfreeOrderParams {
    orderAmount: number;
    orderCurrency: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    orderNote?: string;
    metadata?: Record<string, string>;
}

export async function createCashfreeOrder(params: CashfreeOrderParams) {
    const traceId = createTraceId();
    const startedAt = Date.now();
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    if (!cashfree) {
        throw new Error("Cashfree is not configured. Missing CASHFREE_APP_ID or CASHFREE_SECRET_KEY.");
    }

    try {
        logInfo("cashfree.order.create.started", {
            traceId,
            amount: params.orderAmount,
            currency: params.orderCurrency,
            customerEmail: params.customerEmail,
        });

        const safeOrderId = `order_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        const request = {
            order_id: safeOrderId,
            order_amount: Number(params.orderAmount.toFixed(2)),
            order_currency: params.orderCurrency,
            customer_details: {
                customer_id: `cust_${Date.now()}`,
                customer_name: params.customerName || 'Customer',
                customer_email: params.customerEmail,
                customer_phone: params.customerPhone,
            },
            order_meta: {
                return_url: `${baseUrl}/payment/success?payment_id={order_id}&gateway=cashfree`,
            },
            order_tags: params.metadata,
        };

        console.log('CASHFREE_REQUEST_PAYLOAD:', JSON.stringify(request, null, 2));

        const response = await cashfree.PGCreateOrder(request);

        logInfo("cashfree.order.create.succeeded", {
            traceId,
            orderId: response.data.order_id,
            durationMs: Date.now() - startedAt,
        });

        return response.data;
    } catch (error) {
        logError("cashfree.order.create.failed", {
            traceId,
            error: getErrorDetails(error),
            durationMs: Date.now() - startedAt,
        });
        throw error;
    }
}

export async function getCashfreeOrder(orderId: string) {
    const traceId = createTraceId();
    if (!cashfree) {
        throw new Error("Cashfree is not configured. Missing CASHFREE_APP_ID or CASHFREE_SECRET_KEY.");
    }

    try {
        const response = await cashfree.PGFetchOrder(orderId);
        return response.data;
    } catch (error) {
        logError("cashfree.order.fetch.failed", {
            traceId,
            orderId,
            error: getErrorDetails(error),
        });
        throw error;
    }
}

export async function getCashfreeOrderPayments(orderId: string) {
    const traceId = createTraceId();
    if (!cashfree) {
        throw new Error("Cashfree is not configured. Missing CASHFREE_APP_ID or CASHFREE_SECRET_KEY.");
    }

    try {
        const response = await cashfree.PGOrderFetchPayments(orderId);
        return response.data;
    } catch (error) {
        logError("cashfree.order.payments.fetch.failed", {
            traceId,
            orderId,
            error: getErrorDetails(error),
        });
        throw error;
    }
}

export function verifyCashfreeWebhookSignature(signature: string, rawBody: string, timestamp: string) {
    if (!cashfree) {
        throw new Error("Cashfree is not configured. Missing CASHFREE_APP_ID or CASHFREE_SECRET_KEY.");
    }

    return cashfree.PGVerifyWebhookSignature(signature, rawBody, timestamp);
}
