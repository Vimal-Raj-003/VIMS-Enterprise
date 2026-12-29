import React, { useState } from 'react';
import HeroSection from '../components/HeroSection';
import { CLINICS_URL } from '../constants';
import {
  CheckCircle2,
  ArrowRight,
  Calendar,
  Smartphone,
  Search,
  CreditCard,
  BarChart3,
} from 'lucide-react';

interface WebsiteCreationPageProps {
  onOpenBooking: (topic?: string) => void;
}

const ARCHITECTURE_TRACKS = [
  {
    id: 'b2b',
    badge: 'Executive Corporate & B2B',
    title: 'High-Authority B2B Websites & Portals',
    summary:
      'Custom React/TypeScript websites engineered around human clarity, brand credibility, and effortless discovery calls.',
    deliverables: [
      'Clean bespoke design system (Light & Dark modes)',
      'Clear storytelling, summit proof & team showcases',
      'Embedded Cal.com booking, CRM forms & WhatsApp',
      'Core Web Vitals speed & technical SEO setup',
    ],
  },
  {
    id: 'ecommerce',
    badge: 'Online Stores & D2C',
    title: 'End-to-End Custom E-Commerce Platforms',
    summary:
      'Cohesive online storefronts where customers browse variants, pay securely, and receive instant order updates.',
    deliverables: [
      'Product catalog, variants, search & filters',
      'Streamlined cart, shipping rules & verified checkouts',
      'Automated customer order emails & stock control',
      'Complete admin console handover & team training',
    ],
  },
  {
    id: 'webapps',
    badge: 'SaaS & Client Portals',
    title: 'Custom Web Applications & Dashboards',
    summary:
      'Full-stack React and TypeScript portals built around internal team roles, live operations, and API integrations.',
    deliverables: [
      'Role-based multi-tenant client & staff dashboards',
      'Live reporting, exports & API webhook bridges',
      'Grounded AI concierge assistants inside your portal',
      'Responsive device QA & production observability',
    ],
  },
];

const SEVEN_STEPS = [
  { step: '01 Plan', detail: 'Align on goals, sitemap & conversion flow.' },
  { step: '02 Design', detail: 'Craft typography, layout & imagery.' },
  { step: '03 Content', detail: 'Structure clear narratives & assets.' },
  { step: '04 Funnel', detail: 'Wire calendars, forms or cart checkout.' },
  { step: '05 Integrate', detail: 'Connect payment gateways, CRM & WhatsApp.' },
  { step: '06 QA Test', detail: 'Verify mobile speed & edge cases.' },
  { step: '07 Launch', detail: 'Deploy cleanly & train your admin team.' },
];

const WebsiteCreationPage: React.FC<WebsiteCreationPageProps> = ({ onOpenBooking }) => {
  const [selectedTrack, setSelectedTrack] = useState(0);
  const track = ARCHITECTURE_TRACKS[selectedTrack];

  return (
    <div className="bg-white dark:bg-[#130926]">
      <HeroSection
        headline="Human-centered websites, built from scratch"
        subtext="Clean, responsive B2B corporate websites, web apps, and online stores built around human trust, never generic template clutter."
        primaryCta={{
          text: 'Scope Your Website',
          onClick: () => onOpenBooking('Custom Website & E-Commerce Consultation'),
        }}
        secondaryCta={{
          text: 'Explore Build Tracks',
          onClick: () => document.getElementById('web-tracks')?.scrollIntoView({ behavior: 'smooth' }),
        }}
        scene="web"
        ground="sky"
        turn={{ problem: 'Your site feels broken, so visitors leave.', answer: 'Everything in place, built around your brand.' }}
        chapters={[
          {
            scene: 'phone',
            ground: 'mist',
            title: 'Designed for the phone first',
            text: 'The same site rearranges itself for a small screen, with payment and booking flows built in.',
          },
          {
            scene: 'gauge',
            ground: 'night',
            title: 'Fast to open, easy to find',
            text: 'Core Web Vitals speed, technical SEO, schema and conversion analytics are part of the build.',
          },
        ]}
      />

      {/* Interactive Web Tracks */}
      <section id="web-tracks" className="py-16 md:py-22 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="max-w-2xl">
            <p className="text-sm text-[#5B2F98] dark:text-violet-300 font-semibold">
              Platform Architecture
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-display font-bold text-slate-900 dark:text-white">
              Select the Digital Platform Your Business Needs
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Run a US dental clinic or med spa?{' '}
              <a href={CLINICS_URL} className="font-semibold text-[#5B2F98] dark:text-violet-300 underline underline-offset-4">
                See the clinics page
              </a>
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              {ARCHITECTURE_TRACKS.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTrack(i)}
                  className={`w-full text-left p-5 rounded-xl transition-all ${
                    selectedTrack === i
                      ? 'bg-[#5B2F98] text-white'
                      : 'bg-[#F3EFF9] dark:bg-slate-800/70 text-slate-900 dark:text-white hover:bg-slate-200/70'
                  }`}
                >
                  <span className="text-sm opacity-80">{t.badge}</span>
                  <h3 className="text-base sm:text-lg font-display font-bold mt-1">{t.title}</h3>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 lg:pl-6 space-y-6">
              <span className="text-sm text-[#1F6FAE] dark:text-sky-400 font-semibold">
                {track.badge}
              </span>
              <h3 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
                {track.title}
              </h3>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">{track.summary}</p>

              <div className="space-y-3 pt-1">
                {track.deliverables.map((d) => (
                  <div key={d} className="flex items-start gap-3 text-sm sm:text-base text-slate-800 dark:text-slate-200">
                    <CheckCircle2 size={17} className="text-[#1F6FAE] dark:text-sky-400 shrink-0 mt-1" />
                    <span>{d}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onOpenBooking(track.title)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#5B2F98] hover:bg-[#4A2480] text-white text-sm font-semibold transition-all"
              >
                <Calendar size={15} />
                <span>Discuss {track.badge}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: <Smartphone size={17} />, label: 'Mobile-First Responsive UX' },
              { icon: <Search size={17} />, label: 'Technical SEO & Schema' },
              { icon: <CreditCard size={17} />, label: 'Payment & Booking Flows' },
              { icon: <BarChart3 size={17} />, label: 'Conversion Analytics' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                <span className="text-[#5B2F98] dark:text-violet-300">{f.icon}</span>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7-Step Launch Process */}
      <section className="py-16 md:py-22 px-4 sm:px-6 lg:px-8 editorial-section-alt">
        <div className="max-w-7xl mx-auto space-y-10">
          <h2 className="text-3xl font-display font-bold text-slate-900 dark:text-white">
            Seven Steps From Idea to Launch
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {SEVEN_STEPS.map((s) => (
              <div key={s.step} className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-1.5">
                <div className="text-sm font-bold text-[#5B2F98] dark:text-violet-300">{s.step}</div>
                <p className="text-sm text-slate-600 dark:text-slate-400">{s.detail}</p>
              </div>
            ))}

            <div className="border-t-2 border-[#5B2F98] pt-4 space-y-2">
              <div className="text-sm font-display font-bold text-slate-900 dark:text-white">Ready to Scope?</div>
              <p className="text-sm text-slate-600 dark:text-slate-400">Map your site &amp; timeline with our engineering team.</p>
              <button
                type="button"
                onClick={() => onOpenBooking('Website Build Scope')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B2F98] dark:text-violet-300 hover:underline pt-1"
              >
                <span>Book Free 15-Min Audit</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Verified Client Case Studies */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-200/80 dark:border-slate-800 bg-[#F8F6FC] dark:bg-[#180C2E]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5B2F98] dark:text-violet-300">
              Verified Client Outcomes
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
              Real Production Systems Shipped for Growing Teams
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                client: 'Nangai Pharmacy & Ameer Jewellery',
                sector: 'Retail & E-Commerce',
                problem: 'Manual catalog inquiries and slow mobile ordering were losing repeat buyers.',
                solution: 'Fast mobile-first storefronts with variant filters, verified Razorpay checkout, and WhatsApp order alerts.',
                outcome: '24/7 online ordering with clean admin inventory control.',
              },
              {
                client: 'Hexuno, Radent & Piest Systems',
                sector: 'B2B & Engineering',
                problem: 'Outdated static sites failed to represent technical credibility to enterprise leads.',
                solution: 'Custom React/TypeScript web platforms with structured SEO schema, HSTS security, and direct booking flows.',
                outcome: 'Sub-second load speed and higher qualified enterprise inquiries.',
              },
              {
                client: 'US Dental Clinics & Med Spas',
                sector: 'Healthcare & Aesthetics',
                problem: 'After-hours clinic visitors bounced on slow mobile sites without booking.',
                solution: 'Dedicated fast clinic websites with 24/7 automated calendar booking and AI patient intake.',
                outcome: 'Captures after-hours patients automatically without front-desk overload.',
              },
            ].map((cs) => (
              <div
                key={cs.client}
                className="rounded-2xl bg-white dark:bg-[#1D1036] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="text-xs font-bold text-[#5B2F98] dark:text-violet-300">{cs.sector}</div>
                  <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">{cs.client}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">Challenge:</strong> {cs.problem}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">Built:</strong> {cs.solution}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-[#1F6FAE] dark:text-sky-400">
                  Outcome: {cs.outcome}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default WebsiteCreationPage;
