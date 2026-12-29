import crypto from 'node:crypto';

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

// Server-side Razorpay Payment Signature Verification (HMAC-SHA256)
export async function POST(request: Request): Promise<Response> {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return Response.json(
        { ok: false, error: 'Server secret not configured.' },
        { status: 500 }
      );
    }

    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return Response.json({ ok: false, error: 'Payload too large.' }, { status: 413 });
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return Response.json({ ok: false, error: 'Payload too large.' }, { status: 413 });
    }
    let body: Record<string, unknown> = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      return Response.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
    }
    const orderId = String(body?.razorpay_order_id || '').trim();
    const paymentId = String(body?.razorpay_payment_id || '').trim();
    const signature = String(body?.razorpay_signature || '').trim();

    if (!orderId || !paymentId || !signature) {
      return Response.json(
        { ok: false, error: 'Missing payment verification fields.' },
        { status: 400 }
      );
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const receivedBuf = Buffer.from(signature, 'utf8');

    const isValid =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isValid) {
      console.warn('[Razorpay Signature Mismatch]', { orderId, paymentId });
      return Response.json(
        { ok: false, verified: false, error: 'Invalid payment signature.' },
        { status: 400 }
      );
    }

    const record = {
      orderId,
      paymentId,
      planId: String(body?.planId || ''),
      planName: String(body?.planName || ''),
      amountPaidDisplay: String(body?.amountPaidDisplay || ''),
      customerName: String(body?.customerName || ''),
      customerEmail: String(body?.customerEmail || ''),
      customerPhone: String(body?.customerPhone || ''),
      source: 'pricing-razorpay-verified',
      verifiedAt: new Date().toISOString(),
    };

    console.info(
      '[VIMS Razorpay Payment Verified]',
      JSON.stringify({
        orderId: record.orderId,
        paymentId: record.paymentId,
        planId: record.planId,
        planName: record.planName,
        amountPaidDisplay: record.amountPaidDisplay,
        customerEmail: maskEmail(record.customerEmail),
        customerPhone: maskPhone(record.customerPhone),
        verifiedAt: record.verifiedAt,
      })
    );

    const webhookUrl = process.env.VIMS_LEAD_WEBHOOK_URL;
    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      }).catch((err) => console.error('Payment webhook forwarding error:', err));
    }

    return Response.json({
      ok: true,
      verified: true,
      orderId,
      paymentId,
      verifiedAt: record.verifiedAt,
    });
  } catch (err) {
    console.error('[Razorpay Verify Route Exception]', err);
    return Response.json({ ok: false, error: 'Verification failed.' }, { status: 500 });
  }
}
