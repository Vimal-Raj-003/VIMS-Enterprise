/* The page for US dental clinics and med spas */
import type { SceneState, StageName } from '../components/home/formations';
import { draw } from './draw';

// The one line to change for another calendar. A calendly.com address works too.
const BOOKING = 'https://cal.com/vims-003/vims-enterprise';

// Google Analytics, Cal.com and Calendly bring their own globals
const W = window as any;
const $ = <T extends Element = HTMLElement>(q: string, el: ParentNode = document) => el.querySelector<T & HTMLElement>(q)!;
const $$ = <T extends Element = HTMLElement>(q: string, el: ParentNode = document) => [...el.querySelectorAll<T & HTMLElement>(q)];

/* Counts clicks only: no names, no cookies */
const track = (event: string, place = '') => {
  (W.dataLayer = W.dataLayer || []).push({ event, place });
  if (W.gtag) W.gtag('event', event, { place });
  try { navigator.sendBeacon('/api/clinics-event', JSON.stringify({ event, place })); } catch { /* counting must never break the page */ }
};
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-track]');
  if (a) track(a.dataset.track!, a.dataset.place);
});

/* ---- the scenes: first the problem, then the answer ---- */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SOLVE: StageName[] = ['speed', 'night', 'desk'];
const SECONDS = 4;
const state: SceneState = {
  dark: false, turn: 0, voiceSeed: 0, layout: 0, clinic: 0,
  solved: { speed: calm, night: calm, desk: calm, days: calm },
  onSolved: (name) => set(name, true),
};
const waits: Partial<Record<StageName, () => void>> = {};
const set = (name: StageName, on: boolean) => {
  state.solved[name] = on;
  document.getElementById(`switch-${name}`)?.setAttribute('aria-checked', String(on));
  waits[name]?.();
};
for (const name of SOLVE) {
  const button = $(`#switch-${name}`);
  const digit = $('b > span', button);
  let seen = false;
  let timer = 0;
  // Whoever stops at the problem sees the seconds run down, then the answer comes by itself
  waits[name] = () => {
    clearInterval(timer);
    const counting = seen && !state.solved[name] && !calm;
    button.classList.toggle('is-counting', counting);
    let n = SECONDS;
    digit.textContent = String(n);
    if (counting) timer = window.setInterval(() => { if (--n > 0) digit.textContent = String(n); else set(name, true); }, 1000);
  };
  button.onclick = () => set(name, !state.solved[name]);
  new IntersectionObserver(([x]) => { if (seen !== x.isIntersecting) { seen = x.isIntersecting; waits[name]!(); } }, { threshold: 0.6 }).observe($(`#scene-${name}`));
  if (calm) set(name, true);
}
// The seconds somebody waits for the slow page
const count = $('#count');
let since = 0;
if (!calm) setInterval(() => {
  if (state.solved.speed || !$('#switch-speed').classList.contains('is-counting')) { since = 0; count.textContent = '3.0'; return; }
  since = Math.min(3, since + 0.1);
  count.textContent = since.toFixed(1);
}, 100);
// The tablet in the last scene is as wide as the drawing makes it
const days = $('.vm-stage-days');
new ResizeObserver(() => days.style.setProperty('--w', `${days.offsetWidth}px`)).observe(days);
draw($<HTMLCanvasElement>('.vm-canvas'), $('.vm'), state);

/* ---- the phone to try ---- */
type Talk = [string, string][];
interface Kind { name: string; big: string; small: string; list: string[]; ask: Talk }
const KINDS: Record<string, Kind> = {
  dental: {
    name: 'Your Dental Studio', big: 'A smile you want to show.', small: 'Invisalign, implants and whitening.', list: ['Invisalign', 'Dental implants', 'Whitening'],
    ask: [
      ['Do you do Invisalign?', 'We do. A consult shows whether it suits you. Shall I find a time?'],
      ['Are you open now?', 'The front desk is closed, but I can book you in right away.'],
    ],
  },
  spa: {
    name: 'Your Med Spa', big: 'Look rested. Feel like you.', small: 'Botox, laser and skin renewal.', list: ['Botox', 'Laser hair removal', 'Laser skin renewal'],
    ask: [
      ['Do you offer Botox?', 'We do. It starts with a consult with our provider. Shall I find a time?'],
      ['Are you open now?', 'The front desk is closed, but I can book you in right away.'],
    ],
  },
};
const phone = $('#phone');
const log = $('.log', phone);
const asks = $('.ask', phone);
let turn = 0;
const make = (text: string, go: () => void) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.onclick = go;
  return b;
};
const say = (text: string, who = '') => {
  const p = document.createElement('p');
  p.className = who;
  p.textContent = text;
  log.append(p);
  while (log.children.length > 6) log.firstChild!.remove();
};
const choices = (list: [string, () => void][]) => asks.replaceChildren(...list.map(([label, go]) => make(label, go)));
const answer = (question: string, text: string, next?: () => void) => {
  const mine = turn;
  say(question, 'me');
  choices([]);
  setTimeout(() => { if (mine === turn) { say(text, next ? '' : 'ok'); (next || home)(); } }, 550);
};
let kind = KINDS.dental;
const home = () => choices([
  ...kind.ask.map(([q, a]): [string, () => void] => [q, () => answer(q, a, home)]),
  ['Book Consultation', () => answer('Book Consultation', 'Which time suits you on Thursday?', times)],
]);
const times = () => choices(['10:30 AM', '1:00 PM', '4:30 PM'].map((t): [string, () => void] => [t, () => answer(t, `Thursday, ${t} is yours. See you then!`)]));

const view = (name: string) => {
  $$('.cl-view', phone).forEach((v) => { v.hidden = v.dataset.view !== name; });
  $$('[data-show]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === name)));
  $$('[data-of]').forEach((d) => d.classList.toggle('is-on', d.dataset.of === name));
};
$$('[data-show]').forEach((b) => { b.onclick = () => view(b.dataset.show!); });
$('[data-go]', phone).onclick = () => view('booking');

const slots = $('.cl-slots', phone);
const free = $('.cl-done', phone);
const show = (name: string) => {
  turn++;
  kind = KINDS[name];
  state.clinic = name === 'spa' ? 1 : 0;
  phone.classList.toggle('spa', name === 'spa');
  $$('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === name)));
  for (const k of ['name', 'big', 'small'] as const) $(`[data-t=${k}]`, phone).textContent = kind[k];
  $('[data-t=list]', phone).replaceChildren(...kind.list.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  log.replaceChildren();
  say('Hi! Ask me about a treatment, or book a visit.');
  say('It is 9 PM. Can I still book?', 'me');
  say('Yes. The calendar is open all night. Ask me anything, or pick a time.');
  home();
  free.textContent = 'Pick a time.';
  slots.replaceChildren(...['9:00', '9:30', '10:00', '10:30', '11:00', '1:00', '1:30', '2:00'].map((t) => {
    const b = make(t, () => {
      [...slots.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      free.textContent = `Thursday, ${t} is yours. An example, so nothing was booked.`;
    });
    b.disabled = ['9:00', '10:00', '1:00'].includes(t);
    return b;
  }));
};
$$('[data-kind]').forEach((b) => { b.onclick = () => show(b.dataset.kind!); });
show('dental');

/* ---- the teardown request ---- */
const box = $<HTMLDialogElement>('#loom');
const form = $<HTMLFormElement>('form', box);
const done = form.nextElementSibling as HTMLElement;
const bad = $('.bad', box);
$$('[data-loom]').forEach((b) => { b.onclick = () => { form.hidden = false; done.hidden = true; bad.hidden = true; box.showModal(); track('loom_open'); }; });
box.addEventListener('click', (e) => { if (e.target === box || (e.target as Element).closest('[data-shut]')) box.close(); });
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
  const send = $<HTMLButtonElement>('.vm-btn', form);
  send.disabled = true;
  bad.hidden = true;
  try {
    const r = await fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: f.name, email: f.email, company: f.site.trim(), topic: 'Loom teardown', notes: `Loom teardown of ${f.site.trim()}`, source: 'clinics-page' }),
    });
    if (!r.ok || !(await r.json()).ok) throw new Error('not saved');
    form.reset();
    form.hidden = true;
    done.hidden = false;
    track('loom_sent');
  } catch {
    bad.textContent = 'That did not go through. Please try again, or book a call below.';
    bad.hidden = false;
  } finally {
    send.disabled = false;
  }
});

/* ---- the calendar: only loaded when it is nearly in view ---- */
const cal = $('#calendar');
$<HTMLAnchorElement>('#calendar-link').href = BOOKING;
let booked = false;
const scheduled = () => { if (!booked) { booked = true; track('booking_scheduled'); } };
const script = (src: string, then?: () => void) => {
  const s = document.createElement('script');
  s.src = src;
  s.async = true;
  if (then) s.onload = then;
  document.head.append(s);
};
const load = () => {
  const url = new URL(BOOKING);
  const room = document.createElement('div');
  room.style.cssText = 'width:100%;min-height:640px;overflow:auto';
  // Lies over the plain button, which stays if the calendar cannot load
  const ready = () => cal.querySelector('.wait')?.remove();
  if (url.hostname.endsWith('calendly.com')) {
    addEventListener('message', (e) => { if (e.origin === 'https://calendly.com' && e.data?.event === 'calendly.event_scheduled') scheduled(); });
    script('https://assets.calendly.com/assets/external/widget.js', () => {
      room.style.height = '700px';
      cal.append(room);
      ready();
      W.Calendly.initInlineWidget({ url: BOOKING, parentElement: room });
    });
    return;
  }
  room.id = 'cal-room';
  cal.append(room);
  // Cal.com's own loader, shortened: calls are queued until its script arrives
  const Cal: any = (W.Cal = function (...args: unknown[]) {
    if (!Cal.loaded) { Cal.ns = {}; Cal.q = Cal.q || []; script('https://app.cal.com/embed/embed.js'); Cal.loaded = true; }
    Cal.q.push(args);
  });
  Cal('init', { origin: 'https://cal.com' });
  Cal('on', { action: 'linkReady', callback: ready });
  Cal('on', { action: 'bookingSuccessful', callback: scheduled });
  Cal('on', { action: 'bookingSuccessfulV2', callback: scheduled });
  Cal('inline', { elementOrSelector: '#cal-room', calLink: url.pathname.slice(1), config: { layout: 'month_view', theme: 'light' } });
  Cal('ui', { theme: 'light', cssVarsPerTheme: { light: { 'cal-brand': '#5b2f98' } }, hideEventTypeDetails: false, layout: 'month_view' });
};
new IntersectionObserver((seen, me) => { if (seen.some((x) => x.isIntersecting)) { me.disconnect(); load(); } }, { rootMargin: '500px' }).observe(cal);
