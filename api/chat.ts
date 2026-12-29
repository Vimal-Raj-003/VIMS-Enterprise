const MAX_BODY_BYTES = 16_384;

const VIMS_SYSTEM_PROMPT = `You are the official VIMS AI Concierge on www.vimsenterprise.com.
Be warm, concise, executive, and strictly factual (2 to 3 short paragraphs or crisp bullet points max).

OFFICIAL VIMS ENTERPRISE GROUP KNOWLEDGE BASE:
- Parent Company: VIMS (Established March 2022, MSME Registered: UDYAM-TN-04-0082183, GSTIN: 33BSRPS0448G1ZH, Tamil Nadu, India, serving global B2B & healthcare teams).
- Group Ecosystem: VIMS is the parent B2B engineering group powering Jill-Jill (Voice AI: https://www.jilljill.in/) and Embedded Skills (Automotive & MATLAB Academy: https://embskills.vimsenterprise.com/).
- Verified Leadership Roster:
  1. Sathya M, Founder of VIMS · Guides the vision, governance and long-term growth of the company.
  2. Gautham Raj M, CEO of VIMS · Technology entrepreneur, automotive professional, business strategist, LinkedIn content creator & podcaster leading AI-powered business solutions, enterprise software development, intelligent automation, and digital transformation.
  3. GuruPrasath S, Project Manager · Leads sprint execution across voice, web, CRM & automation delivery.
- Verified Recognition & Summit Presence:
  - Honored on stage by Social Eagle at the TN Digital Summit for Digital Presence & Growth.
- Verified Clients (30+ organizations): Hexuno Technologies, Radent Engineering, Piest Systems, Nangai Pharmacy, Ameer Jewellery, ChipTip, and multi-specialty hospitals.
- Direct Contact & Booking:
  - Email: gauthamraj@vimsenterprise.com
  - Direct WhatsApp / Phone: +91 97896 92447
  - Free 15-Minute Audit: https://cal.com/vims-003/vims-enterprise

FIVE SPECIALIZED B2B NICHES:
1. Voice AI (/ai-voice-agents · Powered by Jill-Jill: https://www.jilljill.in/):
   - Multilingual 24/7 inbound & outbound voice agents (English, Tamil, Hindi & regional languages).
   - Answers FAQs, qualifies leads, books live Google Calendar / Cal.com slots, transfers priority callers to humans, and logs structured CRM call summaries.
2. Custom Website & E-Commerce Creation (/website-creation):
   - Bespoke B2B websites, React/TypeScript web applications, and online stores (catalog, variants, cart, payment checkout, SEO, analytics, and team handover).
   - US dental clinics and med spas have their own page with two demos: https://www.vimsenterprise.com/clinics
3. AI Automations & Autonomous Agent Deployments (/ai-automation):
   - Custom n8n & grounded LLM agent pipelines, Meta/LinkedIn/Web lead deduplication into Zoho/HubSpot CRMs, sub-60s WhatsApp/email outreach, and document workflows.
4. VIMS MediCore HMS (/hms-ecosystem):
   - Connected hospital OS with 40+ OP/IP clinical modules (ABHA, OPD/CPOE, Ambient AI SOAP Scribe, Drug Safety, Lab LIS, Cloud PACS, FEFO Pharmacy, OT, ICU Telemetry, Blood Bank, Cashless TPA).
   - Includes native Doctor, Nursing, and Patient iOS/Android apps with ABDM/ABHA & DPDPA 2023 compliance.
5. Academy (/matlab-fde-academy · Integrated with Embedded Skills: https://embskills.vimsenterprise.com/):
   - Automotive Embedded & MATLAB/Simulink/Stateflow MBD (CAN/CAN FD, LIN, UDS, AUTOSAR, ISO 26262, MIL/SIL/HIL) via Embedded Skills.
   - Forward Deployed Engineer (FDE) Bootcamp: client-facing production AI & agent engineering for students & college cohorts.

STRICT GUARDRAILS (NEVER VIOLATE):
1. PRICING GUIDANCE: Direct visitors to https://www.vimsenterprise.com/pricing for transparent regional pricing (INR in India, USD globally) and invite them to book a Free 15-Min Audit with our team for a custom scope.
2. NO VIMS CARDS & NO HOSTING SERVICES: VIMS does not sell NFC cards (VIMS Cards) or standalone web hosting packages.`;

function buildGroundedReply(userText: string): string {
  const q = userText.toLowerCase();
  const sections: string[] = [];

  if (/(hosting|hostinger|vps hosting|domain hosting|vims card|nfc card|business card|mocha)/i.test(q)) {
    sections.push(
      'VIMS does not offer hosting packages or NFC cards. We focus exclusively on five B2B niches: **Voice AI (Jill-Jill)**, **Custom Web Creation**, **AI Automations**, **VIMS MediCore HMS**, and **Academy (Embedded Skills & FDE)**.'
    );
  }

  if (/(dental|dentist|med ?spa|medspa|aesthetic)/i.test(q)) {
    sections.push(
      'For **US dental clinics and med spas** we build fast clinic websites with 24/7 online booking and AI patient intake. See the page and two demos: https://www.vimsenterprise.com/clinics'
    );
  }

  if (/(award|social eagle|summit|founder|sathya|ceo|gowtham|gautham|guru|team|about|who)/i.test(q)) {
    sections.push(
      '**VIMS** is led by **Sathya M (Founder)**, **Gautham Raj M (CEO)** and **GuruPrasath S (Project Manager)**, recognized on stage by **Social Eagle** at the TN Digital Summit.'
    );
  }

  if (/(voice|call|reception|inbound|outbound|telephony|tamil|jill)/i.test(q)) {
    sections.push(
      'Our **Voice AI** platform (**Jill-Jill**, https://www.jilljill.in/) handles 24/7 inbound and outbound conversations in English, Tamil, Hindi & regional languages, with verified calendar booking, human handoff, and automatic CRM sync.'
    );
  }

  if (/(hms|hospital|clinic|emr|ehr|opd|ipd|icu|pharmacy|abdm|abha|doctor|patient)/i.test(q)) {
    sections.push(
      '**VIMS MediCore HMS** connects **40+ OP and IP clinical modules**, uniting Patient Apps, Ambient AI SOAP Scribe, Cloud PACS/LIS, ICU Telemetry, OT, FEFO Pharmacy, and Cashless TPA with ABDM & DPDPA 2023 compliance.'
    );
  }

  if (/(matlab|simulink|stateflow|mbd|hil|sil|mil|student|training|academy|workshop|college|fde|forward|embedded|embskills)/i.test(q)) {
    sections.push(
      'Our **VIMS Academy** pairs **Embedded Skills** (https://embskills.vimsenterprise.com/, 24 automotive ECU protocol & MATLAB/Simulink MBD modules) with our **Forward Deployed Engineer (FDE)** AI bootcamp for students and colleges.'
    );
  }

  if (/(website|web|ecommerce|e-commerce|store|shop|landing|portal|redesign)/i.test(q)) {
    sections.push(
      'We architect custom B2B websites, React web apps, and end-to-end e-commerce stores, built cleanly with responsive speed, search filters, verified payment checkout, SEO foundations, and full admin handover.'
    );
  }

  if (/(automation|workflow|agent|n8n|crm|zoho|hubspot|whatsapp|lead)/i.test(q)) {
    sections.push(
      'Our **AI Automations & Agent Deployments** connect Meta/LinkedIn Ads, websites, WhatsApp Business, and CRM systems (Zoho, HubSpot, Sheets) with sub-60s lead response and grounded tool-calling LLM workflows.'
    );
  }

  if (/(price|pricing|cost|rate|fee|budget|charge|package|how much|rupee|inr|\$|₹)/i.test(q)) {
    sections.push(
      'You can view our transparent Website, E-Commerce, SAAS, and SAAS + App packages on our **Pricing** page (vimsenterprise.com/pricing), automatically shown in your local region currency. Tap **Free 15-Min Audit** below or WhatsApp **+91 97896 92447** for a tailored scope.'
    );
  }

  if (sections.length > 0) {
    return sections.join('\n\n');
  }

  return 'Hello! I’m the **VIMS Concierge**. Ask me about **Voice AI (Jill-Jill)**, **Web Creation**, **AI Automations**, **MediCore HMS**, or **Academy (Embedded Skills & FDE)**, or book a Free 15-Min Audit with our team.';
}

export async function POST(request: Request): Promise<Response> {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return Response.json({ reply: 'Message too long. Please keep your question concise.' }, { status: 413 });
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return Response.json({ reply: 'Message too long. Please keep your question concise.' }, { status: 413 });
    }
    let body: Record<string, unknown> = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      body = {};
    }
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const latestUserMsg =
      [...messages].reverse().find((m: any) => m?.role === 'user')?.content || '';

    if (!latestUserMsg || typeof latestUserMsg !== 'string') {
      return Response.json({ reply: buildGroundedReply('') });
    }

    if (
      /(price|pricing|cost|rate|fee|budget|how much|rupee|inr|\$|₹|hosting|hostinger|vims card|nfc card|mocha)/i.test(
        latestUserMsg
      )
    ) {
      return Response.json({ reply: buildGroundedReply(latestUserMsg) });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const gatewayToken =
      process.env.AI_GATEWAY_API_KEY ||
      process.env.VERCEL_OIDC_TOKEN ||
      request.headers.get('x-vercel-oidc-token');

    if (geminiKey) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: VIMS_SYSTEM_PROMPT }] },
            contents: messages.slice(-8).map((m: any) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: String(m.content || '').slice(0, 1500) }],
            })),
            generationConfig: { temperature: 0.3, maxOutputTokens: 360 },
          }),
        }
      );

      if (geminiRes.ok) {
        const data: any = await geminiRes.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return Response.json({ reply: text });
      }
    }

    if (gatewayToken) {
      const gwRes = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${gatewayToken}`,
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          temperature: 0.3,
          max_tokens: 360,
          messages: [
            { role: 'system', content: VIMS_SYSTEM_PROMPT },
            ...messages.slice(-8).map((m: any) => ({
              role: m.role === 'assistant' ? 'assistant' : 'user',
              content: String(m.content || '').slice(0, 1500),
            })),
          ],
        }),
      });

      if (gwRes.ok) {
        const data: any = await gwRes.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) return Response.json({ reply: text });
      }
    }

    return Response.json({ reply: buildGroundedReply(latestUserMsg) });
  } catch (err) {
    console.error('VIMS chat handler error:', err);
    return Response.json({ reply: buildGroundedReply('') });
  }
}
