/* VIMS clinics page. Loaded only by /clinics; shares nothing with the main site. */
(() => {
  // The one line to change for another calendar. A calendly.com address works too.
  const BOOKING = 'https://cal.com/vims-003/vims-enterprise';

  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];

  /* Counts clicks only: no names, no cookies */
  const track = (event, place = '') => {
    (window.dataLayer = window.dataLayer || []).push({ event, place });
    if (window.gtag) window.gtag('event', event, { place });
    try { navigator.sendBeacon('/api/clinics-event', JSON.stringify({ event, place })); } catch { /* counting must never break the page */ }
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track]');
    if (a) track(a.dataset.track, a.dataset.place);
  });

  const top = $('.top');
  const line = () => top.classList.toggle('on', scrollY > 8);
  addEventListener('scroll', line, { passive: true });
  line();

  /* ---- the example clinic ---- */
  const KINDS = {
    dental: {
      name: 'Your Dental Studio', big: 'A smile you want to show.', art: $('[data-t=art]').getAttribute('d'),
      ask: [
        ['Do you do Invisalign?', 'We do. A consult shows whether it suits you. Shall I find a time?'],
        ['Are you open now?', 'The front desk is closed, but I can book you in right away.'],
      ],
    },
    spa: {
      name: 'Your Med Spa', big: 'Look rested. Feel like you.', art: 'M50 84C26 76 16 56 20 34c14 4 24 14 30 28 6-14 16-24 30-28 4 22-6 42-30 50Zm0-22c-9-14-9-30 0-46 9 16 9 32 0 46Z',
      ask: [
        ['Do you offer Botox?', 'We do. It starts with a consult with our provider. Shall I find a time?'],
        ['Are you open now?', 'The front desk is closed, but I can book you in right away.'],
      ],
    },
  };
  const mock = $('#mock');
  const log = $('.log', mock);
  const asks = $('.ask', mock);
  let turn = 0;
  const say = (text, who = '') => {
    const p = document.createElement('p');
    p.className = who;
    p.textContent = text;
    log.append(p);
    while (log.children.length > 5) log.firstChild.remove();
  };
  const choices = (list) => asks.replaceChildren(...list.map(([label, go]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = go;
    return b;
  }));
  const answer = (question, text, next) => {
    const mine = turn;
    say(question, 'me');
    choices([]);
    setTimeout(() => { if (mine === turn) { say(text, next ? '' : 'ok'); (next || home)(); } }, 550);
  };
  let kind = KINDS.dental;
  const home = () => choices([
    ...kind.ask.map(([q, a]) => [q, () => answer(q, a, home)]),
    ['Book Consultation', () => answer('Book Consultation', 'Which time suits you on Thursday?', times)],
  ]);
  const times = () => choices(['10:30 AM', '1:00 PM', '4:30 PM'].map((t) => [t, () => answer(t, `Thursday, ${t} is yours. See you then!`)]));
  const show = (name) => {
    turn++;
    kind = KINDS[name];
    mock.classList.toggle('spa', name === 'spa');
    $$('[data-kind]', mock).forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === name));
    $('[data-t=name]', mock).textContent = kind.name;
    $('[data-t=big]', mock).textContent = kind.big;
    $('[data-t=art]', mock).setAttribute('d', kind.art);
    log.replaceChildren();
    say('It is 9 PM. Can I still book?', 'me');
    say('Yes. The calendar is open all night. Ask me anything, or pick a time.');
    home();
  };
  $$('[data-kind]', mock).forEach((b) => { b.onclick = () => show(b.dataset.kind); });
  show('dental');

  /* ---- the teardown request ---- */
  const box = $('#loom');
  const form = $('form', box);
  const done = form.nextElementSibling;
  const bad = $('.bad', box);
  $$('[data-loom]').forEach((b) => { b.onclick = () => { form.hidden = false; done.hidden = true; bad.hidden = true; box.showModal(); track('loom_open'); }; });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-shut]')) box.close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    const send = $('.btn', form);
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
  $('#calendar-link').href = BOOKING;
  let booked = false;
  const scheduled = () => { if (!booked) { booked = true; track('booking_scheduled'); } };
  const script = (src, then) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    if (then) s.onload = then;
    document.head.append(s);
    return s;
  };
  const load = () => {
    const url = new URL(BOOKING);
    const room = document.createElement('div');
    room.style.cssText = 'width:100%;min-height:640px;overflow:auto';
    // Lies over the plain button, which stays if the calendar cannot load
    const ready = () => $('.wait', cal)?.remove();
    if (url.hostname.endsWith('calendly.com')) {
      addEventListener('message', (e) => { if (e.origin === 'https://calendly.com' && e.data?.event === 'calendly.event_scheduled') scheduled(); });
      script('https://assets.calendly.com/assets/external/widget.js', () => {
        room.style.height = '700px';
        cal.append(room);
        ready();
        window.Calendly.initInlineWidget({ url: BOOKING, parentElement: room });
      });
      return;
    }
    room.id = 'cal-room';
    cal.append(room);
    // Cal.com's own loader, shortened: calls are queued until its script arrives
    const Cal = (window.Cal = function (...args) {
      if (!Cal.loaded) { Cal.ns = {}; Cal.q = Cal.q || []; script('https://app.cal.com/embed/embed.js'); Cal.loaded = true; }
      Cal.q.push(args);
    });
    Cal('init', { origin: 'https://cal.com' });
    Cal('on', { action: 'linkReady', callback: ready });
    Cal('on', { action: 'bookingSuccessful', callback: scheduled });
    Cal('on', { action: 'bookingSuccessfulV2', callback: scheduled });
    Cal('inline', { elementOrSelector: '#cal-room', calLink: url.pathname.slice(1), config: { layout: 'month_view', theme: 'light' } });
    Cal('ui', { theme: 'light', cssVarsPerTheme: { light: { 'cal-brand': '#0f766e' } }, hideEventTypeDetails: false, layout: 'month_view' });
  };
  new IntersectionObserver((seen, me) => { if (seen.some((x) => x.isIntersecting)) { me.disconnect(); load(); } }, { rootMargin: '500px' }).observe(cal);
})();
