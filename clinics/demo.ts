// @ts-nocheck plain page script, kept as it was written
/* Both concept demos. Nothing a visitor taps or types here is sent anywhere. */
import { draw } from './draw';
(() => {
  const $ = (q) => document.querySelector(q);
  const make = (tag, text, cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });

  /* The real load time of this page on this device */
  const speed = $('.speed');
  const tell = (ms) => { speed.textContent = `This page appeared in ${(ms / 1000).toFixed(1)} s on your device`; };
  try {
    new PerformanceObserver((l) => tell(l.getEntries().at(-1).startTime)).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    addEventListener('load', () => tell(performance.now()));
  }

  /* After hours: the visitor's own clock */
  const now = new Date();
  const open = now.getDay() % 6 !== 0 && now.getHours() >= 8 && now.getHours() < 17;
  const clock = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const hours = $('[data-hours]');
  if (hours) hours.textContent = `It is ${clock}. The front desk is ${open ? 'busy with patients' : 'closed'}. Booking is open.`;

  /* Booking: the next five working days */
  const days = $('.days');
  const times = $('.times');
  const done = $('.done');
  const about = $('[data-about]');
  let day;
  const press = (box, on) => [...box.children].forEach((b) => b.setAttribute('aria-pressed', b === on));
  for (const d = new Date(now); days.children.length < 5;) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() % 6 === 0) continue;
    const b = make('button', '');
    b.type = 'button';
    b.append(make('small', d.toLocaleDateString('en-US', { weekday: 'short' })), d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    const name = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    b.onclick = () => { day = name; press(days, b); press(times); done.hidden = true; };
    days.append(b);
  }
  days.firstChild.click();
  for (const t of ['9:30 AM', '10:30 AM', '1:00 PM', '2:30 PM', '4:00 PM', '4:30 PM']) {
    const b = make('button', t);
    b.type = 'button';
    b.setAttribute('aria-pressed', false);
    b.onclick = () => {
      press(times, b);
      done.replaceChildren(make('h3', `${day}, ${t}`), make('p', 'On your own site this is now in your scheduling software, and the patient has a confirmation. This is a demo, so nothing was booked.'));
      done.hidden = false;
    };
    times.append(b);
  }
  const start = (what) => {
    about.textContent = what ? `${what} consultation` : 'Consultation';
    $('#book').scrollIntoView();
    days.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  };
  document.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => start(b.dataset.pick); });

  const spa = document.body.classList.contains('spa');
  draw($('.hero canvas'), $('.hero'), { dark: false, turn: 0, voiceSeed: 0, layout: 0, clinic: spa ? 1 : 0, tone: spa ? 2 : 1, solved: {} });

  /* Chat with written answers */
  const CLINIC = spa
    ? [
        ['Botox', /botox|wrinkle|filler|inject/i, 'It starts with a consultation with a licensed provider, who tells you what suits you.'],
        ['Laser packages', /laser|hair|skin/i, 'Laser treatments are usually planned as a series of visits. Your provider sets the number at the consultation.'],
      ]
    : [
        ['Invisalign', /invisalign|align|straight|braces/i, 'It starts with a consultation and a scan. The dentist then tells you whether it suits you and how long it would take.'],
        ['Implants', /implant|missing|tooth|teeth/i, 'An implant is planned in steps, starting with a consultation and an image of the jaw.'],
      ];
  const TALK = [
    ...CLINIC,
    ['Are you open now?', /open|hour|clos|time/i, open ? 'We are open, and you can book online right away.' : 'The front desk is closed, but you can book online right away.'],
    ['Price', /price|cost|much|pay|insur/i, 'Your clinic decides what I say here: a price, a range, or an offer to call back.'],
  ];
  const panel = $('.panel');
  const toggle = $('.chat>.btn');
  const log = $('.log');
  const say = (text, who = '') => { log.append(make('p', text, who)); log.scrollTop = log.scrollHeight; };
  const reply = (q, a) => { say(q, 'me'); setTimeout(() => say(a), 450); };
  const show = (on) => { panel.hidden = !on; toggle.textContent = on ? 'Close chat' : 'Ask a question'; toggle.setAttribute('aria-expanded', on); };
  toggle.onclick = () => show(panel.hidden);
  say('Hi! Ask me about a treatment, or book a visit.');
  for (const [label, , a] of TALK) {
    const b = make('button', label);
    b.type = 'button';
    b.onclick = () => reply(label, a);
    $('.ask').append(b);
  }
  const go = make('button', 'Book a visit');
  go.type = 'button';
  go.onclick = () => { show(false); start(); };
  $('.ask').append(go);
  $('.panel form').onsubmit = (e) => {
    e.preventDefault();
    const box = e.target.elements.q;
    const q = box.value.trim();
    if (!q) return;
    box.value = '';
    reply(q, TALK.find(([, words]) => words.test(q))?.[2] ?? 'On your own site I would take a name and number here and pass this to your front desk.');
  };
})();
