import { NextRequest, NextResponse } from 'next/server';
import { getLetter } from '@/lib/storage';
import { createTraceId, logInfo, logError } from '@/lib/server-logging';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const traceId = createTraceId();
    const { id } = await params;

    logInfo('api.letters.get.received', { traceId, id });

    try {
        const letter = await getLetter(id);

        if (!letter) {
            logInfo('api.letters.get.not_found', { traceId, id });
            return NextResponse.json({ error: 'Letter not found' }, { status: 404 });
        }

        logInfo('api.letters.get.succeeded', { traceId, id });
        return NextResponse.json(letter);
    } catch (error) {
        logError('api.letters.get.failed', { traceId, id, error });
        return NextResponse.json({ error: 'Failed to fetch letter' }, { status: 500 });
    }
}
