// lib/storage.ts
// Letter data persistence.
// - Production: saves/reads JSON files from Vercel Blob
// - Local/dev without Blob token: saves/reads JSON files in ./data/letters

import { put } from '@vercel/blob';
import { promises as fs } from 'fs';
import path from 'path';
import { createTraceId, logInfo, logError } from './server-logging';
import { GiftData } from './types';

const HAS_BLOB_TOKEN = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const LOCAL_LETTERS_DIR = path.join(process.cwd(), 'data', 'letters');

function throwMissingBlobInProduction(feature: string): never {
    throw new Error(`BLOB_READ_WRITE_TOKEN is missing in production. Blob storage is required for ${feature}.`);
}

export interface LetterData extends GiftData {
    createdAt: string;
    recipientEmail?: string;
    senderEmail?: string;
    isAnonymous?: boolean;
    musicUrl?: string;
}

export interface PaymentFinalization {
    gateway: 'cashfree' | 'dodo';
    paymentId: string;
    pendingId?: string | null;
    letterId: string;
    finalizedAt: string;
}

export interface PaymentFinalizationSummary extends PaymentFinalization {
    storagePath?: string;
}

async function ensureLocalLettersDir(): Promise<void> {
    await fs.mkdir(LOCAL_LETTERS_DIR, { recursive: true });
}

function localLetterPath(id: string): string {
    return path.join(LOCAL_LETTERS_DIR, `${id}.json`);
}

function localFinalizationPath(key: string): string {
    return path.join(LOCAL_LETTERS_DIR, 'finalizations', `${key}.json`);
}

function finalizationKey(gateway: string, paymentId: string): string {
    return `${gateway}_${paymentId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

/**
 * Saves letter data and returns a unique ID.
 * Stores as a JSON file in Vercel Blob at letters/{id}/data.json.
 * In local/dev (without Blob token), stores in ./data/letters/{id}.json.
 */
export async function saveLetter(data: Omit<LetterData, 'createdAt'>, preGeneratedId?: string): Promise<string> {
    const traceId = createTraceId();
    const id = preGeneratedId || Math.random().toString(36).substring(2, 10);
    const letterData = { ...data, createdAt: new Date().toISOString() };

    logInfo('storage.save.started', { traceId, id });

    try {
        if (HAS_BLOB_TOKEN) {
            const jsonStr = JSON.stringify(letterData);
            await put(`letters/${id}/data.json`, jsonStr, {
                access: 'public',
                contentType: 'application/json',
                addRandomSuffix: false,
            });
            logInfo('storage.save.blob_succeeded', { traceId, id, bytes: jsonStr.length });
        } else if (!IS_PRODUCTION) {
            await ensureLocalLettersDir();
            const filePath = localLetterPath(id);
            await fs.writeFile(filePath, JSON.stringify(letterData, null, 2), 'utf8');
            logInfo('storage.save.local_file_succeeded', { traceId, id, filePath });
        } else {
            throwMissingBlobInProduction('letters');
        }

        return id;
    } catch (error) {
        logError('storage.save.failed', { traceId, id, error });
        throw error;
    }
}

/**
 * Retrieves letter data by ID.
 * Fetches the JSON file from Vercel Blob.
 * In local/dev (without Blob token), reads from ./data/letters/{id}.json.
 */
export async function getLetter(id: string): Promise<LetterData | null> {
    const traceId = createTraceId();
    logInfo('storage.get.started', { traceId, id });

    try {
        if (HAS_BLOB_TOKEN) {
            // Fetch the JSON directly from the public Blob URL
            const listMod = await import('@vercel/blob');
            const { blobs } = await listMod.list({ prefix: `letters/${id}/data.json`, limit: 1 });

            if (blobs.length === 0) {
                logInfo('storage.get.blob_not_found', { traceId, id });
                return null;
            }

            const response = await fetch(blobs[0].url);
            if (!response.ok) {
                logInfo('storage.get.blob_fetch_failed', { traceId, id, status: response.status });
                return null;
            }

            const data = await response.json() as LetterData;
            logInfo('storage.get.blob_succeeded', { traceId, id });
            return data;
        } else if (!IS_PRODUCTION) {
            const filePath = localLetterPath(id);
            try {
                const raw = await fs.readFile(filePath, 'utf8');
                const data = JSON.parse(raw) as LetterData;
                logInfo('storage.get.local_file_succeeded', { traceId, id, filePath });
                return data;
            } catch {
                logInfo('storage.get.local_file_not_found', { traceId, id, filePath });
                return null;
            }
        } else {
            throwMissingBlobInProduction('letters');
        }
    } catch (error) {
        logError('storage.get.failed', { traceId, id, error });
        throw error;
    }
}

/**
 * Saves a pending gift (unpaid) to a separate namespace.
 */
export async function savePendingGift(data: any): Promise<string> {
    const id = `pending_${Math.random().toString(36).substring(2, 12)}`;
    const finalData = { ...data, createdAt: new Date().toISOString(), isPending: true };
    
    if (HAS_BLOB_TOKEN) {
        await put(`pending/${id}.json`, JSON.stringify(finalData), {
            access: 'public',
            contentType: 'application/json',
            addRandomSuffix: false,
        });
    } else if (!IS_PRODUCTION) {
        await ensureLocalLettersDir();
        const pendingDir = path.join(LOCAL_LETTERS_DIR, 'pending');
        await fs.mkdir(pendingDir, { recursive: true });
        await fs.writeFile(path.join(pendingDir, `${id}.json`), JSON.stringify(finalData, null, 2));
    } else {
        throwMissingBlobInProduction('pending gifts');
    }
    return id;
}

/**
 * Retrieves a pending gift by ID.
 */
export async function getPendingGift(id: string): Promise<any | null> {
    if (HAS_BLOB_TOKEN) {
        const listMod = await import('@vercel/blob');
        const { blobs } = await listMod.list({ prefix: `pending/${id}.json`, limit: 1 });
        if (blobs.length === 0) return null;
        const res = await fetch(blobs[0].url);
        return res.ok ? res.json() : null;
    } else if (!IS_PRODUCTION) {
        const filePath = path.join(LOCAL_LETTERS_DIR, 'pending', `${id}.json`);
        try {
            const raw = await fs.readFile(filePath, 'utf8');
            return JSON.parse(raw);
        } catch {
            return null;
        }
    } else {
        throwMissingBlobInProduction('pending gifts');
    }
    return null;
}

export async function getPaymentFinalization(
    gateway: 'cashfree' | 'dodo',
    paymentId: string,
): Promise<PaymentFinalization | null> {
    const key = finalizationKey(gateway, paymentId);

    if (HAS_BLOB_TOKEN) {
        const listMod = await import('@vercel/blob');
        const { blobs } = await listMod.list({ prefix: `finalizations/${key}.json`, limit: 1 });
        if (blobs.length === 0) return null;
        const res = await fetch(blobs[0].url);
        return res.ok ? res.json() : null;
    } else if (!IS_PRODUCTION) {
        const filePath = localFinalizationPath(key);
        try {
            const raw = await fs.readFile(filePath, 'utf8');
            return JSON.parse(raw) as PaymentFinalization;
        } catch {
            return null;
        }
    } else {
        throwMissingBlobInProduction('payment finalizations');
    }

    return null;
}

export async function savePaymentFinalization(
    finalization: Omit<PaymentFinalization, 'finalizedAt'>,
): Promise<PaymentFinalization> {
    const key = finalizationKey(finalization.gateway, finalization.paymentId);
    const record: PaymentFinalization = {
        ...finalization,
        finalizedAt: new Date().toISOString(),
    };

    if (HAS_BLOB_TOKEN) {
        await put(`finalizations/${key}.json`, JSON.stringify(record), {
            access: 'public',
            contentType: 'application/json',
            addRandomSuffix: false,
        });
    } else if (!IS_PRODUCTION) {
        const finalizationsDir = path.join(LOCAL_LETTERS_DIR, 'finalizations');
        await fs.mkdir(finalizationsDir, { recursive: true });
        await fs.writeFile(localFinalizationPath(key), JSON.stringify(record, null, 2), 'utf8');
    } else {
        throwMissingBlobInProduction('payment finalizations');
    }

    return record;
}

export async function listPaymentFinalizations(limit = 200): Promise<PaymentFinalizationSummary[]> {
    const safeLimit = Math.max(1, Math.min(limit, 500));

    if (HAS_BLOB_TOKEN) {
        const listMod = await import('@vercel/blob');
        const results: PaymentFinalizationSummary[] = [];
        let cursor: string | undefined;

        while (results.length < safeLimit) {
            const response = await listMod.list({
                prefix: 'finalizations/',
                limit: Math.min(100, safeLimit - results.length),
                cursor,
            });

            for (const blob of response.blobs) {
                const res = await fetch(blob.url);
                if (!res.ok) continue;

                const data = await res.json() as PaymentFinalization;
                results.push({
                    ...data,
                    storagePath: blob.pathname,
                });

                if (results.length >= safeLimit) break;
            }

            if (!response.hasMore || !response.cursor || results.length >= safeLimit) {
                break;
            }

            cursor = response.cursor;
        }

        return results.sort((a, b) => b.finalizedAt.localeCompare(a.finalizedAt));
    }

    if (!IS_PRODUCTION) {
        const finalizationsDir = path.join(LOCAL_LETTERS_DIR, 'finalizations');
        try {
            const files = await fs.readdir(finalizationsDir);
            const records = await Promise.all(
                files
                    .filter((file) => file.endsWith('.json'))
                    .map(async (file) => {
                        const raw = await fs.readFile(path.join(finalizationsDir, file), 'utf8');
                        const data = JSON.parse(raw) as PaymentFinalization;
                        return {
                            ...data,
                            storagePath: `finalizations/${file}`,
                        } satisfies PaymentFinalizationSummary;
                    }),
            );

            return records
                .sort((a, b) => b.finalizedAt.localeCompare(a.finalizedAt))
                .slice(0, safeLimit);
        } catch {
            return [];
        }
    }

    throwMissingBlobInProduction('payment finalizations');
}
