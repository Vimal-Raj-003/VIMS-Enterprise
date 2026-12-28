import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Page } from '../types';
import Portrait from '../components/Portrait';
import {
  CLIENT_FEEDBACK,
  CLINICS_URL,
  COMPANY_CONTACT,
  GROUP_PLATFORMS,
  SUMMIT_GALLERY,
  TEAM_MEMBERS,
  VERIFIED_CLIENTS,
} from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import CapsuleCanvas from '../components/home/CapsuleCanvas';
import Scene, { SITES } from '../components/home/Scene';
import SolveSwitch from '../components/home/SolveSwitch';
import type { SceneState, SiteLayout, StageName } from '../components/home/formations';
import './home.css';

interface HomePageProps {
  onNavigate: (page: Page) => void;
  onOpenBooking: (topic?: string) => void;
  onViewLeader?: (memberId: string) => void;
}

const CALLS = [
  {
    code: 'en',
    label: 'English',
    name: 'English',
    caller: 'Hello, can I see the heart doctor tomorrow at 10:30 in the morning?',
    agent: '10:30 tomorrow morning is free. Shall I book it for you?',
  },
  {
    code: 'ta',
    label: 'தமிழ்',
    name: 'Tamil',
    caller: 'வணக்கம், நாளை காலை 10:30 மணிக்கு இதய மருத்துவரைப் பார்க்க முடியுமா?',
    agent: 'நாளை காலை 10:30 மணி காலியாக உள்ளது. பதிவு செய்யட்டுமா?',
  },
  {
    code: 'hi',
    label: 'हिन्दी',
    name: 'Hindi',
    caller: 'नमस्ते, क्या कल सुबह 10:30 बजे हृदय रोग विशेषज्ञ से मिल सकते हैं?',
    agent: 'कल सुबह 10:30 बजे का समय खाली है। क्या मैं बुक कर दूँ?',
  },
] as const;


const WhatsAppIcon: React.FC<{ size?: number; className?: string }> = ({ size = 18, className = 'vm-wa-icon' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42ZM12.07 21.8h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.88 9.88 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.47-4.45 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
  </svg>
);

/** A card turns towards the pointer, and back when the pointer leaves */
const lean = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse') return;
  const r = e.currentTarget.getBoundingClientRect();
  const on = e.type === 'pointermove';
  e.currentTarget.style.setProperty('--ry', `${on ? ((e.clientX - r.left) / r.width - 0.5) * 9 : 0}deg`);
  e.currentTarget.style.setProperty('--rx', `${on ? (0.5 - (e.clientY - r.top) / r.height) * 7 : 0}deg`);
};

const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenBooking, onViewLeader }) => {
  const root = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const [lang, setLang] = useState(0);
  const [turn, setTurn] = useState(0);
  const [layout, setLayout] = useState<SiteLayout>(0);
  const [solved, setSolved] = useState<Partial<Record<StageName, boolean>>>({
    voice: false,
    web: false,
    flow: false,
    modules: false,
    can: false,
  });
  const call = CALLS[lang];

  // Caller and Jill-Jill take turns; the wave follows whoever is speaking
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setTurn((n) => 1 - n), 3800);
    return () => window.clearInterval(id);
  }, [lang]);

  const scene = useMemo<SceneState>(
    () => ({
      dark: theme === 'dark', turn, voiceSeed: lang, layout, solved,
      onSolved: (name) => setSolved((all) => ({ ...all, [name]: true })),
    }),
    [theme, turn, lang, layout, solved]
  );

  const solve = (name: StageName, problem: string, answer: string) => (
    <SolveSwitch
      name={name}
      on={!!solved[name]}
      onChange={(on) => setSolved((all) => ({ ...all, [name]: on }))}
      problem={problem}
      answer={answer}
    />
  );
  const points = (list: string[]) => (
    <ul className="vm-points">
      {list.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
  const pageLink = (page: Page, text: string) => (
    <button type="button" className="vm-link" onClick={() => onNavigate(page)}>
      {text}
      <ArrowRight size={18} aria-hidden="true" />
    </button>
  );
  const outLink = (href: string, text: string) => (
    <a className="vm-link vm-link-quiet" href={href} target="_blank" rel="noopener noreferrer">
      {text}
      <ArrowUpRight size={18} aria-hidden="true" />
    </a>
  );

  return (
    <div ref={root} className="vm">
      <CapsuleCanvas wrapper={root} scene={scene} />

      <section className="vm-sec vm-hero vm-on-plum">
        <div className="vm-in">
          <div className="vm-text">
            <h1>One team for voice&nbsp;AI, websites, automation and hospital software</h1>
            <p className="vm-lead">
              VIMS builds it, launches it and stays on to support it. Since March 2022 we have served 30+
              organizations in healthcare, manufacturing and commerce.
            </p>
            <div className="vm-actions">
              <button type="button" className="vm-btn vm-btn-main" onClick={() => onOpenBooking()}>
                Book a call
              </button>
              <a className="vm-btn vm-btn-line" href={COMPANY_CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Message VIMS on WhatsApp">
                <WhatsAppIcon />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
          <div className="vm-stage vm-stage-v" data-stage="v" role="img" aria-label="Three people beside a large V made of blue and silver capsules" />
        </div>
      </section>

      <section className="vm-sec vm-mist" id="services">
        <div className="vm-in vm-flip">
          <div className="vm-text">
            <h2>A receptionist that speaks your caller’s language</h2>
            {solve('voice', 'You are with a customer. The phone rings out.', 'Jill-Jill picks up and books the slot.')}
            {points([
              'English, Tamil, Hindi and regional languages, day and night',
              'Books in Google Calendar and Cal.com',
              'Hands over to a person, with the transcript in your CRM',
            ])}
            <div className="vm-links">
              {pageLink(Page.VoiceAgents, 'See voice AI')}
              {outLink(GROUP_PLATFORMS.jilljill.url, 'Visit Jill-Jill')}
            </div>
          </div>
          <div className="vm-show">
            <div className="vm-tabs" role="group" aria-label="Language of the example call">
              {CALLS.map((c, i) => (
                <button
                  key={c.code}
                  type="button"
                  lang={c.code}
                  aria-label={c.name}
                  aria-pressed={i === lang}
                  onClick={() => {
                    setLang(i);
                    setTurn(0);
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <Scene name="voice" solved={!!solved.voice} />
            <div className="vm-call">
              <p className={turn === 0 ? 'is-on' : ''}>
                <span>Caller</span>
                <q lang={call.code}>{call.caller}</q>
              </p>
              <p className={turn === 1 ? 'is-on vm-agent' : 'vm-agent'}>
                <span>Jill-Jill</span>
                <q lang={call.code}>{call.agent}</q>
              </p>
              <small>Example call</small>
            </div>
          </div>
        </div>
      </section>

      <section className="vm-sec vm-sky">
        <div className="vm-in">
          <div className="vm-text">
            <h2>Websites and stores designed around your brand</h2>
            {solve('web', 'Your site feels broken, so visitors leave.', 'Everything in place, built around your brand.')}
            {points([
              'Company sites and web apps in React',
              'Stores with full catalogs, carts and verified checkout',
              'Core Web Vitals speed and technical SEO',
            ])}
            <div className="vm-tabs" role="group" aria-label="Kind of website">
              {SITES.map((s, i) => (
                <button key={s} type="button" aria-pressed={i === layout} onClick={() => setLayout(i as SiteLayout)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="vm-links">
              {pageLink(Page.WebsiteCreation, 'See website work')}
              <button type="button" className="vm-link vm-link-quiet" onClick={() => onNavigate(Page.Pricing)}>
                See prices
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <Scene name="web" solved={!!solved.web} layout={layout} />
        </div>
      </section>

      <section className="vm-sec vm-mist" id="clinics">
        <div className="vm-in">
          <div className="vm-text">
            <h2>For US dental clinics and med spas</h2>
            <p className="vm-lead">
              Patients look for a clinic after hours, and a missed call goes to a competitor. We build fast clinic
              websites with 24/7 online booking and AI patient intake.
            </p>
            <div className="vm-actions">
              <a className="vm-btn vm-btn-main" href={CLINICS_URL}>
                See the clinics page
              </a>
            </div>
            <div className="vm-links">
              {([['dental', 'Dental demo'], ['med-spa', 'Med spa demo']] as const).map(([path, text]) => (
                <a key={path} className="vm-link" href={`${CLINICS_URL}/${path}`}>
                  {text}
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
          <Scene name="demos" />
        </div>
      </section>

      <section className="vm-sec vm-paper">
        <div className="vm-in vm-flip">
          <div className="vm-text">
            <h2>Every enquiry answered in under 60 seconds</h2>
            {solve('flow', 'Leads wait in four places. Nobody replies.', 'One CRM, a quick reply, and you stay in charge.')}
            {points([
              'Follow-up by WhatsApp and email',
              'Duplicates removed, in Zoho or HubSpot',
              'AI agents that wait for your approval',
            ])}
            <div className="vm-links">
              {pageLink(Page.AIAutomation, 'See AI automation')}
              <button type="button" className="vm-link vm-link-quiet" onClick={() => onOpenBooking('AI Automations')}>
                Talk through your workflow
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <Scene name="flow" solved={!!solved.flow} />
        </div>
      </section>

      <section className="vm-sec vm-night">
        <div className="vm-in">
          <div className="vm-text">
            <h2>MediCore connects a whole hospital</h2>
            {solve('modules', 'Every desk works on its own.', '40+ modules work as one hospital.')}
            {points([
              'Operation theatre, ICU and blood bank included',
              'AI writes notes from speech and checks drug safety',
              'Apps for doctors, nurses and patients',
              'Ready for ABDM and DPDPA',
            ])}
            <div className="vm-links">
              {pageLink(Page.HospitalManagement, 'See MediCore')}
              <button type="button" className="vm-link vm-link-quiet" onClick={() => onOpenBooking('VIMS MediCore HMS')}>
                Book a demo
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <Scene name="modules" solved={!!solved.modules} />
        </div>
      </section>

      <section className="vm-sec vm-mist">
        <div className="vm-in vm-flip">
          <div className="vm-text">
            <h2>Learn to read the signals inside a car</h2>
            {solve('can', 'On the screen it is only noise.', 'Now you can read every bit.')}
            {points([
              '24 ECU protocol labs on the Embedded Skills portal',
              'MATLAB, Simulink and Stateflow, from MIL and SIL to HIL',
              'Mentoring for Forward Deployed Engineers in AI',
            ])}
            <div className="vm-links">
              {pageLink(Page.MatlabAcademy, 'See the academy')}
              {outLink(GROUP_PLATFORMS.embskills.url, 'Open the labs')}
            </div>
          </div>
          <div className="vm-show">
            <Scene name="can" solved={!!solved.can} />
            <p className="vm-note">The start of a CAN message: CAN high in blue, CAN low in purple. At 500 kbit/s a bit lasts 2 microseconds.</p>
          </div>
        </div>
      </section>

      <section className="vm-sec vm-paper vm-clients">
        <div className="vm-wide">
          <h2>What our clients say</h2>
          <div className="vm-quotes">
            {CLIENT_FEEDBACK.map((item) => (
              <figure key={item.company}>
                <blockquote>{item.quote}</blockquote>
                <figcaption>
                  {item.company}
                  <span>{item.sector}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <ul className="vm-logos" aria-label="Clients">
            {VERIFIED_CLIENTS.map((c) => (
              <li key={c.name}>
                <img src={theme === 'dark' ? c.logoDark : c.logo} alt={c.name} loading="lazy" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="vm-sec vm-mist vm-people" id="awards">
        <div className="vm-wide">
          <h2>The people you will work with</h2>
          <div className="vm-team">
            {TEAM_MEMBERS.map((m) => (
              <button
                key={m.id}
                type="button"
                onPointerMove={lean}
                onPointerLeave={lean}
                onClick={() => (onViewLeader ? onViewLeader(m.id) : onNavigate(Page.About))}
              >
                <span className="vm-face">
                  <Portrait name={m.name} src={m.imageUrl} loading="lazy" />
                </span>
                <strong>{m.name}</strong>
                <em>{m.badge}</em>
                <small>{m.shortBio}</small>
                <span className="vm-more">
                  View profile
                  <ArrowRight size={18} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
          <div className="vm-photos">
            {SUMMIT_GALLERY.map((p) => (
              <figure key={p.id}>
                <img src={p.src} alt={p.title} loading="lazy" width={1280} height={960} />
                <figcaption>{p.title}</figcaption>
              </figure>
            ))}
          </div>
          <p className="vm-award">
            VIMS received digital presence recognition from Social Eagle at the TN Digital Summit.{' '}
            <button type="button" className="vm-inline" onClick={() => onNavigate(Page.About)}>
              More about us
            </button>
          </p>
        </div>
      </section>

      <section className="vm-sec vm-close vm-on-plum">
        <div className="vm-in">
          <div className="vm-text">
            <h2>Tell us what you want built</h2>
            <p className="vm-lead">
              Thirty minutes on Google Meet with {COMPANY_CONTACT.ceoName} and the team. You leave with a clear scope.
            </p>
            <div className="vm-actions">
              <button type="button" className="vm-btn vm-btn-main" onClick={() => onOpenBooking()}>
                Book a call
              </button>
              <a className="vm-btn vm-btn-line" href={COMPANY_CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
                <WhatsAppIcon />
                <span>WhatsApp</span>
              </a>
            </div>
            <a className="vm-mail" href={`mailto:${COMPANY_CONTACT.email}`}>
              {COMPANY_CONTACT.email}
            </a>
          </div>
          <div className="vm-stage vm-stage-v" data-stage="close" />
        </div>
      </section>
    </div>
  );
};

export default HomePage;
