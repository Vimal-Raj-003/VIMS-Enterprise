const MAX_BODY_BYTES = 16_384;

function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 1) return email ? '***' : '';
  return `${email.slice(0, 2)}***${email.slice(at)}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 4) return digits ? '****' : '';
  return `***${digits.slice(-4)}`;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return Response.json({ ok: false, error: 'Payload too large' }, { status: 413 });
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return Response.json({ ok: false, error: 'Payload too large' }, { status: 413 });
    }

    const payload = raw ? JSON.parse(raw) : {};
    const lead = {
      name: String(payload?.name || '').trim().slice(0, 120),
      email: String(payload?.email || '').trim().slice(0, 160),
      phone: String(payload?.phone || '').trim().slice(0, 40),
      company: String(payload?.company || '').trim().slice(0, 160),
      topic: String(payload?.topic || payload?.service || '').trim().slice(0, 160),
      notes: String(payload?.notes || payload?.message || '').trim().slice(0, 2000),
      source: String(payload?.source || 'website').slice(0, 60),
      submittedAt: new Date().toISOString(),
    };

    console.info(
      '[VIMS Lead Received]',
      JSON.stringify({
        company: lead.company,
        topic: lead.topic,
        source: lead.source,
        email: maskEmail(lead.email),
        phone: maskPhone(lead.phone),
        submittedAt: lead.submittedAt,
      })
    );

    const webhookUrl = process.env.VIMS_LEAD_WEBHOOK_URL;
    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
      }).catch((err) => console.error('Lead webhook forwarding error:', err));
    }

    return Response.json({ ok: true, receivedAt: lead.submittedAt });
  } catch (err) {
    console.error('VIMS lead route error:', err);
    return Response.json({ ok: false }, { status: 400 });
  }
}
