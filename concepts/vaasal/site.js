(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg';
  var rupee = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- thoranam ----------
  (function garland() {
    var svg = $('#thoranam'); if (!svg) return;
    var W = 1440, gap = 60, out = '';
    out += '<path d="M0 6 H' + W + '" stroke="#C88A12" stroke-width="3"/>';
    function bloom(x, y, r, a, b) {
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + a + '"/>' +
        '<circle cx="' + (x - r * .25) + '" cy="' + (y - r * .25) + '" r="' + (r * .55) + '" fill="' + b + '" opacity=".75"/>';
    }
    function leaf(x, y, s) {
      return '<path d="M' + x + ' ' + y + ' q ' + (9 * s) + ' ' + (14 * s) + ' 0 ' + (34 * s) + ' q ' + (-9 * s) + ' ' + (-20 * s) + ' 0 ' + (-34 * s) + 'z" fill="#2F6B4F"/>' +
        '<path d="M' + x + ' ' + y + ' v ' + (32 * s) + '" stroke="#5D9A73" stroke-width="1"/>';
    }
    // swags of jasmine between strands
    for (var sx = 0; sx < W; sx += gap) {
      var path = 'M' + sx + ' 8 Q ' + (sx + gap / 2) + ' 40 ' + (sx + gap) + ' 8';
      out += '<path d="' + path + '" fill="none" stroke="#F4EFE2" stroke-width="5" stroke-dasharray="1 6" stroke-linecap="round"/>';
    }
    var i = 0;
    for (var x = gap / 2; x < W; x += gap, i++) {
      var len = [5, 3, 4, 6, 3, 4][i % 6];
      var g = '<g class="strand" style="animation-delay:' + (-(i % 7) * .7) + 's;transform-origin:' + x + 'px 6px">';
      g += '<path d="M' + x + ' 6 V' + (14 + len * 22) + '" stroke="#C88A12" stroke-width="1.2"/>';
      for (var k = 0; k < len; k++) {
        var y = 22 + k * 22;
        var orange = (k + i) % 2 === 0;
        g += bloom(x, y, 10.5, orange ? '#F28C07' : '#FFC400', orange ? '#FFB547' : '#FFE27A');
      }
      g += leaf(x, 22 + len * 22 - 4, 1);
      g += '</g>';
      out += g;
    }
    svg.setAttribute('viewBox', '0 0 ' + W + ' 220');
    svg.innerHTML = out;
  })();

  // ---------- data ----------
  var OCC = [
    { id: 'wedding', name: 'Wedding', note: 'Mandapam, stage, entrance', base: 180000, ref: 500 },
    { id: 'engagement', name: 'Nichayathartham', note: 'Or engagement', base: 65000, ref: 200 },
    { id: 'haldi', name: 'Haldi or mehendi', note: 'Day function', base: 45000, ref: 100 },
    { id: 'seemantham', name: 'Seemantham', note: 'Or valaikaapu', base: 28000, ref: 80 },
    { id: 'housewarming', name: 'Griha pravesam', note: 'Housewarming', base: 15000, ref: 50 },
    { id: 'office', name: 'Office festival', note: 'Deepavali, Pongal, Onam', base: 40000, ref: 150 }
  ];
  var LOOKS = [
    { id: 'brass', name: 'Temple brass', desc: 'Brass lamps, banana stems, marigold and deep red roses.', c: ['#3A1420', '#B8862B', '#F28C07', '#B01E3A', '#FFE2A0'], add: .1 },
    { id: 'jasmine', name: 'Jasmine and ivory', desc: 'White jasmine strings, tuberose and soft green leaves.', c: ['#F5F1E6', '#D8CFB8', '#FFFFFF', '#9DB89A', '#E8DEC4'], add: .15 },
    { id: 'marigold', name: 'Marigold riot', desc: 'Orange and yellow marigold everywhere, mango leaf borders.', c: ['#2B2459', '#F28C07', '#FFC400', '#2F6B4F', '#FF6B35'], add: 0 },
    { id: 'pastel', name: 'Pastel haldi', desc: 'Peach, lilac and butter yellow with dried pampas.', c: ['#FFF4EA', '#F6B8A8', '#F9E08B', '#C8B6E2', '#E7D7C1'], add: .05 }
  ];
  var EXTRAS = [
    { id: 'thoranam', name: 'Entrance thoranam', price: 6500 },
    { id: 'kolam', name: 'Flower kolam at the door', price: 4500 },
    { id: 'swing', name: 'Flower swing (oonjal)', price: 12000 },
    { id: 'booth', name: 'Photo wall with name board', price: 9500 },
    { id: 'lights', name: 'Fairy lights and lamps', price: 8000 },
    { id: 'jewel', name: 'Flower jewellery for the bride', price: 7500 }
  ];
  var VENUE = { home: { label: 'At home', f: -.05 }, hall: { label: 'Marriage hall', f: 0 }, outdoor: { label: 'Outdoor or beach', f: .15 }, office: { label: 'Office', f: 0 } };

  var state = { occ: null, look: null, date: null, few: false, guests: 250, venue: 'home', extras: {} };

  // ---------- looks ----------
  function lookSVG(l) {
    var c = l.c, s = '<svg viewBox="0 0 300 220" aria-hidden="true">';
    s += '<rect width="300" height="220" fill="' + c[0] + '"/>';
    s += '<path d="M70 200 V100 a80 80 0 0 1 160 0 V200" fill="none" stroke="' + c[1] + '" stroke-width="14"/>';
    for (var a = 0; a <= 12; a++) {
      var t = Math.PI - a * Math.PI / 12, x = 150 + 80 * Math.cos(t), y = 100 - 80 * Math.sin(t);
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="9" fill="' + (a % 2 ? c[2] : c[3]) + '"/>';
    }
    for (var v = 0; v < 4; v++) {
      var yy = 112 + v * 22;
      s += '<circle cx="70" cy="' + yy + '" r="8" fill="' + (v % 2 ? c[3] : c[2]) + '"/><circle cx="230" cy="' + yy + '" r="8" fill="' + (v % 2 ? c[3] : c[2]) + '"/>';
    }
    for (var h = 0; h < 7; h++) {
      var hx = 105 + h * 15;
      s += '<path d="M' + hx + ' 60 v' + (20 + (h % 3) * 10) + '" stroke="' + c[4] + '" stroke-width="3" stroke-dasharray="2 4" stroke-linecap="round"/>';
    }
    s += '<rect x="40" y="200" width="220" height="12" fill="' + c[1] + '" opacity=".6"/>';
    s += '</svg>';
    return s;
  }
  $('#looks-grid').innerHTML = LOOKS.map(function (l) {
    return '<button type="button" class="look" aria-pressed="false" data-look="' + l.id + '">' + lookSVG(l) +
      '<span class="look-body"><h3>' + l.name + '</h3><p>' + l.desc + '</p><span class="swatches">' +
      l.c.slice(1).map(function (x) { return '<i style="background:' + x + '"></i>'; }).join('') +
      '</span><span class="look-pick">Use this look</span></span></button>';
  }).join('');
  $$('.look').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-look');
      state.look = state.look === id ? null : id;
      $$('.look').forEach(function (x) {
        var on = x.getAttribute('data-look') === state.look;
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
        $('.look-pick', x).textContent = on ? 'Added to your plan' : 'Use this look';
      });
      estimate();
    });
  });

  // ---------- step 1 ----------
  $('#occ-choices').innerHTML = OCC.map(function (o) {
    return '<label><input type="radio" name="occ" value="' + o.id + '"><span><b>' + o.name + '</b><small>' + o.note + ', from ' + rupee(o.base) + '</small></span></label>';
  }).join('');
  $$('input[name=occ]').forEach(function (r) {
    r.addEventListener('change', function () {
      state.occ = r.value;
      var o = OCC.filter(function (x) { return x.id === r.value; })[0];
      var g = $('#guests');
      g.value = Math.round(o.ref / 25) * 25 || 50; state.guests = +g.value; $('#guests-out').textContent = g.value;
      if (o.id === 'office') { $('input[name=venue][value=office]').checked = true; state.venue = 'office'; }
      estimate();
    });
  });

  // ---------- step 2: calendar ----------
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return (n ^ (n >>> 15)) >>> 0; }
  function todayIST() {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  var today = todayIST();
  var view = new Date(today.getFullYear(), today.getMonth(), 1);
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dayKind(d) {
    var k = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    var h = hash(k) % 100;
    var weekend = d.getDay() === 0 || d.getDay() === 6;
    if (h < (weekend ? 30 : 12)) return 'full';
    if (h < (weekend ? 55 : 24)) return 'few';
    return 'free';
  }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function niceDate(d) { return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); }
  function renderCal() {
    $('#cal-title').textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
    var maxView = new Date(today.getFullYear() + 1, today.getMonth(), 1);
    $('[data-cal="-1"]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
    $('[data-cal="1"]').disabled = view >= maxView;
    var html = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(function (d) { return '<span class="dow" aria-hidden="true">' + d + '</span>'; }).join('');
    for (var b = 0; b < view.getDay(); b++) html += '<span></span>';
    var days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    var minDate = new Date(today.getTime() + 3 * 864e5);
    for (var i = 1; i <= days; i++) {
      var d = new Date(view.getFullYear(), view.getMonth(), i);
      var past = d < minDate, kind = past ? 'past' : dayKind(d);
      var label = niceDate(d) + (past ? ', too soon to book' : kind === 'full' ? ', fully booked' : kind === 'few' ? ', muhurtham day, one crew left' : ', open');
      html += '<button type="button" class="day ' + kind + '" data-date="' + iso(d) + '" data-kind="' + kind + '" aria-label="' + label + '" aria-pressed="' + (state.date === iso(d)) + '"' + (past || kind === 'full' ? ' disabled' : '') + '>' + i + '</button>';
    }
    $('#cal-grid').innerHTML = html;
  }
  $$('.cal-nav').forEach(function (b) {
    b.addEventListener('click', function () {
      view = new Date(view.getFullYear(), view.getMonth() + (+b.getAttribute('data-cal')), 1);
      renderCal();
    });
  });
  $('#cal-grid').addEventListener('click', function (e) {
    var d = e.target.closest('.day'); if (!d || d.disabled) return;
    state.date = d.getAttribute('data-date'); state.few = d.getAttribute('data-kind') === 'few';
    $$('.day', $('#cal-grid')).forEach(function (x) { x.setAttribute('aria-pressed', x === d ? 'true' : 'false'); });
    estimate();
  });

  // ---------- step 3/4 ----------
  $('#guests').addEventListener('input', function (e) { state.guests = +e.target.value; $('#guests-out').textContent = e.target.value; estimate(); });
  $$('input[name=venue]').forEach(function (r) { r.addEventListener('change', function () { state.venue = r.value; estimate(); }); });
  $('#extras').innerHTML = EXTRAS.map(function (x) {
    return '<label><input type="checkbox" value="' + x.id + '"><span>' + x.name + '<em>+ ' + rupee(x.price) + '</em></span></label>';
  }).join('');
  $$('#extras input').forEach(function (c) { c.addEventListener('change', function () { if (c.checked) state.extras[c.value] = true; else delete state.extras[c.value]; estimate(); }); });

  // ---------- estimate ----------
  function calc() {
    var o = OCC.filter(function (x) { return x.id === state.occ; })[0];
    if (!o) return null;
    var lines = [], base = o.base;
    var size = 1 + Math.max(0, state.guests - o.ref) / o.ref * .45 - Math.max(0, o.ref - state.guests) / o.ref * .25;
    var core = base * size;
    lines.push([o.name + ', ' + state.guests + ' guests', core]);
    var look = LOOKS.filter(function (l) { return l.id === state.look; })[0];
    if (look && look.add) { lines.push([look.name + ' flowers', core * look.add]); }
    var vf = VENUE[state.venue].f;
    if (vf) lines.push([VENUE[state.venue].label, core * vf]);
    if (state.few) lines.push(['Muhurtham day', core * .1]);
    EXTRAS.forEach(function (x) { if (state.extras[x.id]) lines.push([x.name, x.price]); });
    var total = lines.reduce(function (s, l) { return s + l[1]; }, 0);
    return { lines: lines, lo: Math.round(total / 1000) * 1000, hi: Math.round(total * 1.2 / 1000) * 1000 };
  }
  function estimate() {
    var r = calc();
    if (!r) { $('#est-range').textContent = 'Pick an occasion'; $('#est-lines').innerHTML = ''; return; }
    $('#est-range').textContent = rupee(r.lo) + ' to ' + rupee(r.hi);
    var html = r.lines.map(function (l) { return '<div><dt>' + l[0] + '</dt><dd>' + (l[1] < 0 ? '− ' + rupee(-l[1]) : rupee(l[1])) + '</dd></div>'; }).join('');
    if (state.date) html = '<div><dt>Date</dt><dd>' + niceDate(new Date(state.date + 'T00:00')) + '</dd></div>' + html;
    $('#est-lines').innerHTML = html;
  }

  // ---------- steps ----------
  var step = 1, form = $('#planner'), err = $('#err');
  function show(n) {
    step = n;
    $$('.step', form).forEach(function (f) { f.hidden = +f.getAttribute('data-step') !== n; });
    $$('.progress li').forEach(function (li) {
      var p = +li.getAttribute('data-p');
      li.classList.toggle('done', p < n);
      if (p === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('#back').hidden = n === 1;
    $('#next').textContent = n === 5 ? 'Hold my date' : 'Continue';
    err.textContent = '';
    if (n === 2) renderCal();
    var first = $('.step[data-step="' + n + '"] legend', form);
    if (first && !reduce) form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function valid() {
    if (step === 1 && !state.occ) return 'Choose an occasion to continue.';
    if (step === 2 && !state.date) return 'Pick an open date. Dates with a line through them are already booked.';
    if (step === 5) {
      if (!form.name.value.trim()) { form.name.focus(); return 'Enter your name.'; }
      if (!/^[6-9][0-9]{9}$/.test(form.phone.value.trim())) { form.phone.focus(); return 'Enter a 10-digit Indian mobile number, without +91.'; }
    }
    return '';
  }
  $('#next').addEventListener('click', function () {
    var m = valid(); if (m) { err.textContent = m; return; }
    if (step < 5) return show(step + 1);
    var r = calc(), ref = 'VS-' + (2000 + Math.floor(Math.random() * 7999));
    $('#sent-msg').textContent = 'Reference ' + ref + '. ' + form.name.value.trim() + ', we have held ' + niceDate(new Date(state.date + 'T00:00')) +
      ' for you. Your estimate is ' + rupee(r.lo) + ' to ' + rupee(r.hi) + '. Expect a call from our planner within one working day to book the site visit.';
    form.hidden = true; $('.estimate').hidden = true; var s = $('#sent'); s.hidden = false; s.focus();
  });
  $('#back').addEventListener('click', function () { show(step - 1); });
  $('#again').addEventListener('click', function () {
    form.reset(); state = { occ: null, look: state.look, date: null, few: false, guests: 250, venue: 'home', extras: {} };
    $('#guests-out').textContent = '250';
    form.hidden = false; $('.estimate').hidden = false; $('#sent').hidden = true; show(1); estimate();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  // Enter in inputs should advance, not submit
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio') { e.preventDefault(); $('#next').click(); } });

  estimate();
})();
