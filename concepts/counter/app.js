(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rupee = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };
  var root = document.documentElement;

  // ---------- theme ----------
  var saved = null;
  try { saved = localStorage.getItem('counter-theme'); } catch (e) {}
  var dark = saved ? saved === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  function applyTheme() {
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    $('#theme').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', dark ? '#121412' : '#F6F6F2');
  }
  applyTheme();
  $('#theme').addEventListener('click', function () {
    dark = !dark; applyTheme();
    try { localStorage.setItem('counter-theme', dark ? 'dark' : 'light'); } catch (e) {}
    drawChart();
  });

  // ---------- data ----------
  var MENU = [
    ['Filter kaapi', 60], ['Double decoction', 80], ['Karupatti kaapi', 90], ['Cold kaapi tonic', 180],
    ['Ghee podi idli', 120], ['Mini ghee roast', 160], ['Kara paniyaram', 110], ['Pongal and vada', 140],
    ['Kaapi brownie', 130], ['Banana cardamom loaf', 110], ['Badam milk', 90]
  ];
  var WEIGHTS = [30, 10, 6, 5, 12, 11, 5, 8, 7, 4, 4];
  var NAMES = ['Asha', 'Karthik', 'Divya', 'Rahul', 'Priya', 'Vignesh', 'Fathima', 'Joseph', 'Lakshmi', 'Arjun', 'Nandini', 'Imran', 'Sneha', 'Gokul', 'Revathi', 'Sameer'];
  var HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
  var LAST = [3200, 9800, 14200, 12600, 9400, 7200, 8800, 6400, 5200, 6100, 8900, 11800, 10400, 8600, 5200, 2100];
  var TODAY = [3600, 11200, 15900, 13800, 10300, 4900]; // 11 AM hour is partial
  var LAST_SAME_TIME = LAST.slice(0, 5).reduce(function (a, b) { return a + b; }, 0) + LAST[5] * (40 / 60);

  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function pickItem() {
    var t = WEIGHTS.reduce(function (a, b) { return a + b; }, 0), r = rnd() * t;
    for (var i = 0; i < WEIGHTS.length; i++) { r -= WEIGHTS[i]; if (r <= 0) return i; }
    return 0;
  }

  var tops = {};
  MENU.forEach(function (m, i) { tops[m[0]] = Math.round(WEIGHTS[i] * 4.2); });
  var channels = [
    { name: 'Walk-in counter', n: 168, c: 'var(--c1)' },
    { name: 'Website pickup', n: 94, c: 'var(--c2)' },
    { name: 'Delivery apps', n: 71, c: 'var(--c3)' },
    { name: 'Phone', n: 14, c: 'var(--c4)' }
  ];
  var stats = { sales: TODAY.reduce(function (a, b) { return a + b; }, 0), orders: 0, waits: [8, 9, 11, 7, 10, 9, 12, 8, 9, 10] };
  stats.orders = channels.reduce(function (a, c) { return a + c.n; }, 0);

  // ---------- demo clock ----------
  var start = Date.now(), base = 11 * 60 + 40;
  function nowMin() { return base + (Date.now() - start) / 60000; }
  function clockText() {
    var m = Math.floor(nowMin()), h = Math.floor(m / 60) % 24, mm = m % 60;
    return 'Saturday, ' + (h % 12 || 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h >= 12 ? 'PM' : 'AM');
  }
  function fmtTime(m) { var h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60); return (h % 12 || 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h >= 12 ? 'PM' : 'AM'); }

  // ---------- orders ----------
  var tokenN = 241, orders = [];
  function makeOrder(ageMin, col, channel) {
    var n = 1 + Math.floor(rnd() * 3), items = {}, total = 0;
    for (var i = 0; i < n; i++) { var k = pickItem(); items[k] = (items[k] || 0) + 1 + (rnd() < .2 ? 1 : 0); }
    Object.keys(items).forEach(function (k) { total += MENU[k][1] * items[k]; });
    var created = nowMin() - ageMin;
    return { id: 'K' + (tokenN++), name: NAMES[Math.floor(rnd() * NAMES.length)], items: items, total: total, created: created, pickup: created + 12, col: col, channel: channel || 'Website pickup' };
  }
  orders.push(makeOrder(13, 'prep'), makeOrder(9, 'prep'), makeOrder(6, 'ready'), makeOrder(3, 'new'), makeOrder(1, 'new'));

  function ageClass(a) { return a >= 12 ? 'late' : a >= 8 ? 'amber' : ''; }
  var NEXT = { 'new': ['prep', 'Start'], prep: ['ready', 'Mark ready'], ready: [null, 'Picked up'] };
  function cardHTML(o) {
    var age = Math.max(0, Math.floor(nowMin() - o.created));
    var lines = Object.keys(o.items).map(function (k) { return '<span><b>' + o.items[k] + '×</b>' + MENU[k][0] + '</span>'; }).join('');
    return '<li class="card' + (o.fresh ? ' fresh' : '') + '" data-id="' + o.id + '">' +
      '<div class="card-top"><span class="tok">' + o.id + '<span class="who">' + o.name + '</span></span><span class="age ' + ageClass(age) + '" data-age="' + o.id + '">' + age + ' min</span></div>' +
      '<div class="items">' + lines + '</div>' +
      '<div class="card-foot"><span class="meta">Pickup ' + fmtTime(o.pickup) + ' · ' + rupee(o.total) + '</span>' +
      '<button type="button" class="mv' + (o.col === 'ready' ? ' ghost' : '') + '" data-move="' + o.id + '">' + NEXT[o.col][1] + '</button></div></li>';
  }
  function renderBoard() {
    ['new', 'prep', 'ready'].forEach(function (c) {
      var list = orders.filter(function (o) { return o.col === c; });
      $('#c-' + c).innerHTML = list.length ? list.map(cardHTML).join('') : '<li class="empty">' + (c === 'new' ? 'No new orders. Website orders appear here.' : c === 'prep' ? 'Nothing cooking right now.' : 'Nothing waiting at the counter.') + '</li>';
      $('#n-' + c).textContent = list.length;
    });
    orders.forEach(function (o) { o.fresh = false; });
    var nNew = orders.filter(function (o) { return o.col === 'new'; }).length;
    $('#nav-new').textContent = nNew;
    document.title = (nNew ? '(' + nNew + ') ' : '') + 'Counter, owner dashboard for a café (concept by Triad Webworks)';
  }
  function tickAges() {
    $$('[data-age]').forEach(function (el) {
      var o = orders.filter(function (x) { return x.id === el.getAttribute('data-age'); })[0]; if (!o) return;
      var a = Math.max(0, Math.floor(nowMin() - o.created));
      el.textContent = a + ' min'; el.className = 'age ' + ageClass(a);
    });
    $('#clock').textContent = clockText();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-move]'); if (!b) return;
    var id = b.getAttribute('data-move'), o = orders.filter(function (x) { return x.id === id; })[0]; if (!o) return;
    var nx = NEXT[o.col][0];
    if (nx) { o.col = nx; if (nx === 'ready') toast(o.id + ' is ready. ' + o.name + ' gets an SMS.'); }
    else {
      stats.waits.push(Math.max(1, Math.round(nowMin() - o.created)));
      orders = orders.filter(function (x) { return x !== o; });
      toast(o.id + ' picked up');
    }
    renderBoard(); renderKpis();
    var again = $('[data-move="' + id + '"]'); if (again) again.focus();
  });

  function addLiveOrder() {
    var o = makeOrder(0, 'new'); o.fresh = true; orders.push(o);
    stats.sales += o.total; stats.orders += 1; channels[1].n += 1;
    TODAY[TODAY.length - 1] += o.total;
    Object.keys(o.items).forEach(function (k) { tops[MENU[k][0]] += o.items[k]; });
    renderBoard(); renderKpis(); renderTop(); renderStack(); drawChart();
    toast('New website order ' + o.id + ' from ' + o.name + ', ' + rupee(o.total));
  }

  // ---------- KPIs ----------
  function spark(el, data) {
    var max = Math.max.apply(null, data), min = Math.min.apply(null, data), w = 120, h = 32;
    var pts = data.map(function (v, i) { return [i * w / (data.length - 1), h - 2 - (v - min) / ((max - min) || 1) * (h - 6)]; });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    el.innerHTML = '<path class="area" d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + 'Z"/><path d="' + d + '"/>';
  }
  function pct(a, b) { var p = (a - b) / b * 100; return (p >= 0 ? '+' : '−') + Math.abs(p).toFixed(0) + '% vs last Saturday'; }
  function renderKpis() {
    $('#k-sales').textContent = rupee(stats.sales);
    var d = $('#k-sales-d'); d.textContent = pct(stats.sales, LAST_SAME_TIME); d.className = 'd ' + (stats.sales >= LAST_SAME_TIME ? 'up' : 'down');
    $('#k-orders').textContent = stats.orders;
    var lastOrders = 312, od = $('#k-orders-d'); od.textContent = pct(stats.orders, lastOrders); od.className = 'd ' + (stats.orders >= lastOrders ? 'up' : 'down');
    var avg = stats.sales / stats.orders, lastAvg = LAST_SAME_TIME / 312;
    $('#k-avg').textContent = rupee(avg);
    var ad = $('#k-avg-d'); ad.textContent = pct(avg, lastAvg); ad.className = 'd ' + (avg >= lastAvg ? 'up' : 'down');
    var recent = stats.waits.slice(-12), w = recent.reduce(function (a, b) { return a + b; }, 0) / recent.length;
    $('#k-wait').textContent = w.toFixed(1) + ' min';
    var m = $('#m-wait'); m.style.width = Math.min(100, w / 15 * 100) + '%';
    m.style.background = w > 12 ? 'var(--red)' : w > 10 ? 'var(--brass)' : 'var(--green)';
    $('#k-wait-d').textContent = w > 10 ? 'Above the 10 min target' : 'Within the 10 min target';
    var cum = [], s = 0; TODAY.forEach(function (v) { s += v; cum.push(s); });
    spark($('#s-sales'), cum);
    spark($('#s-orders'), TODAY.map(function (v) { return v / 180; }));
    spark($('#s-avg'), [176, 181, 179, 186, 184, avg]);
  }

  // ---------- hour chart ----------
  var hoverI = -1;
  function drawChart() {
    var cw = $('#hour-chart').clientWidth || 640, W = Math.max(320, Math.min(640, cw)), H = W < 500 ? 220 : 240, L = 40, R = 8, T = 10, B = 26;
    var max = 18000, n = HOURS.length, bw = (W - L - R) / n, every = W < 500 ? 3 : 2;
    var y = function (v) { return T + (H - T - B) * (1 - v / max); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sales by hour today compared with last Saturday">';
    for (var g = 0; g <= max; g += 6000) {
      s += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/>';
      s += '<text class="ax" x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + (g ? '₹' + g / 1000 + 'k' : '0') + '</text>';
    }
    HOURS.forEach(function (h, i) {
      var x = L + i * bw + bw * .18, w = bw * .64, v = TODAY[i];
      if (v != null) s += '<rect class="b' + (hoverI >= 0 && hoverI !== i ? ' dim' : '') + '" x="' + x.toFixed(1) + '" y="' + y(v).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (y(0) - y(v)).toFixed(1) + '" rx="3"/>';
      if (i % every === 0) s += '<text class="ax" x="' + (L + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + (h % 12 || 12) + (h < 12 ? 'a' : 'p') + '</text>';
    });
    var line = LAST.map(function (v, i) { return (i ? 'L' : 'M') + (L + i * bw + bw / 2).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
    s += '<path class="ln" d="' + line + '"/>';
    LAST.forEach(function (v, i) { s += '<circle class="pt" cx="' + (L + i * bw + bw / 2).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3"/>'; });
    HOURS.forEach(function (h, i) { s += '<rect class="hit" data-i="' + i + '" tabindex="0" x="' + (L + i * bw).toFixed(1) + '" y="' + T + '" width="' + bw.toFixed(1) + '" height="' + (H - T - B) + '" aria-label="' + label(i) + '"/>'; });
    s += '</svg>';
    $('#hour-chart').innerHTML = s;
  }
  function hourName(h) { return (h % 12 || 12) + ' ' + (h < 12 ? 'AM' : 'PM'); }
  function label(i) { var t = TODAY[i]; return hourName(HOURS[i]) + ' to ' + hourName(HOURS[i] + 1) + ': today ' + (t == null ? 'not yet' : rupee(t) + (i === TODAY.length - 1 ? ' so far' : '')) + ', last Saturday ' + rupee(LAST[i]); }
  function showTip(el) {
    var i = +el.getAttribute('data-i'), tip = $('#tip'), panel = $('#sales');
    hoverI = i;
    $$('.b', panel).forEach(function (b, bi) { b.classList.toggle('dim', bi !== i); });
    var t = TODAY[i];
    tip.innerHTML = '<b>' + hourName(HOURS[i]) + '</b><br>Today ' + (t == null ? 'not yet' : rupee(t) + (i === TODAY.length - 1 ? ' so far' : '')) + '<br>Last Saturday ' + rupee(LAST[i]);
    var r = el.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    tip.style.left = Math.min(pr.width - 70, Math.max(70, r.left - pr.left + r.width / 2)) + 'px';
    tip.style.top = (r.top - pr.top + 40) + 'px';
    tip.hidden = false;
  }
  function hideTip() { hoverI = -1; $('#tip').hidden = true; $$('#sales .b').forEach(function (b) { b.classList.remove('dim'); }); }
  $('#hour-chart').addEventListener('mouseover', function (e) { var h = e.target.closest('.hit'); if (h) showTip(h); });
  $('#hour-chart').addEventListener('focusin', function (e) { var h = e.target.closest('.hit'); if (h) showTip(h); });
  $('#hour-chart').addEventListener('mouseleave', hideTip);
  $('#hour-chart').addEventListener('focusout', hideTip);

  // ---------- lists ----------
  function renderTop() {
    var list = Object.keys(tops).map(function (k) { return [k, tops[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    var max = list[0][1];
    $('#top').innerHTML = list.map(function (t) {
      return '<li><span class="nm">' + t[0] + '</span><span class="q">' + t[1] + ' sold</span><span class="tr"><span style="width:' + (t[1] / max * 100).toFixed(1) + '%"></span></span></li>';
    }).join('');
  }
  function renderStack() {
    var total = channels.reduce(function (a, c) { return a + c.n; }, 0);
    $('#stack').innerHTML = channels.map(function (c) { return '<span style="width:' + (c.n / total * 100).toFixed(2) + '%;background:' + c.c + '" title="' + c.name + '"></span>'; }).join('');
    $('#stack-key').innerHTML = channels.map(function (c) {
      return '<li><i style="background:' + c.c + '"></i><span>' + c.name + '</span><span class="pc">' + Math.round(c.n / total * 100) + '%</span><span class="ct">' + c.n + ' orders</span></li>';
    }).join('');
  }
  var STOCK = [
    { n: 'Roasted peaberry', have: 2.1, par: 12, u: 'kg', note: 'Reorder today. The roaster needs two days.' },
    { n: 'Cow ghee', have: 4.5, par: 10, u: 'kg', note: 'Enough for tomorrow morning only.' },
    { n: 'Aavin milk', have: 26, par: 40, u: 'L', note: '' },
    { n: 'Chicory powder', have: 6.5, par: 8, u: 'kg', note: '' },
    { n: 'Paper cups, 150 ml', have: 1400, par: 2000, u: 'pcs', note: '' }
  ];
  $('#stock-list').innerHTML = STOCK.map(function (s) {
    var r = s.have / s.par, cls = r < .25 ? 'low' : r < .5 ? 'mid' : '';
    return '<li class="' + cls + '"><div class="row"><span class="nm">' + s.n + '</span><span class="lv">' + s.have.toLocaleString('en-IN') + ' of ' + s.par.toLocaleString('en-IN') + ' ' + s.u + '</span></div>' +
      '<div class="lvbar"><span style="width:' + Math.min(100, r * 100).toFixed(0) + '%"></span></div>' + (s.note ? '<p class="note">' + s.note + '</p>' : '') + '</li>';
  }).join('');
  var REV = [
    { who: 'Harini S', s: 5, t: 'The karupatti kaapi is exactly how my paati made it. Pickup token was ready when I walked in.' },
    { who: 'Mohammed A', s: 4, t: 'Great ghee roast. Weekend mornings get crowded, so ordering ahead on the site saved me 15 minutes.' },
    { who: 'Kavya R', s: 3, t: 'Coffee was lovely but my brownie was a bit dry today.' }
  ];
  $('#rev-list').innerHTML = REV.map(function (r, i) {
    return '<li><div class="rv-top"><b>' + r.who + '</b><span class="stars" aria-label="' + r.s + ' out of 5 stars">' + '★★★★★'.slice(0, r.s) + '<span style="opacity:.3">' + '★★★★★'.slice(r.s) + '</span></span></div>' +
      '<p class="rv-txt">' + r.t + '</p><button type="button" class="rv-act" data-reply="' + i + '">Reply with thanks</button></li>';
  }).join('');
  $('#rev-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-reply]'); if (!b) return;
    b.textContent = 'Reply posted'; b.disabled = true; toast('Reply posted to ' + REV[+b.getAttribute('data-reply')].who);
  });

  // ---------- nav highlight ----------
  var links = $$('.side-nav a');
  links.forEach(function (a) { a.addEventListener('click', function () { links.forEach(function (x) { x.setAttribute('aria-current', x === a ? 'true' : 'false'); }); }); });

  // ---------- toast ----------
  var tt;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2600); }

  // ---------- live ----------
  var live = true, liveT;
  function schedule() { clearTimeout(liveT); if (live) liveT = setTimeout(function () { addLiveOrder(); schedule(); }, 14000 + rnd() * 8000); }
  $('#live').addEventListener('click', function () {
    live = !live; this.setAttribute('aria-pressed', live ? 'true' : 'false');
    $('.lbl', this).textContent = live ? 'Live' : 'Paused';
    schedule();
  });

  renderBoard(); renderKpis(); renderTop(); renderStack(); drawChart(); tickAges();
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(drawChart, 150); });
  setInterval(tickAges, 15000);
  schedule();
})();
