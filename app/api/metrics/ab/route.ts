import { NextRequest, NextResponse } from 'next/server';
import { getAbMetrics } from '@/lib/ab-metrics';
import { createTraceId, getErrorDetails, logError, logInfo } from '@/lib/server-logging';

function isAuthorized(request: NextRequest): boolean {
  const expectedKey = process.env.METRICS_API_KEY;
  if (!expectedKey) return true;

  const providedHeader = request.headers.get('x-metrics-key');
  const providedQuery = new URL(request.url).searchParams.get('key');
  return providedHeader === expectedKey || providedQuery === expectedKey;
}

export async function GET(request: NextRequest) {
  const traceId = createTraceId();

  if (!isAuthorized(request)) {
    logError('api.metrics.ab.unauthorized', { traceId });
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const metrics = await getAbMetrics();
    logInfo('api.metrics.ab.read', {
      traceId,
      totalPayments: metrics.totals.payments,
    });
    return NextResponse.json({ success: true, metrics });
  } catch (error) {
    logError('api.metrics.ab.read_failed', {
      traceId,
      error: getErrorDetails(error),
    });
    return NextResponse.json({ error: 'Failed to load metrics' }, { status: 500 });
  }
}
