/* Triad Webworks — site behaviour. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || doc).querySelectorAll(s)); };
  root.classList.add('js');

  /* ---------- 3D capability: decided up front so layout never jumps ---------- */
  var FX = window.TRIAD = { ap: 0, step: 0, hero: false, anat: false, mobile: false, low: false };
  (function () {
    var conn = navigator.connection || {};
    if (reduce || conn.saveData) return;
    var gl = null;
    try { var t = doc.createElement('canvas'); gl = t.getContext('webgl2') || t.getContext('webgl'); } catch (e) {}
    if (!gl) return;
    FX.mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
    FX.low = (navigator.deviceMemory && navigator.deviceMemory < 4) || (FX.mobile && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    FX.anat = true;
    FX.hero = !FX.low;
    root.classList.add('fx');
  })();

  /* ---------------------------------------------------------------
     CONCEPT LAB. Add concept sites here; each renders as a card.
     { title, kind, url, img }  (img is optional, 4:3, stored in /img)
     These are concept projects, not client work, and are labelled so.
  --------------------------------------------------------------- */
  var CONCEPTS = [
    { title: 'Second Decoction', kind: 'Café', url: '/concepts/second-decoction/', img: '/concepts/img/second-decoction.jpg' },
    { title: 'Vaasal', kind: 'Décor studio', url: '/concepts/vaasal/', img: '/concepts/img/vaasal.jpg' },
    { title: 'Counter', kind: 'Owner dashboard', url: '/concepts/counter/', img: '/concepts/img/counter.jpg' }
  ];

  /* ---------- WhatsApp routing: one founder at random ---------- */
  var numbers = ['918667828159', '919087065160', '919003670979', '919363581924'];
  var pick = function () { return numbers[Math.floor(Math.random() * numbers.length)]; };
  var HI = 'Hi Triad Webworks, ';
  var msgs = {
    call: HI + "I'd like to book a free call.",
    launch: HI + "I'm interested in the Launch package (from ₹30,000).",
    growth: HI + "I'm interested in the Growth package (from ₹75,000).",
    care: HI + "I'd like Managed Care for my website.",
    app: HI + "I'd like to talk about a web app or dashboard."
  };
  var B = { kind: 'cafe', name: '' };
  var kindWords = { cafe: 'café', events: 'events business', store: 'store', startup: 'startup' };
  var kindA = { cafe: 'a café', events: 'an events business', store: 'a store', startup: 'a startup' };
  function buildMsg() {
    var n = B.name ? ' called ' + B.name : '';
    return HI + 'I run ' + kindA[B.kind] + n + " and I'd like a website like the one on your homepage. Can we book a free call?";
  }
  function wa(text) { return 'https://wa.me/' + pick() + '?text=' + encodeURIComponent(text); }
  function hrefFor(a) {
    var k = a.getAttribute('data-wa');
    return wa(k === 'build' ? buildMsg() : (msgs[k] || msgs.call));
  }
  function refreshWa() { $$('[data-wa]').forEach(function (a) { a.href = hrefFor(a); }); }
  refreshWa();
  ['pointerdown', 'focusin', 'touchstart'].forEach(function (t) {
    doc.addEventListener(t, function (e) {
      var a = e.target.closest && e.target.closest('[data-wa]');
      if (a) a.href = hrefFor(a);
    }, { passive: true });
  });
  function openWa(text) {
    var url = wa(text);
    var w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
  }

  /* ---------- hero intro ---------- */
  var hero = $('.hero');
  requestAnimationFrame(function () { requestAnimationFrame(function () { hero && hero.classList.add('ready'); }); });

  /* ---------- rotating word ---------- */
  var swap = $('.swap'), word = $('#swap-word');
  var words = ['booked', 'found', 'trusted', 'paid', 'remembered'];
  var wi = 0, swapTimer;
  function nextWord() {
    if (doc.hidden) return;
    swap.classList.remove('in'); swap.classList.add('out');
    setTimeout(function () {
      wi = (wi + 1) % words.length;
      word.textContent = words[wi];
      swap.classList.remove('out'); swap.classList.add('in');
    }, 330);
  }
  if (swap && !reduce) swapTimer = setInterval(nextWord, 2600);

  /* ---------- nav: scrolled state, progress, active link ---------- */
  var nav = $('#nav'), bar = $('.nav-progress span'), fab = $('.fab');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, h = root.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', y > 8);
    if (bar) bar.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
    if (fab) {
      var heroEnd = hero ? hero.offsetTop + hero.offsetHeight - 80 : 600;
      var ct = $('#contact'), nearContact = ct && y + innerHeight > ct.offsetTop + 160;
      fab.classList.toggle('show', y > heroEnd && !nearContact);
    }
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  var links = $$('.nav-links a');
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) { var s = $(l.getAttribute('href')); if (s) secIO.observe(s); });
    ['#top', '#process', '#team', '#contact'].forEach(function (id) { var s = $(id); if (s) secIO.observe(s); });
  }

  /* ---------- mobile menu ---------- */
  var mb = $('#menu-btn'), menu = $('#menu');
  function setMenu(open) {
    mb.setAttribute('aria-expanded', open);
    mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    doc.body.style.overflow = open ? 'hidden' : '';
    if (open) { var f = $('a', menu); f && f.focus(); }
  }
  if (mb && menu) {
    mb.addEventListener('click', function () { setMenu(mb.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); mb.focus(); } });
  }

  /* ---------- radio groups: arrow keys + roving tabindex ---------- */
  function radioGroup(group, onPick) {
    var btns = $$('[role="radio"]', group);
    function select(b, focus) {
      btns.forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; });
      if (focus) b.focus();
      onPick(b);
    }
    btns.forEach(function (b, i) {
      b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
      b.addEventListener('click', function () { select(b); });
      b.addEventListener('keydown', function (e) {
        var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(btns[(i + d + btns.length) % btns.length], true);
      });
    });
    return { select: select, btns: btns };
  }

  /* ---------- live builder ---------- */
  var P = {
    cafe: {
      name: 'Filter & Co.', kicker: 'Besant Nagar · Open till 11', h: 'Come hungry. Stay late.', cta: 'Reserve a table', nav: 'Reserve',
      cards: [['Filter coffee', '₹90'], ['Ghee roast', '₹180'], ['Terrace nights', 'Fri–Sun']],
      v: { sb: '#F6EFE4', si: '#2A1D14', sa: '#B5532A', s2: '#E8D9C3', s3: '#C99A6B', sf: 'var(--serif)' }
    },
    events: {
      name: 'Confetti Co.', kicker: 'Birthdays · Proposals · Baby showers', h: 'Make their day unforgettable.', cta: 'Check dates', nav: 'Book',
      cards: [['Balloon arch', 'from ₹4,999'], ['Surprise room', 'from ₹7,499'], ['Photo + reel', 'Add-on']],
      v: { sb: '#FFF0F3', si: '#3B0A1E', sa: '#E2356B', s2: '#FFD3DE', s3: '#FF9DB6', sf: 'var(--serif)' }
    },
    store: {
      name: 'Kaithari', kicker: 'Handloom · Made in Tamil Nadu', h: 'Woven slowly. Shipped fast.', cta: 'Shop the edit', nav: 'Cart (2)',
      cards: [['Kanchi silk', '₹8,400'], ['Cotton saree', '₹2,150'], ['UPI · Razorpay', 'Secure']],
      v: { sb: '#F1F3EE', si: '#16241B', sa: '#2F6B4F', s2: '#DCE4D8', s3: '#A9BFA4', sf: 'var(--sans)' }
    },
    startup: {
      name: 'Ledgerly', kicker: 'For growing teams', h: 'Know where every rupee went.', cta: 'Start free trial', nav: 'Sign in',
      cards: [['Live dashboard', 'Real-time'], ['Team logins', 'Roles'], ['Reports', 'PDF + CSV']],
      v: { sb: '#0F1020', si: '#ECEBFF', sa: '#6B43FF', s2: '#1D1E3A', s3: '#3B3C78', sf: 'var(--sans)' }
    }
  };
  var site = $('#b-site'), win = $('#b-window'), nameIn = $('#b-name');
  var el = {
    logo: $('#s-logo'), kicker: $('#s-kicker'), h: $('#s-h'), btn: $('#s-btn'), navcta: $('#s-navcta'),
    url: $('#b-url'), cards: $$('.s-card', site)
  };
  function slug(s) { return (s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'yourbusiness') + '.in'; }
  function paintName() {
    var p = P[B.kind], n = B.name || p.name;
    el.logo.textContent = n;
    el.url.textContent = slug(n);
  }
  function paint(kind, animate) {
    B.kind = kind;
    var p = P[kind];
    Object.keys(p.v).forEach(function (k) { site.style.setProperty('--' + k, p.v[k]); });
    site.setAttribute('data-kind', kind);
    el.kicker.textContent = p.kicker; el.h.textContent = p.h; el.btn.textContent = p.cta; el.navcta.textContent = p.nav;
    el.cards.forEach(function (c, i) { $('b', c).textContent = p.cards[i][0]; $('i', c).textContent = p.cards[i][1]; });
    paintName();
    win.setAttribute('aria-label', 'Live preview of a sample ' + kindWords[kind] + ' website for ' + (B.name || p.name));
    if (animate && !reduce) {
      site.classList.remove('building'); win.classList.remove('scanning');
      void site.offsetWidth;
      site.classList.add('building'); win.classList.add('scanning');
    }
    refreshWa();
  }
  var tabs, auto, userTouched = false, builderVisible = true;
  if (site) {
    tabs = radioGroup($('.b-tabs'), function (b) { userTouched = true; stopAuto(); paint(b.getAttribute('data-kind'), true); });
    nameIn.addEventListener('input', function () {
      B.name = nameIn.value.replace(/\s+/g, ' ').trim();
      userTouched = true; stopAuto(); paintName(); refreshWa();
    });
    paint('cafe', false);
    // status ticks
    var steps = $$('.b-status li');
    steps.forEach(function (li, i) { setTimeout(function () { li.classList.add('done'); }, reduce ? 0 : 900 + i * 380); });
    // gentle autoplay through business types until the visitor interacts
    var order = ['cafe', 'events', 'store', 'startup'], ai = 0;
    function stopAuto() { clearInterval(auto); auto = null; }
    if (!reduce) {
      auto = setInterval(function () {
        if (userTouched || !builderVisible || doc.hidden) return;
        ai = (ai + 1) % order.length;
        var b = tabs.btns[ai];
        tabs.btns.forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; });
        paint(order[ai], true);
      }, 4200);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { builderVisible = es[0].isIntersecting; }).observe(site);
      $('#builder').addEventListener('pointerenter', function () { builderVisible = false; });
      $('#builder').addEventListener('pointerleave', function () { builderVisible = true; });
    }
  }

  /* ---------- builder tilt (fine pointers only) ---------- */
  var bw = $('#builder');
  if (bw && !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var raf = 0;
    bw.addEventListener('pointermove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = bw.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        bw.style.transitionDelay = '0s';
        bw.style.transform = 'perspective(1400px) rotateY(' + (x * 5).toFixed(2) + 'deg) rotateX(' + (-y * 5).toFixed(2) + 'deg)';
      });
    });
    bw.addEventListener('pointerleave', function () { bw.style.transform = ''; });
  }

  /* ---------- security terminal ---------- */
  var term = $('#term');
  var lines = [
    ['dim', 'Running 8 checks…'],
    ['ok', '✓ HTTPS enforced, HSTS on'],
    ['ok', '✓ Content-Security-Policy set'],
    ['ok', '✓ Clickjacking blocked (frame-ancestors)'],
    ['ok', '✓ Forms validated and rate-limited'],
    ['ok', '✓ No known-vulnerable dependencies'],
    ['ok', '✓ Admin behind strong auth'],
    ['ok', '✓ Daily backups verified'],
    ['ok', '✓ Mobile speed check passed'],
    ['', ''],
    ['b', 'Ready to launch. 8 of 8 passed.']
  ];
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function runTerm() {
    var base = term.innerHTML, out = '', i = 0;
    var code = $('code', term);
    if (reduce) {
      code.innerHTML = code.innerHTML + '\n' + lines.map(function (l) { return '<span class="t-' + l[0] + '">' + esc(l[1]) + '</span>'; }).join('\n');
      return;
    }
    var head = code.innerHTML;
    (function step() {
      if (i >= lines.length) { code.innerHTML = head + out + '\n<span class="caret"></span>'; return; }
      var l = lines[i++];
      out += '\n<span class="t-' + l[0] + '">' + esc(l[1]) + '</span>';
      code.innerHTML = head + out + '<span class="caret"></span>';
      setTimeout(step, i === 1 ? 700 : 240 + Math.random() * 220);
    })();
  }
  if (term) {
    if ('IntersectionObserver' in window) {
      var tio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { tio.disconnect(); runTerm(); } }, { threshold: .35 });
      tio.observe(term);
    } else runTerm();
  }

  /* ---------- free site check ---------- */
  var cf = $('#check-form');
  if (cf) cf.addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('#check-url'), note = $('#check-note'), v = inp.value.trim();
    if (!/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v)) {
      note.textContent = 'Enter your website address, like yourbusiness.in';
      note.classList.add('err'); inp.setAttribute('aria-invalid', 'true'); inp.focus();
      return;
    }
    inp.removeAttribute('aria-invalid'); note.classList.remove('err');
    note.textContent = 'Opening WhatsApp. Press send there and we will get back to you.';
    openWa(HI + "I'd like the free website and Google check for " + v + '.');
  });

  /* ---------- managed care tiers ---------- */
  var tiers = [
    { p: '2,500', l: ['Updates, backups and security monitoring', 'Uptime checks and hosting oversight', '1 hour of changes every month'] },
    { p: '5,000', l: ['Everything in Basic', '3 hours of changes every month', 'Monthly speed and SEO report'] },
    { p: '10,000', l: ['Everything in Plus', '2 social posts or one reel a month', 'Google Business Profile managed'] }
  ];
  var ct = $('.care-tiers');
  if (ct) {
    var names = ['Basic', 'Plus', 'Growth'];
    radioGroup(ct, function (b) {
      var t = tiers[+b.getAttribute('data-care')], pr = $('#care-price');
      pr.textContent = t.p; pr.classList.remove('flip'); void pr.offsetWidth; pr.classList.add('flip');
      $('#care-list').innerHTML = t.l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      msgs.care = HI + "I'd like Managed Care " + names[+b.getAttribute('data-care')] + ' (₹' + t.p + '/month).';
      refreshWa();
    });
  }

  /* ---------- concept lab ---------- */
  var lab = $('#lab-grid');
  if (lab && CONCEPTS.length) {
    lab.innerHTML = CONCEPTS.map(function (c) {
      return '<li><a class="lab-card" href="' + esc(c.url) + '" target="_blank" rel="noopener">' +
        (c.img ? '<img src="' + esc(c.img) + '" alt="" loading="lazy" decoding="async" width="1200" height="900">' : '') +
        '<span class="lab-k">Concept · ' + esc(c.kind) + '</span><b>' + esc(c.title) + ' ↗</b></a></li>';
    }).join('');
  }

  /* ---------- brief form → WhatsApp ---------- */
  var bf = $('#brief');
  if (bf) bf.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (id) { var x = doc.getElementById(id); return x ? x.value.trim() : ''; };
    var needs = $$('input[name="need"]:checked', bf).map(function (x) { return x.value; });
    var budget = ($('input[name="budget"]:checked', bf) || {}).value || 'Not sure yet';
    var L = [HI + "I'd like a quote."];
    if (v('brief-name')) L.push('Name: ' + v('brief-name'));
    if (v('brief-biz')) L.push('Business: ' + v('brief-biz'));
    L.push('Need: ' + (needs.length ? needs.join(', ') : 'Not sure yet'));
    L.push('Budget: ' + budget);
    if (v('brief-msg')) L.push('Notes: ' + v('brief-msg'));
    var note = $('#brief-note');
    note.textContent = 'Opening WhatsApp with your brief. Press send there.';
    note.classList.add('ok');
    openWa(L.join('\n'));
  });

  /* ---------- anatomy: scroll progress drives steps (and the 3D, if loaded) ---------- */
  var anat = $('#process'), aSteps = $$('#anat-steps li'), aBar = $('.anat-bar'), aLive = $('#anat-live');
  function anatProgress() {
    if (!FX.anat || !anat) return;
    var r = anat.getBoundingClientRect(), span = anat.offsetHeight - innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / (span || 1)));
    FX.ap = p;
    var st = Math.min(4, Math.floor(p * 5.6));
    if (st !== FX.step) {
      FX.step = st;
      aSteps.forEach(function (li, i) { li.classList.toggle('on', i === st); });
    }
    aBar && aBar.style.setProperty('--ap', p.toFixed(4));
    aLive && aLive.classList.toggle('on', p > .9);
  }
  if (FX.anat) {
    addEventListener('scroll', function () { requestAnimationFrame(anatProgress); }, { passive: true });
    addEventListener('resize', anatProgress);
    anatProgress();
    // steps are clickable shortcuts in pinned mode
    aSteps.forEach(function (li, i) {
      li.style.cursor = 'pointer';
      li.addEventListener('click', function () {
        var span = anat.offsetHeight - innerHeight;
        scrollTo({ top: anat.offsetTop + span * ((i + .5) / 5.6), behavior: 'smooth' });
      });
    });
  }

  /* ---------- load the 3D module after first paint, only where it can run well ---------- */
  if (FX.anat) {
    var go = function () { import('./fx.js').catch(function () { root.classList.remove('fx-hero', 'fx-anat'); }); };
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
    if (doc.readyState === 'complete') idle(go, { timeout: 1500 });
    else addEventListener('load', function () { idle(go, { timeout: 1500 }); });
  }

  /* ---------- magnetic primary buttons (fine pointers) ---------- */
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.btn-accent.btn-lg, .nav .btn-ink').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .28).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- scroll reveals ---------- */
  var rv = $$('[data-reveal], .pillar');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: .08 });
    rv.forEach(function (n) { io.observe(n); });
  } else rv.forEach(function (n) { n.classList.add('in'); });
})();
