// Automatic Visitor Country -> Currency Detection (Vercel Edge/Serverless Header)
// Uses Vercel's built-in `x-vercel-ip-country` header with zero third-party rate limits.

const EU_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
]);

const COUNTRY_TO_CURRENCY: Record<string, string> = {
  IN: 'INR',
  US: 'USD',
  AE: 'AED',
  AU: 'AUD',
  GB: 'GBP',
  SG: 'SGD',
  CA: 'CAD',
  SA: 'SAR',
  QA: 'QAR',
  KW: 'KWD',
  OM: 'OMR',
  BH: 'BHD',
  MY: 'MYR',
  NZ: 'NZD',
  CH: 'CHF',
  JP: 'JPY',
  HK: 'HKD',
  ZA: 'ZAR',
  LK: 'LKR',
};

export function GET(request: Request): Response {
  const url = new URL(request.url);
  const queryCountry = (url.searchParams.get('country') || '').trim().toUpperCase();
  const headerCountry = (request.headers.get('x-vercel-ip-country') || '').trim().toUpperCase();
  const country = queryCountry || headerCountry || 'IN';

  let currency = COUNTRY_TO_CURRENCY[country];
  if (!currency && EU_COUNTRIES.has(country)) {
    currency = 'EUR';
  }
  if (!currency) {
    currency = country === 'IN' ? 'INR' : 'USD';
  }

  return Response.json(
    {
      ok: true,
      country,
      currency,
      source: queryCountry ? 'query' : headerCountry ? 'vercel-ip' : 'default',
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
