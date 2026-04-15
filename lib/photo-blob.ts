// lib/photo-blob.ts
// Upload base64 photos to Vercel Blob and return public URLs.
// When Blob is not configured, returns base64 strings as-is.

import { put } from '@vercel/blob';
import { createTraceId, logInfo, logError } from './server-logging';

const HAS_BLOB_TOKEN = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/**
 * Convert a base64 data URL to a Buffer + content type.
 */
function decodeDataUrl(dataUrl: string): { buffer: Buffer; contentType: string } | null {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    return {
        contentType: match[1],
        buffer: Buffer.from(match[2], 'base64'),
    };
}

/**
 * Upload a single base64 photo to Vercel Blob.
 * Returns the public URL.
 * When Blob is unavailable, returns the base64 string unchanged.
 */
async function uploadSinglePhoto(
    base64Photo: string,
    letterId: string,
    index: number,
    traceId: string,
): Promise<string> {
    // If it's already an HTTP URL (e.g. already uploaded), pass through
    if (base64Photo.startsWith('http://') || base64Photo.startsWith('https://')) {
        return base64Photo;
    }

    // Blob is not configured, so pass through
    if (!HAS_BLOB_TOKEN) {
        return base64Photo;
    }

    const decoded = decodeDataUrl(base64Photo);
    if (!decoded) {
        logError('photo_blob.decode_failed', { traceId, letterId, index });
        return base64Photo; // fallback to base64
    }

    const ext = decoded.contentType.split('/')[1] || 'jpg';
    const filename = `letters/${letterId}/photo-${index}.${ext}`;

    try {
        const blob = await put(filename, decoded.buffer, {
            access: 'public',
            contentType: decoded.contentType,
            addRandomSuffix: false,
        });

        logInfo('photo_blob.uploaded', {
            traceId,
            letterId,
            index,
            url: blob.url,
            size: decoded.buffer.length,
        });

        return blob.url;
    } catch (error) {
        logError('photo_blob.upload_failed', { traceId, letterId, index, error });
        // Fallback: return base64 so the letter still works
        return base64Photo;
    }
}

/**
 * Upload all photos for a letter to Vercel Blob.
 * Returns an array of public URLs (or base64 strings when Blob is not configured).
 */
export async function uploadPhotos(
    photos: string[],
    letterId: string,
): Promise<string[]> {
    if (!photos || photos.length === 0) return [];

    const traceId = createTraceId();
    logInfo('photo_blob.batch_started', { traceId, letterId, count: photos.length });

    const results = await Promise.all(
        photos.map((photo, i) => uploadSinglePhoto(photo, letterId, i, traceId)),
    );

    logInfo('photo_blob.batch_completed', { traceId, letterId, count: results.length });
    return results;
}
