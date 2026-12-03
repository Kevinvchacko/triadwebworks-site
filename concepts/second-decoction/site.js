(function () {
  'use strict';

  var MENU = [
    { id: 'k1', cat: 'kaapi', name: 'Filter kaapi', desc: 'Peaberry and chicory, Aavin milk, pulled to order.', price: 60, tag: 'Most ordered' },
    { id: 'k2', cat: 'kaapi', name: 'Double decoction', desc: 'Twice the decoction, half the milk. For the second cup.', price: 80 },
    { id: 'k3', cat: 'kaapi', name: 'Karupatti kaapi', desc: 'Sweetened with palm jaggery from Thoothukudi instead of sugar.', price: 90 },
    { id: 'k4', cat: 'kaapi', name: 'Cold kaapi tonic', desc: 'Chilled decoction over tonic water and orange peel.', price: 180, tag: 'New' },
    { id: 'k5', cat: 'kaapi', name: 'Sukku malli kaapi', desc: 'Dry ginger and coriander, no coffee. Good for a cold.', price: 70 },
    { id: 'k6', cat: 'kaapi', name: 'Badam milk', desc: 'Almond, saffron and cardamom, served warm or cold.', price: 90 },
    { id: 't1', cat: 'tiffin', name: 'Ghee podi idli', desc: 'Six mini idlis tossed in gunpowder and cow ghee.', price: 120, tag: 'Till noon' },
    { id: 't2', cat: 'tiffin', name: 'Mini ghee roast', desc: 'A crisp, paper-thin dosa with coconut chutney and sambar.', price: 160 },
    { id: 't3', cat: 'tiffin', name: 'Kara paniyaram', desc: 'Eight, with tomato and onion chutney.', price: 110 },
    { id: 't4', cat: 'tiffin', name: 'Pongal and vada', desc: 'Ven pongal with pepper and ghee, one medu vada on the side.', price: 140 },
    { id: 't5', cat: 'tiffin', name: 'Rava kichadi', desc: 'Semolina, vegetables and cashews, the way it is made at home.', price: 100, soldout: true },
    { id: 'b1', cat: 'bakes', name: 'Banana cardamom loaf', desc: 'Nendran banana, cardamom and a jaggery crust.', price: 110 },
    { id: 'b2', cat: 'bakes', name: 'Kaapi brownie', desc: 'Dark chocolate with our own decoction baked in.', price: 130, tag: 'Most ordered' },
    { id: 'b3', cat: 'bakes', name: 'Coconut biscuit tin', desc: 'Twelve thin coconut biscuits to take home.', price: 220 },
    { id: 'b4', cat: 'bakes', name: 'Sweet kozhukattai', desc: 'Steamed rice dumplings with coconut and jaggery. Weekends only.', price: 90 }
  ];
  // Day 0 = Sunday. Times in minutes after midnight, India time.
  var HOURS = [
    [390, 1320], [390, 840], [390, 1320], [390, 1320], [390, 1320], [390, 1350], [390, 1350]
  ];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rupee = function (n) { return '₹' + n.toLocaleString('en-IN'); };
  var byId = {};
  MENU.forEach(function (m) { byId[m.id] = m; });

  // ---------- state ----------
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem('sd-cart') || '{}') || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(function (k) { if (!byId[k] || !(cart[k] > 0)) delete cart[k]; });
  function save() { try { localStorage.setItem('sd-cart', JSON.stringify(cart)); } catch (e) {} }

  // ---------- India time ----------
  function indiaNow() {
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { day: day, mins: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
  }
  function fmt(m) {
    var h = Math.floor(m / 60) % 24, mm = m % 60, ap = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12 || 12;
    return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }

  function renderStatus() {
    var now = indiaNow(), h = HOURS[now.day], el = $('#status');
    var open = now.mins >= h[0] && now.mins < h[1];
    el.className = 'status ' + (open ? 'open' : 'closed');
    var txt;
    if (open) {
      txt = (h[1] - now.mins <= 45) ? 'Open, last orders at ' + fmt(h[1] - 15) : 'Open now until ' + fmt(h[1]);
    } else if (now.mins < h[0]) {
      txt = 'Closed, opens at ' + fmt(h[0]);
    } else {
      txt = 'Closed, opens tomorrow at ' + fmt(HOURS[(now.day + 1) % 7][0]);
    }
    el.lastElementChild.textContent = txt;
    return { open: open, now: now };
  }

  function renderHours() {
    var today = indiaNow().day, rows = '';
    for (var i = 1; i <= 7; i++) {
      var d = i % 7;
      rows += '<tr' + (d === today ? ' class="today"' : '') + '><td>' + DAYS[d] + (d === today ? ' (today)' : '') + '</td><td>' + fmt(HOURS[d][0]) + ' to ' + fmt(HOURS[d][1]) + '</td></tr>';
    }
    $('#hours').innerHTML = rows;
  }

  // ---------- menu ----------
  function dishHTML(m) {
    var q = cart[m.id] || 0;
    var control = m.soldout
      ? '<button class="add" type="button" disabled>Sold out</button>'
      : q > 0
        ? '<button class="step" type="button" data-dec="' + m.id + '" aria-label="Remove one ' + m.name + '">−</button><output aria-label="' + m.name + ' quantity">' + q + '</output><button class="step" type="button" data-inc="' + m.id + '" aria-label="Add one more ' + m.name + '">+</button>'
        : '<button class="add" type="button" data-inc="' + m.id + '" aria-label="Add ' + m.name + ' to order">Add</button>';
    return '<li class="dish' + (m.soldout ? ' soldout' : '') + '" data-cat="' + m.cat + '" data-id="' + m.id + '">' +
      '<h3><span class="veg" aria-label="Vegetarian"></span>' + m.name + (m.tag ? ' <span class="tag">' + m.tag + '</span>' : '') + '</h3>' +
      '<span class="price">' + rupee(m.price) + '</span>' +
      '<p>' + m.desc + '</p>' +
      '<div class="qty">' + control + '</div></li>';
  }
  var filter = 'all';
  function renderMenu() {
    $('#dishes').innerHTML = MENU.filter(function (m) { return filter === 'all' || m.cat === filter; }).map(dishHTML).join('');
  }
  function refreshDish(id) {
    var li = $('.dish[data-id="' + id + '"]');
    if (!li) return;
    var focused = document.activeElement && li.contains(document.activeElement) ? (document.activeElement.hasAttribute('data-dec') ? 'dec' : 'inc') : null;
    li.outerHTML = dishHTML(byId[id]);
    if (focused) {
      var nli = $('.dish[data-id="' + id + '"]');
      var target = $('[data-' + focused + ']', nli) || $('[data-inc]', nli);
      if (target) target.focus();
    }
  }

  $$('.filters button').forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.getAttribute('data-filter');
      $$('.filters button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      renderMenu();
    });
  });

  // ---------- cart ----------
  function count() { return Object.keys(cart).reduce(function (s, k) { return s + cart[k]; }, 0); }
  function total() { return Object.keys(cart).reduce(function (s, k) { return s + cart[k] * byId[k].price; }, 0); }
  function setQty(id, q) {
    if (q <= 0) delete cart[id]; else cart[id] = Math.min(q, 20);
    save(); refreshDish(id); renderCart();
    var c = $('.cart-count'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  }
  function renderCart() {
    $('.cart-count').textContent = count();
    var ids = Object.keys(cart), body = $('#cart-body');
    if (!ids.length) {
      body.innerHTML = '<div class="empty"><strong>Nothing here yet</strong>Add a kaapi or a tiffin from the menu to start your order.</div>';
    } else {
      body.innerHTML = ids.map(function (id) {
        var m = byId[id];
        return '<div class="cart-line"><span class="n">' + m.name + '</span><span class="cq">' +
          '<button class="step" type="button" data-dec="' + id + '" aria-label="Remove one ' + m.name + '">−</button><output>' + cart[id] + '</output>' +
          '<button class="step" type="button" data-inc="' + id + '" aria-label="Add one more ' + m.name + '">+</button></span>' +
          '<span class="p">' + rupee(m.price * cart[id]) + '</span></div>';
      }).join('');
    }
    $('#cart-total').textContent = rupee(total());
  }

  document.addEventListener('click', function (e) {
    var inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]');
    if (inc) {
      var id = inc.getAttribute('data-inc');
      var first = !cart[id];
      setQty(id, (cart[id] || 0) + 1);
      if (first && !inc.closest('.cart')) toast(byId[id].name + ' added');
    } else if (dec) {
      var did = dec.getAttribute('data-dec');
      setQty(did, (cart[did] || 0) - 1);
    }
  });

  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  // drawer
  var cartEl = $('#cart'), scrim = $('.scrim'), opener = $('[data-open-cart]'), lastFocus;
  function openCart() {
    lastFocus = document.activeElement;
    renderSlots();
    scrim.hidden = false;
    requestAnimationFrame(function () { scrim.classList.add('on'); cartEl.classList.add('on'); });
    cartEl.setAttribute('aria-hidden', 'false');
    opener.setAttribute('aria-expanded', 'true');
    setTimeout(function () { $('.icon-btn', cartEl).focus(); }, 50);
  }
  function closeCart() {
    scrim.classList.remove('on'); cartEl.classList.remove('on');
    cartEl.setAttribute('aria-hidden', 'true');
    opener.setAttribute('aria-expanded', 'false');
    setTimeout(function () { scrim.hidden = true; }, 260);
    if (lastFocus) lastFocus.focus();
  }
  opener.addEventListener('click', openCart);
  $$('[data-close-cart]').forEach(function (b) { b.addEventListener('click', closeCart); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cartEl.classList.contains('on')) closeCart(); });

  function renderSlots() {
    var st = renderStatus(), h = HOURS[st.now.day], wrap = $('#slots');
    var start = Math.ceil((Math.max(st.now.mins, h[0]) + 15) / 15) * 15;
    var slots = [];
    for (var m = start; m <= h[1] - 15 && slots.length < 6; m += 15) slots.push(m);
    if (!slots.length) {
      var nd = (st.now.day + 1) % 7;
      for (var m2 = HOURS[nd][0] + 15; slots.length < 6; m2 += 15) slots.push(-m2);
    }
    wrap.innerHTML = slots.map(function (s, i) {
      var label = s < 0 ? 'Tomorrow ' + fmt(-s) : (i === 0 && st.open ? 'ASAP, ' + fmt(s) : fmt(s));
      return '<label><input type="radio" name="slot" value="' + label + '"' + (i === 0 ? ' checked' : '') + '><span>' + label + '</span></label>';
    }).join('');
  }

  $('#cart-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, err = $('#form-err');
    if (!count()) { err.textContent = 'Add at least one item before placing the order.'; return; }
    if (!f.name.value.trim()) { err.textContent = 'Enter a name so we can call it out at the counter.'; f.name.focus(); return; }
    if (!/^[6-9][0-9]{9}$/.test(f.phone.value.trim())) { err.textContent = 'Enter a 10-digit Indian mobile number, without +91.'; f.phone.focus(); return; }
    err.textContent = '';
    var token = 'K' + (100 + Math.floor(Math.random() * 899));
    $('#token').textContent = token;
    $('#done-msg').textContent = f.name.value.trim() + ', show token ' + token + ' at the counter. Pickup: ' + f.slot.value + '. Total ' + rupee(total()) + ', paid at pickup.';
    f.hidden = true; $('#cart-body').hidden = true; $('#done').hidden = false;
    cart = {}; save(); renderMenu(); $('.cart-count').textContent = '0';
    $('[data-new-order]').focus();
  });
  $('[data-new-order]').addEventListener('click', function () {
    var f = $('#cart-form'); f.reset(); f.hidden = false; $('#cart-body').hidden = false; $('#done').hidden = true;
    renderCart(); closeCart();
  });

  renderStatus(); renderHours(); renderMenu(); renderCart();
  setInterval(renderStatus, 60000);
})();
