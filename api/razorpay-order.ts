// Server-side Razorpay Order Creator (Vercel Web Standard API Route)
// Reads RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET strictly from server env vars.

const PLAN_BASE_INR: Record<string, { name: string; baseInr: number }> = {
  'static-website': { name: 'Static Website', baseInr: 6999 },
  ecommerce: { name: 'E-Commerce Website', baseInr: 14999 },
  'web-application': { name: 'Web Application', baseInr: 30000 },
  'website-plus-app': { name: 'Website + App', baseInr: 50000 },
  'enterprise-custom': { name: 'Enterprise Custom Solutions', baseInr: 150000 },
};

const ADVANCE_RATIO = 0.4; // 40% initial kickoff payment
const INTL_MARKUP = 1.2; // +20% for non-INR currencies

const INR_PER_UNIT: Record<string, number> = {
  INR: 1,
  USD: 84,
  AED: 22.87,
  AUD: 55,
  GBP: 106,
  EUR: 91,
  SGD: 63,
  CAD: 61,
  SAR: 22.4,
  QAR: 23.07,
  KWD: 274,
  OMR: 218,
  BHD: 223,
  MYR: 19,
  NZD: 50,
  CHF: 96,
  JPY: 0.56,
  HKD: 10.8,
  ZAR: 4.6,
  LKR: 0.28,
};

// Zero-decimal currency handling
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY']);

export async function POST(request: Request): Promise<Response> {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return Response.json(
        {
          ok: false,
          error:
            'Razorpay server credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel Environment Variables.',
        },
        { status: 500 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const planId = String(body?.planId || '').trim();
    const requestedCurrency = String(body?.currency || 'INR').toUpperCase();
    const customerName = String(body?.customerName || '').trim().slice(0, 120);
    const customerEmail = String(body?.customerEmail || '').trim().slice(0, 160);
    const customerPhone = String(body?.customerPhone || '').trim().slice(0, 40);

    const plan = PLAN_BASE_INR[planId];
    if (!plan) {
      return Response.json({ ok: false, error: 'Invalid plan selected.' }, { status: 400 });
    }

    // Always charge in a valid Razorpay-supported currency; default to INR
    const isIntl = requestedCurrency !== 'INR' && Boolean(INR_PER_UNIT[requestedCurrency]);
    const inrTotal = isIntl ? Math.round(plan.baseInr * INTL_MARKUP) : plan.baseInr;
    const inrAdvance = Math.round(inrTotal * ADVANCE_RATIO);

    // Charge Razorpay order in INR paise for maximum payment-method compatibility (UPI, Cards, NetBanking, Intl Cards)
    const orderCurrency = 'INR';
    const amountInPaise = inrAdvance * 100;

    const displayCurrency = isIntl ? requestedCurrency : 'INR';
    const displayRate = INR_PER_UNIT[displayCurrency] || 1;
    const displayAdvance = isIntl
      ? Math.round(inrAdvance / displayRate)
      : inrAdvance;
    const minorMultiplier = ZERO_DECIMAL_CURRENCIES.has(displayCurrency) ? 1 : 100;

    const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const receipt = `vims_${planId.slice(0, 12)}_${Date.now()}`.slice(0, 40);

    const rzResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: orderCurrency,
        receipt,
        notes: {
          planId,
          planName: plan.name,
          displayCurrency,
          displayAdvance: String(displayAdvance),
          displayMinorUnits: String(displayAdvance * minorMultiplier),
          customerName,
          customerEmail,
          customerPhone,
          milestone: '40% Initial Kickoff Payment',
        },
      }),
    });

    const rzData = await rzResponse.json().catch(() => ({}));
    if (!rzResponse.ok || !rzData?.id) {
      console.error('[Razorpay Order Error]', rzResponse.status, rzData);
      return Response.json(
        { ok: false, error: rzData?.error?.description || 'Failed to create Razorpay order.' },
        { status: 502 }
      );
    }

    return Response.json({
      ok: true,
      keyId,
      orderId: rzData.id,
      amount: rzData.amount,
      currency: rzData.currency,
      planName: plan.name,
      inrAdvance,
      displayCurrency,
      displayAdvance,
    });
  } catch (err) {
    console.error('[Razorpay Order Route Exception]', err);
    return Response.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}
