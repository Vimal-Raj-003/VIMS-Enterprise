import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Calendar,
  MessageSquare,
  Globe,
  ChevronDown,
  Search,
  ShieldCheck,
  Sparkles,
  Clock,
  CreditCard,
  Layers,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { COMPANY_CONTACT } from '../constants';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, callback: (resp: unknown) => void) => void;
    };
  }
}

interface PricingPageProps {
  onOpenBooking: (topic?: string) => void;
}

type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'AED'
  | 'AUD'
  | 'GBP'
  | 'EUR'
  | 'SGD'
  | 'CAD'
  | 'SAR'
  | 'QAR'
  | 'KWD'
  | 'OMR'
  | 'BHD'
  | 'MYR'
  | 'NZD'
  | 'JPY'
  | 'CHF'
  | 'ZAR'
  | 'HKD'
  | 'LKR';

interface CurrencyConfig {
  code: CurrencyCode;
  label: string;
  region: string;
  flag: string;
  symbol: string;
  inrPerUnit: number;
  markup: number; // 1.0 for INR, 1.20 (+20%) for foreign clients
  taxNote: string;
  isInternational: boolean;
}

const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    label: 'India',
    region: 'India',
    flag: 'IN',
    symbol: '₹',
    inrPerUnit: 1,
    markup: 1.0,
    taxNote: '+ GST',
    isInternational: false,
  },
  USD: {
    code: 'USD',
    label: 'USA / Global',
    region: 'United States / Global',
    flag: 'US',
    symbol: '$',
    inrPerUnit: 84,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  AED: {
    code: 'AED',
    label: 'UAE / Dubai',
    region: 'UAE / Dubai',
    flag: 'AE',
    symbol: 'AED ',
    inrPerUnit: 22.87,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  AUD: {
    code: 'AUD',
    label: 'Australia',
    region: 'Australia',
    flag: 'AU',
    symbol: 'A$',
    inrPerUnit: 55,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  GBP: {
    code: 'GBP',
    label: 'United Kingdom',
    region: 'United Kingdom',
    flag: 'GB',
    symbol: '£',
    inrPerUnit: 106,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  EUR: {
    code: 'EUR',
    label: 'Europe (EU)',
    region: 'Europe',
    flag: 'EU',
    symbol: '€',
    inrPerUnit: 91,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  SGD: {
    code: 'SGD',
    label: 'Singapore',
    region: 'Singapore',
    flag: 'SG',
    symbol: 'S$',
    inrPerUnit: 63,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  CAD: {
    code: 'CAD',
    label: 'Canada',
    region: 'Canada',
    flag: 'CA',
    symbol: 'C$',
    inrPerUnit: 61,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  SAR: {
    code: 'SAR',
    label: 'Saudi Arabia',
    region: 'Saudi Arabia',
    flag: 'SA',
    symbol: 'SAR ',
    inrPerUnit: 22.4,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  QAR: {
    code: 'QAR',
    label: 'Qatar',
    region: 'Qatar',
    flag: 'QA',
    symbol: 'QAR ',
    inrPerUnit: 23.07,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  KWD: {
    code: 'KWD',
    label: 'Kuwait',
    region: 'Kuwait',
    flag: 'KW',
    symbol: 'KWD ',
    inrPerUnit: 274,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  OMR: {
    code: 'OMR',
    label: 'Oman',
    region: 'Oman',
    flag: 'OM',
    symbol: 'OMR ',
    inrPerUnit: 218,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  BHD: {
    code: 'BHD',
    label: 'Bahrain',
    region: 'Bahrain',
    flag: 'BH',
    symbol: 'BHD ',
    inrPerUnit: 223,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  MYR: {
    code: 'MYR',
    label: 'Malaysia',
    region: 'Malaysia',
    flag: 'MY',
    symbol: 'RM ',
    inrPerUnit: 19,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  NZD: {
    code: 'NZD',
    label: 'New Zealand',
    region: 'New Zealand',
    flag: 'NZ',
    symbol: 'NZ$',
    inrPerUnit: 50,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  CHF: {
    code: 'CHF',
    label: 'Switzerland',
    region: 'Switzerland',
    flag: 'CH',
    symbol: 'CHF ',
    inrPerUnit: 96,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  JPY: {
    code: 'JPY',
    label: 'Japan',
    region: 'Japan',
    flag: 'JP',
    symbol: '¥',
    inrPerUnit: 0.56,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  HKD: {
    code: 'HKD',
    label: 'Hong Kong',
    region: 'Hong Kong',
    flag: 'HK',
    symbol: 'HK$',
    inrPerUnit: 10.8,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  ZAR: {
    code: 'ZAR',
    label: 'South Africa',
    region: 'South Africa',
    flag: 'ZA',
    symbol: 'R',
    inrPerUnit: 4.6,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
  LKR: {
    code: 'LKR',
    label: 'Sri Lanka',
    region: 'Sri Lanka',
    flag: 'LK',
    symbol: 'LKR ',
    inrPerUnit: 0.28,
    markup: 1.2,
    taxNote: '+ Taxes',
    isInternational: true,
  },
};

interface PricingPlan {
  id: string;
  name: string;
  tagline: string;
  description: string;
  baseInr: number;
  originalBaseInr?: number;
  isCustomQuote?: boolean;
  priceSuffix: string;
  supportBadge?: string;
  popular?: boolean;
  timeline: string;
  ctaLabel: string;
  features: string[];
  deliverables: string[];
  bestFor: string;
}

const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'static-website',
    name: 'Website',
    tagline: 'Launch Online Fast',
    description:
      'Clean, responsive business website ideal for startups, portfolios, clinics, and local brands.',
    baseInr: 6999,
    priceSuffix: '+ GST',
    supportBadge: '1 Month Support',
    timeline: '3–4 Days',
    ctaLabel: 'Select Website Plan',
    bestFor: 'Startups, portfolios, local service businesses & consultants',
    features: [
      'Up to 5 Custom Designed Pages',
      'Mobile-First Responsive Layout',
      'Contact Form Integration',
      'Basic Technical SEO & Google Indexing',
      'SSL Ready & Fast Cloud Deployment',
      '1 Month Free Technical Support',
    ],
    deliverables: [
      'Custom UI matching your brand colors & typography',
      'Responsive QA across mobile, tablet & desktop',
      'Click-to-call & WhatsApp floating integration',
      '1 month complimentary post-launch maintenance & bug fixes',
      'Complete domain & hosting deployment guidance',
    ],
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce Website',
    tagline: 'Sell Online 24/7',
    description:
      'Sub-second online storefront with product catalog, secure payment gateway, and order management.',
    baseInr: 9999,
    originalBaseInr: 14999,
    priceSuffix: '+ GST',
    supportBadge: '2 Months Support',
    popular: true,
    timeline: '5–10 Days',
    ctaLabel: 'Select E-Commerce Plan',
    bestFor: 'D2C brands, retail stores, pharmacies, jewellery & fashion sellers',
    features: [
      'Complete Online Store & Category Pages',
      'Product Variants, Search & Filters',
      'Razorpay / Payment Gateway Integration',
      'Cart, Checkout & Order Management Panel',
      'WhatsApp Order Alerts & Basic Chatbot',
      '2 Months Free Technical Support',
    ],
    deliverables: [
      'Full storefront with unlimited categories & variant pricing',
      'Secure UPI, Card & NetBanking checkout integration',
      'Admin panel to add products, track stock & manage orders',
      'Automated customer order confirmations, WhatsApp alerts & basic chatbot',
      '2 months complimentary post-launch support & training',
    ],
  },
  {
    id: 'web-application',
    name: 'SAAS',
    tagline: 'Power Operations',
    description:
      'Full-stack custom web software engineered for dashboards, bookings, CRMs, and team workflows.',
    baseInr: 30000,
    priceSuffix: '+ GST',
    supportBadge: 'Full-Stack Portal',
    timeline: '2–4 Weeks',
    ctaLabel: 'Select SAAS Plan',
    bestFor: 'Growing companies, SaaS MVPs, agencies & internal operations teams',
    features: [
      'Custom React / TypeScript Architecture',
      'User Authentication & Role Permissions',
      'Database Design & Admin Dashboard',
      'Custom REST API & Webhook Integrations',
      'Automated Email & WhatsApp Workflows',
      '100% Source Code Handover & QA',
    ],
    deliverables: [
      'Role-based access control for admins, staff & customers',
      'Structured relational database with secure API endpoints',
      'Live analytics, search, filtering & CSV/PDF exports',
      'End-to-end testing & cloud deployment pipeline',
      'Full Git repository handover & team walkthrough',
    ],
  },
  {
    id: 'website-plus-app',
    name: 'SAAS + App',
    tagline: 'Web & Mobile Unified',
    description:
      'Complete brand ecosystem pairing a high-converting SAAS platform with dedicated Android & iOS mobile apps.',
    baseInr: 49999,
    priceSuffix: '+ GST',
    supportBadge: 'SAAS + Mobile Bundle',
    timeline: '4–6 Weeks',
    ctaLabel: 'Select SAAS + App',
    bestFor: 'E-commerce brands, delivery platforms, academies & booking networks',
    features: [
      'Custom SAAS + Android & iOS App',
      'Single Unified Backend & Admin Console',
      'Payment Gateway & Wallet Integration',
      'Push Notifications & Real-Time Sync',
      'Play Store / App Store Launch Support',
      'Priority QA Testing & Code Handover',
    ],
    deliverables: [
      'Synced web storefront/portal and mobile app experience',
      'Central admin dashboard managing web & mobile orders/users',
      'Push notification triggers for offers, updates & alerts',
      'Store listing preparation & submission assistance',
      'Full source code ownership & onboarding session',
    ],
  },
  {
    id: 'enterprise-custom',
    name: 'Enterprise Custom Solutions',
    tagline: 'Scale Without Limits',
    description:
      'Bespoke multi-tenant enterprise software, AI automation suites, Voice AI, and custom ERP platforms.',
    baseInr: 0,
    isCustomQuote: true,
    priceSuffix: '',
    supportBadge: 'Dedicated Team',
    timeline: '6–12 Weeks',
    ctaLabel: 'Get a Quote',
    bestFor: 'Enterprises, hospitals, large multi-branch businesses & funded startups',
    features: [
      'Scalable Multi-Tenant Cloud Architecture',
      'AI Automation, Voice AI & CRM Bridges',
      'Custom ERP, Billing & API Ecosystems',
      'Advanced Security & Audit Controls',
      'Dedicated Project Manager & Sprint Team',
      'Post-Launch SLA & Priority Support',
    ],
    deliverables: [
      'Architecture blueprint & sprint-by-sprint milestone delivery',
      'Custom integrations (Zoho, HubSpot, ERP, WhatsApp, Voice AI)',
      'Enterprise security hardening, backups & monitoring setup',
      'Staff training workshops & executive documentation',
      'Dedicated post-launch SLA & roadmap retainer options',
    ],
  },
];

const formatInr = (amount: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(amount));

const formatCurrencyPrice = (baseInr: number, currency: CurrencyConfig) => {
  const adjustedInr = Math.round(baseInr * currency.markup);
  if (currency.code === 'INR') {
    return {
      main: `${currency.symbol}${formatInr(adjustedInr)}`,
      adjustedInr,
      note: '+ GST',
    };
  }
  const converted = Math.round(adjustedInr / currency.inrPerUnit);
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(converted);
  return {
    main: `${currency.symbol}${formatted}`,
    adjustedInr,
    note: currency.taxNote,
  };
};

const MILESTONE_STEPS = [
  { step: '01', title: '40% Kickoff', detail: 'Scope lock, UI design & project sprint start.' },
  { step: '02', title: '30% Staging Demo', detail: 'Working preview link for review & feedback.' },
  { step: '03', title: '30% Go-Live', detail: 'Final QA, domain launch & full handover.' },
];

const FAQS = [
  {
    q: 'Is GST included in the listed prices?',
    a: 'All Indian prices are displayed as Base Price + GST (18% GST invoice provided with our registered GSTIN). International prices are displayed exclusive of any applicable local taxes.',
  },
  {
    q: 'Do you accept international payments for USA, Dubai & Australia clients?',
    a: 'Yes. We support multi-currency invoicing and secure international payments in USD, AED, and AUD for global clients across the US, UAE, Australia, and beyond.',
  },
  {
    q: 'What does Free Support cover on Website & E-Commerce plans?',
    a: 'We cover bug fixes, minor text/image updates, SSL/deployment assistance, and technical troubleshooting free for 1 month on Website plans and 2 months on E-Commerce Website plans after launch.',
  },
  {
    q: 'Do I own 100% of the source code and domain?',
    a: 'Yes. Upon final milestone completion, your domain, website/app codebase, and admin accounts are completely owned by you.',
  },
];

interface CurrencyGlobeMenuProps {
  selectedCurrency: CurrencyCode;
  onChange: (code: CurrencyCode) => void;
  placement?: 'up' | 'down';
}

const CurrencyGlobeMenu: React.FC<CurrencyGlobeMenuProps> = ({
  selectedCurrency,
  onChange,
  placement = 'down',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const current = CURRENCIES[selectedCurrency];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredCodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = Object.keys(CURRENCIES) as CurrencyCode[];
    if (!q) return all;
    return all.filter((code) => {
      const cfg = CURRENCIES[code];
      return (
        cfg.label.toLowerCase().includes(q) ||
        cfg.region.toLowerCase().includes(q) ||
        cfg.code.toLowerCase().includes(q)
      );
    });
  }, [query]);

  return (
    <div ref={menuRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change currency"
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F8F7F4] dark:bg-[#111827] border border-slate-200 dark:border-slate-700 hover:border-[#1D4ED8] dark:hover:border-blue-500 text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-sm transition-all"
      >
        <Globe size={16} className="text-[#1D4ED8] dark:text-blue-400" />
        <span>{current.code}</span>
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: placement === 'up' ? 8 : -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placement === 'up' ? 6 : -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            role="listbox"
            className={`absolute right-0 w-64 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden z-50 ${
              placement === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            {/* Search Input */}
            <div className="p-2 border-b border-slate-200 dark:border-slate-800">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search country or currency..."
                  autoFocus
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-xl text-xs bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/50"
                />
              </div>
            </div>

            {/* Scrollable Country List */}
            <div className="max-h-64 overflow-y-auto py-1">
              {filteredCodes.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange('USD');
                    setOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Other country? Switch to <strong className="text-[#1D4ED8] dark:text-blue-400">USD ($) Global</strong>
                </button>
              ) : (
                filteredCodes.map((code) => {
                  const cfg = CURRENCIES[code];
                  const isActive = code === selectedCurrency;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        onChange(code);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-400 font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex items-center justify-center w-7 h-5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          {cfg.flag}
                        </span>
                        <span className="truncate">{cfg.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 ml-2">
                        <span className="text-[11px] font-mono text-slate-400">{cfg.code}</span>
                        {isActive && <Check size={14} className="shrink-0" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const COUNTRY_TO_CURRENCY: Record<string, CurrencyCode> = {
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

const EU_COUNTRY_CODES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
]);

const resolveCurrencyFromCountry = (rawCountry: string): CurrencyCode => {
  const country = rawCountry.trim().toUpperCase();
  if (COUNTRY_TO_CURRENCY[country]) return COUNTRY_TO_CURRENCY[country];
  if (EU_COUNTRY_CODES.has(country)) return 'EUR';
  return country === 'IN' ? 'INR' : 'USD';
};

const detectCurrencyFromTimezone = (): CurrencyCode => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR';
    if (tz === 'Asia/Dubai' || tz === 'Asia/Muscat') return tz === 'Asia/Dubai' ? 'AED' : 'OMR';
    if (tz.startsWith('Australia/')) return 'AUD';
    if (tz === 'Europe/London') return 'GBP';
    if (tz === 'Asia/Singapore') return 'SGD';
    if (tz === 'Asia/Riyadh') return 'SAR';
    if (tz === 'Asia/Qatar') return 'QAR';
    if (tz === 'Asia/Kuwait') return 'KWD';
    if (tz === 'Asia/Bahrain') return 'BHD';
    if (tz === 'Asia/Kuala_Lumpur') return 'MYR';
    if (tz.startsWith('Pacific/Auckland')) return 'NZD';
    if (tz === 'Europe/Zurich') return 'CHF';
    if (tz === 'Asia/Tokyo') return 'JPY';
    if (tz === 'Asia/Hong_Kong') return 'HKD';
    if (tz === 'Africa/Johannesburg') return 'ZAR';
    if (tz === 'Asia/Colombo') return 'LKR';
    if (tz.startsWith('Europe/')) return 'EUR';
    if (tz.startsWith('America/Toronto') || tz.startsWith('America/Vancouver')) return 'CAD';
    if (tz.startsWith('America/')) return 'USD';
  } catch {
    // Fallback cleanly to INR
  }
  return 'INR';
};

const PricingPage: React.FC<PricingPageProps> = ({ onOpenBooking }) => {
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(() => {
    if (typeof window === 'undefined') return 'INR';
    const params = new URLSearchParams(window.location.search);
    const qCurrency = (params.get('currency') || '').trim().toUpperCase() as CurrencyCode;
    if (qCurrency && CURRENCIES[qCurrency]) return qCurrency;
    const qCountry = params.get('country');
    if (qCountry) return resolveCurrencyFromCountry(qCountry);
    return detectCurrencyFromTimezone();
  });
  const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    // Allow explicit URL preview override (?country=AE / ?country=AU / ?country=IN / ?currency=AED)
    if (params.get('country') || params.get('currency')) return;

    let cancelled = false;
    fetch('/api/geo-currency', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.currency) return;
        const code = String(data.currency).toUpperCase() as CurrencyCode;
        if (CURRENCIES[code]) {
          // On Vercel, trust real IP header when present
          if (data.source === 'vercel-ip' || data.source === 'query') {
            setSelectedCurrency(code);
          }
        }
      })
      .catch(() => {
        // Keep timezone-detected fallback silently
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '' });
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState<{
    paymentId: string;
    orderId: string;
    planName: string;
    amountDisplay: string;
  } | null>(null);

  const currency = CURRENCIES[selectedCurrency];

  const handleSelectPlan = (plan: PricingPlan) => {
    setSelectedPlan(plan);
    setPaymentError('');
    setPaymentSuccess(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToPlans = () => {
    setSelectedPlan(null);
    setPaymentError('');
    setPaymentSuccess(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const selectedPlanPricing = useMemo(() => {
    if (!selectedPlan) return null;
    if (selectedPlan.isCustomQuote) {
      return { main: 'Get a Quote', adjustedInr: 0, note: '' };
    }
    return formatCurrencyPrice(selectedPlan.baseInr, currency);
  }, [selectedPlan, currency]);

  const selectedAdvancePricing = useMemo(() => {
    if (!selectedPlan || selectedPlan.isCustomQuote) return null;
    return formatCurrencyPrice(Math.round(selectedPlan.baseInr * 0.4), currency);
  }, [selectedPlan, currency]);

  const handlePayInitialAdvance = async (plan: PricingPlan) => {
    setPaymentError('');
    const name = customer.name.trim();
    const phone = customer.phone.trim();
    const email = customer.email.trim();

    if (!name || !phone || !email) {
      setPaymentError('Please enter your name, WhatsApp/phone number, and email to continue.');
      return;
    }

    if (typeof window === 'undefined' || !window.Razorpay) {
      setPaymentError('Razorpay checkout is still loading. Please wait a second and try again.');
      return;
    }

    const advanceDisplay = formatCurrencyPrice(Math.round(plan.baseInr * 0.4), currency).main;
    setPaying(true);

    try {
      const orderRes = await fetch('/api/razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          currency: currency.code,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
        }),
      });
      const orderData = await orderRes.json().catch(() => ({}));

      if (!orderRes.ok || !orderData?.ok || !orderData?.orderId) {
        setPaymentError(orderData?.error || 'Could not initiate payment. Please try again.');
        setPaying(false);
        return;
      }

      const options: Record<string, unknown> = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'VIMS Enterprise',
        description: `${plan.name} — 40% Initial Kickoff Payment`,
        order_id: orderData.orderId,
        image: '/images/brand/vims-logo.webp',
        prefill: {
          name,
          email,
          contact: phone,
        },
        theme: {
          color: '#1D4ED8',
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/razorpay-verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                planId: plan.id,
                planName: plan.name,
                amountPaidDisplay: advanceDisplay,
                customerName: name,
                customerEmail: email,
                customerPhone: phone,
              }),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));

            if (!verifyRes.ok || !verifyData?.verified) {
              setPaymentError(
                'Payment received, but verification failed. Please message us on WhatsApp with ID: ' +
                  response.razorpay_payment_id
              );
              setPaying(false);
              return;
            }

            setPaymentSuccess({
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id,
              planName: plan.name,
              amountDisplay: advanceDisplay,
            });
            setPaying(false);
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          } catch {
            setPaymentError(
              'Network error while verifying payment. Please share Payment ID on WhatsApp: ' +
                response.razorpay_payment_id
            );
            setPaying(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => {
        setPaymentError('Payment was declined or cancelled. You can retry anytime.');
        setPaying(false);
      });
      rzp.open();
    } catch {
      setPaymentError('Unable to reach payment server. Please try again.');
      setPaying(false);
    }
  };

  const buildWhatsAppHref = (plan: PricingPlan) => {
    const regionLabel = currency.isInternational
      ? `${currency.region} (${currency.code})`
      : 'India (INR)';
    if (plan.isCustomQuote) {
      const message = `Hi VIMS Enterprise, I'd like to request a custom quote for *${plan.name}* (${regionLabel}). Please share the next steps and timeline.`;
      return `https://wa.me/91${COMPANY_CONTACT.phone}?text=${encodeURIComponent(message)}`;
    }
    const price = formatCurrencyPrice(plan.baseInr, currency);
    const message = `Hi VIMS Enterprise, I'm interested in the *${plan.name}* plan (${price.main} ${price.note}) for ${regionLabel}. Please share the next steps and timeline.`;
    return `https://wa.me/91${COMPANY_CONTACT.phone}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="bg-white dark:bg-[#0B0F19] min-h-screen">
      <AnimatePresence mode="wait">
        {selectedPlan && selectedPlanPricing ? (
          /* ------------------------------------------------------------- */
          /* Dedicated Next-Page View when user clicks any Plan Card CTA   */
          /* ------------------------------------------------------------- */
          <motion.section
            key={`plan-detail-${selectedPlan.id}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24 }}
            className="w-full pt-4 pb-20"
          >
            {/* Full-Width Top Bar: Back Arrow far top-left */}
            <div className="w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 mb-6">
              <button
                type="button"
                onClick={handleBackToPlans}
                aria-label="Back to all plans"
                title="Back"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <ArrowLeft size={18} />
              </button>
            </div>

            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Selected Plan Details */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-blue-50 dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-400">
                      <Layers size={13} />
                      <span>{selectedPlan.tagline}</span>
                    </span>
                    {selectedPlan.popular && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#1D4ED8] text-white">
                        <Sparkles size={12} /> Most Popular
                      </span>
                    )}
                    {selectedPlan.supportBadge && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-500/15 text-[#0F766E] dark:text-teal-400">
                        <ShieldCheck size={13} /> {selectedPlan.supportBadge}
                      </span>
                    )}
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                    {selectedPlan.name}
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                    {selectedPlan.description}
                  </p>
                </div>

                {/* Included Features Card */}
                <div className="rounded-3xl bg-[#F8F7F4] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
                  <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white mb-5">
                    What&apos;s Included in This Package
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {selectedPlan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                        <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-teal-100 dark:bg-teal-500/20 flex items-center justify-center">
                          <Check size={12} className="text-[#0F766E] dark:text-teal-400 stroke-[3]" />
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Key Deliverables */}
                <div className="rounded-3xl bg-white dark:bg-[#111827]/70 border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
                  <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white mb-4">
                    Delivery &amp; Engineering Scope
                  </h2>
                  <ul className="space-y-3">
                    {selectedPlan.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                        <CheckCircle2 size={17} className="text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-6 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock size={14} className="text-[#1D4ED8] dark:text-blue-400" />
                      Est. Delivery: <strong className="text-slate-900 dark:text-white">{selectedPlan.timeline}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-[#0F766E] dark:text-teal-400" />
                      Best for: <strong className="text-slate-800 dark:text-slate-200">{selectedPlan.bestFor}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Sticky Razorpay Initial Payment → Auto Meeting Scheduler */}
              <div className="lg:col-span-5 lg:sticky lg:top-28">
                {paymentSuccess ? (
                  <div className="rounded-3xl bg-white dark:bg-[#111827] border-2 border-[#0F766E] shadow-xl shadow-teal-900/10 p-6 sm:p-8 space-y-5">
                    <div className="flex items-start gap-3">
                      <span className="w-10 h-10 rounded-full bg-teal-100 dark:bg-teal-500/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={22} className="text-[#0F766E] dark:text-teal-400" />
                      </span>
                      <div>
                        <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                          Payment Confirmed!
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {paymentSuccess.planName} &middot; Paid{' '}
                          <strong className="text-slate-900 dark:text-white">
                            {paymentSuccess.amountDisplay}
                          </strong>
                        </p>
                        <p className="text-[11px] font-mono text-slate-400 mt-1">
                          ID: {paymentSuccess.paymentId}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400 font-semibold">
                        <Calendar size={13} />
                        <span>Step 2: Schedule Your Kickoff Meeting</span>
                      </div>

                      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white h-[430px]">
                        <iframe
                          src={`${COMPANY_CONTACT.bookingUrl}?name=${encodeURIComponent(customer.name)}&email=${encodeURIComponent(customer.email)}`}
                          title="Schedule VIMS Enterprise Kickoff Meeting"
                          className="w-full h-full border-0"
                        />
                      </div>

                      <a
                        href={`${COMPANY_CONTACT.bookingUrl}?name=${encodeURIComponent(customer.name)}&email=${encodeURIComponent(customer.email)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <Calendar size={15} />
                        <span>Open Scheduler in Full Screen</span>
                        <ExternalLink size={14} />
                      </a>

                      <a
                        href={`https://wa.me/91${COMPANY_CONTACT.phone}?text=${encodeURIComponent(
                          `Hi VIMS Enterprise! I just paid the initial kickoff payment (${paymentSuccess.amountDisplay}) for *${paymentSuccess.planName}*. Payment ID: ${paymentSuccess.paymentId}. Name: ${customer.name}. Please confirm our kickoff meeting!`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <MessageSquare size={15} />
                        <span>Send Confirmation on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ) : selectedPlan.isCustomQuote ? (
                  <div className="rounded-3xl bg-white dark:bg-[#111827] border-2 border-[#1D4ED8]/80 shadow-xl shadow-blue-900/5 dark:shadow-blue-900/20 p-6 sm:p-8 space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          Custom Enterprise Scope
                        </span>
                        <span className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                          {currency.flag} {currency.region}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <span className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                          Get a Quote
                        </span>
                      </div>

                      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        Tailored architecture, timeline, and milestone pricing based on your integrations, users, and SLA requirements.
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenBooking(`${selectedPlan.name} — Custom Quote (${currency.code})`)
                        }
                        className="w-full py-3.5 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all"
                      >
                        <Calendar size={15} />
                        <span>Schedule Strategy Call</span>
                        <ArrowRight size={15} />
                      </button>

                      <a
                        href={buildWhatsAppHref(selectedPlan)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <MessageSquare size={15} />
                        <span>Request Quote on WhatsApp</span>
                      </a>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <CreditCard size={12} /> Payment Milestones
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {MILESTONE_STEPS.map((m) => (
                          <div
                            key={m.step}
                            className="rounded-xl bg-[#F8F7F4] dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 p-2 text-center"
                          >
                            <div className="text-[11px] font-display font-bold text-slate-900 dark:text-white">
                              {m.title}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-[11px] text-center text-slate-400">
                      Custom SOW &amp; NDA available &middot; 100% source code ownership
                    </p>
                  </div>
                ) : (
                  <div className="rounded-3xl bg-white dark:bg-[#111827] border-2 border-[#1D4ED8]/80 shadow-xl shadow-blue-900/5 dark:shadow-blue-900/20 p-6 sm:p-8 space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          Full Package Price
                        </span>
                        <span className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                          {currency.flag} {currency.region}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        {selectedPlan.originalBaseInr && (
                          <span className="text-xl sm:text-2xl font-display font-semibold text-slate-400 dark:text-slate-500 line-through">
                            {formatCurrencyPrice(selectedPlan.originalBaseInr, currency).main}
                          </span>
                        )}
                        <span className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                          {selectedPlanPricing.main}
                        </span>
                        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                          {selectedPlanPricing.note}
                        </span>
                      </div>

                      {/* Initial Kickoff Advance Callout */}
                      {selectedAdvancePricing && (
                        <div className="mt-4 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/25 p-3.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400 font-semibold">
                              Initial Kickoff Advance (40%)
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Pay now &amp; schedule your meeting instantly
                            </div>
                          </div>
                          <div className="text-2xl font-display font-bold text-[#1D4ED8] dark:text-blue-300 shrink-0">
                            {selectedAdvancePricing.main}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Customer Details for Razorpay Checkout */}
                    <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <input
                        type="text"
                        placeholder="Your Full Name *"
                        value={customer.name}
                        onChange={(e) => setCustomer((p) => ({ ...p, name: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/50"
                      />
                      <input
                        type="tel"
                        placeholder="WhatsApp / Phone Number *"
                        value={customer.phone}
                        onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/50"
                      />
                      <input
                        type="email"
                        placeholder="Email Address *"
                        value={customer.email}
                        onChange={(e) => setCustomer((p) => ({ ...p, email: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/50"
                      />
                    </div>

                    {paymentError && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-xl px-3 py-2">
                        {paymentError}
                      </p>
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        disabled={paying}
                        onClick={() => handlePayInitialAdvance(selectedPlan)}
                        className="w-full py-3.5 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all"
                      >
                        {paying ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Opening Razorpay...</span>
                          </>
                        ) : (
                          <>
                            <Lock size={15} />
                            <span>
                              Pay {selectedAdvancePricing?.main || selectedPlanPricing.main} &amp; Schedule Call
                            </span>
                            <ArrowRight size={15} />
                          </>
                        )}
                      </button>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenBooking(
                              `${selectedPlan.name} — ${selectedPlanPricing.main} ${selectedPlanPricing.note} (${currency.code})`
                            )
                          }
                          className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
                        >
                          <Calendar size={14} />
                          <span>Book Call First</span>
                        </button>

                        <a
                          href={buildWhatsAppHref(selectedPlan)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-3 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
                        >
                          <MessageSquare size={14} />
                          <span>WhatsApp Quote</span>
                        </a>
                      </div>
                    </div>

                    {/* Milestone Summary */}
                    <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <CreditCard size={12} /> Payment Milestones
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {MILESTONE_STEPS.map((m) => (
                          <div
                            key={m.step}
                            className="rounded-xl bg-[#F8F7F4] dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 p-2 text-center"
                          >
                            <div className="text-[11px] font-display font-bold text-slate-900 dark:text-white">
                              {m.title}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-[11px] text-center text-slate-400">
                      Secured by Razorpay &middot; 100% source code ownership
                    </p>
                  </div>
                )}
              </div>
            </div>
            </div>
          </motion.section>
        ) : (
          /* ------------------------------------------------------------- */
          /* Main Pricing Grid View (styled like PrakharTech + VIMS theme) */
          /* ------------------------------------------------------------- */
          <motion.div
            key="pricing-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Hero Header */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-8 text-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-semibold uppercase tracking-wider bg-blue-50 dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-400 border border-blue-200/70 dark:border-blue-500/25 mb-3">
                <Sparkles size={12} />
                Pricing
              </span>

              <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-slate-900 dark:text-white max-w-3xl mx-auto leading-tight">
                Simple, Clear <span className="text-[#1D4ED8] dark:text-blue-400">Pricing.</span>
              </h1>

              <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
                Websites, E-Commerce, SAAS, Apps &amp; Custom Solutions.
              </p>
            </section>

            {/* Primary Row: First 3 Plans (Static / E-Commerce / Web Application) */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {PRICING_PLANS.slice(0, 3).map((plan) => {
                  const price = formatCurrencyPrice(plan.baseInr, currency);
                  const originalPrice = plan.originalBaseInr
                    ? formatCurrencyPrice(plan.originalBaseInr, currency).main
                    : undefined;
                  return (
                    <PricingCard
                      key={plan.id}
                      plan={plan}
                      priceMain={price.main}
                      priceNote={price.note}
                      originalPriceMain={originalPrice}
                      onSelect={() => handleSelectPlan(plan)}
                    />
                  );
                })}
              </div>
            </section>

            {/* Secondary Row: SAAS + App & Enterprise Custom (Centered 2-column grid) */}
            <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {PRICING_PLANS.slice(3).map((plan) => {
                  const price = plan.isCustomQuote
                    ? { main: '', note: '' }
                    : formatCurrencyPrice(plan.baseInr, currency);
                  return (
                    <PricingCard
                      key={plan.id}
                      plan={plan}
                      priceMain={price.main}
                      priceNote={price.note}
                      onSelect={() => handleSelectPlan(plan)}
                    />
                  );
                })}
              </div>
            </section>

            {/* Transparent Milestone Strip */}
            <section className="editorial-section-alt py-16">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto mb-10">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400 font-semibold">
                    How Engagement Works
                  </span>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
                    Simple Milestone Payment Structure
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {MILESTONE_STEPS.map((m) => (
                    <div
                      key={m.step}
                      className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6"
                    >
                      <span className="text-xs font-mono font-bold text-[#1D4ED8] dark:text-blue-400">
                        STEP {m.step}
                      </span>
                      <h3 className="mt-2 text-lg font-display font-bold text-slate-900 dark:text-white">
                        {m.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{m.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* FAQs */}
            <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
              <div className="text-center mb-10">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#0F766E] dark:text-teal-400 font-semibold">
                  <HelpCircle size={13} /> Pricing FAQs
                </span>
                <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
                  Common Questions
                </h2>
              </div>

              <div className="space-y-4">
                {FAQS.map((faq) => (
                  <div
                    key={faq.q}
                    className="rounded-2xl bg-[#F8F7F4] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6"
                  >
                    <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                      {faq.q}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {faq.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface PricingCardProps {
  plan: PricingPlan;
  priceMain: string;
  priceNote: string;
  originalPriceMain?: string;
  onSelect: () => void;
}

const PricingCard: React.FC<PricingCardProps> = ({
  plan,
  priceMain,
  priceNote,
  originalPriceMain,
  onSelect,
}) => {
  const isPopular = Boolean(plan.popular);

  return (
    <div
      className={`relative flex flex-col rounded-3xl p-7 sm:p-8 transition-all duration-300 ${
        isPopular
          ? 'bg-gradient-to-b from-blue-50/90 via-white to-white dark:from-[#172554]/50 dark:via-[#111827] dark:to-[#0F1420] border-2 border-[#1D4ED8] shadow-xl shadow-blue-600/10 dark:shadow-blue-900/30'
          : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8]/50 dark:hover:border-blue-500/50 hover:shadow-lg'
      }`}
    >
      {/* Top Badge */}
      {isPopular && (
        <div className="absolute -top-3.5 right-6 px-3.5 py-1 rounded-full bg-[#1D4ED8] text-white text-[11px] font-bold uppercase tracking-wider shadow-md">
          Most Popular
        </div>
      )}

      {/* Header */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white">
            {plan.name}
          </h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed min-h-[44px]">
          {plan.description}
        </p>
      </div>

      {/* Price Block */}
      <div className="mt-6 pb-6 border-b border-slate-200/80 dark:border-slate-800">
        {priceMain && (
          <div className="flex items-baseline gap-2.5 flex-wrap mb-2">
            {originalPriceMain && (
              <span className="text-xl sm:text-2xl font-display font-semibold text-slate-400 dark:text-slate-500 line-through">
                {originalPriceMain}
              </span>
            )}
            <span className="text-4xl sm:text-[42px] font-display font-bold tracking-tight text-slate-900 dark:text-white">
              {priceMain}
            </span>
            {priceNote && (
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {priceNote}
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {plan.supportBadge && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-[#0F766E] dark:text-teal-400">
              <ShieldCheck size={11} />
              {plan.supportBadge}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
            <Clock size={11} /> {plan.timeline}
          </span>
        </div>
      </div>

      {/* Checkmark Feature List */}
      <ul className="mt-6 space-y-3.5 flex-1">
        {plan.features.map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"
          >
            <Check
              size={16}
              className="text-[#0F766E] dark:text-teal-400 shrink-0 mt-0.5 stroke-[2.5]"
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {/* Action Button */}
      <button
        type="button"
        onClick={onSelect}
        className={`mt-8 w-full py-3.5 px-5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
          isPopular
            ? 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-md shadow-blue-600/20'
            : 'bg-slate-900 hover:bg-[#1D4ED8] dark:bg-white/10 dark:hover:bg-[#1D4ED8] text-white border border-transparent dark:border-slate-700/80 dark:hover:border-[#1D4ED8]'
        }`}
      >
        <span>{plan.ctaLabel}</span>
        <ArrowRight size={15} />
      </button>
    </div>
  );
};

export default PricingPage;
