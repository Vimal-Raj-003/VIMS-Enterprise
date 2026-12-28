/** Counts what visitors of /clinics click. Holds no personal data; read it in the Vercel logs. */
const EVENTS = new Set(['book_audit_click', 'demo_click', 'loom_open', 'loom_sent', 'booking_scheduled']);
const PLACES = new Set(['header', 'hero', 'dental', 'med-spa']);
const MAX_BODY_BYTES = 4_096;

export async function POST(request: Request): Promise<Response> {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) return new Response(null, { status: 413 });
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });
  let body: { event?: string; place?: string } | null = null;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || !EVENTS.has(body.event || '')) return new Response(null, { status: 400 });
  console.info('[VIMS Clinics Event]', JSON.stringify({ event: body.event, place: PLACES.has(body.place || '') ? body.place : '' }));
  return new Response(null, { status: 204 });
}
