const gatewayBase = (): string => (process.env.AI_API_URL || process.env.GEMINI_GATEWAY_URL || '').replace(/\/$/, '');
const clientKey = (): string | null => (process.env.GATEWAY_CLIENT_API_KEY || process.env.CLIENT_API_KEY || '').trim() || null;

export async function POST(request: Request): Promise<Response> {
  const base = gatewayBase();
  const key = clientKey();
  if (!base || !key) {
    return Response.json({ success: false, error: 'Gateway environment variables are not configured' }, { status: 500 });
  }
  const body = await request.text();
  try {
    const upstream = await fetch(`${base}/api/speech/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
      body,
      signal: AbortSignal.timeout(55_000),
    });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { 'Content-Type': upstream.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    console.error('Speech transcribe proxy failed', err);
    return Response.json({ success: false, error: 'Gateway unreachable' }, { status: 502 });
  }
}
