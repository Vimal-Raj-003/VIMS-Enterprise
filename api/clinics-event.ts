/** Counts what visitors of /clinics click. Holds no personal data; read it in the Vercel logs. */
const EVENTS = new Set(['book_audit_click', 'demo_click', 'loom_open', 'loom_sent', 'booking_scheduled']);
const PLACES = new Set(['header', 'hero', 'dental', 'med-spa']);

export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  if (!EVENTS.has(body?.event)) return new Response(null, { status: 400 });
  console.info('[VIMS Clinics Event]', JSON.stringify({ event: body.event, place: PLACES.has(body.place) ? body.place : '' }));
  return new Response(null, { status: 204 });
}
