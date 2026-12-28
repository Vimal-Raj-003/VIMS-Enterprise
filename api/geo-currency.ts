// Automatic Visitor Country -> Currency Detection (Vercel Edge/Serverless Header)
// India (IN) -> INR (1x base pricing)
// USA, Canada, Europe, and all other international regions -> USD (3x India pricing)

export function GET(request: Request): Response {
  const url = new URL(request.url);
  const queryCountry = (url.searchParams.get('country') || '').trim().toUpperCase();
  const headerCountry = (request.headers.get('x-vercel-ip-country') || '').trim().toUpperCase();
  const country = queryCountry || headerCountry || 'IN';

  const isIndia = country === 'IN';
  const currency = isIndia ? 'INR' : 'USD';
  const multiplier = isIndia ? 1 : 3;

  return Response.json(
    {
      ok: true,
      country,
      currency,
      multiplier,
      source: queryCountry ? 'query' : headerCountry ? 'vercel-ip' : 'default',
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
