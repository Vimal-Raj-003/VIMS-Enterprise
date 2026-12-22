import crypto from 'node:crypto';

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

    const body = await request.json().catch(() => ({}));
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

    console.info('[VIMS Enterprise Razorpay Payment Verified]', JSON.stringify(record));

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
