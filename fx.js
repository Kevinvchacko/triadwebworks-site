/* Triad Webworks — 3D layer.
   Loaded lazily by app.js after first paint, only on devices that can run it.
   1. Hero: a glass triad (Build · Secure · Maintain) orbiting the live builder.
      Drag to spin it, hover a node to read it, click to jump to that service.
   2. Process: a website exploded into its five layers, driven by scroll. */
import * as THREE from './vendor/three.module.min.js';

var FX = window.TRIAD || {};
var doc = document, root = doc.documentElement;
var TAU = Math.PI * 2;
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
var DPR = Math.min(window.devicePixelRatio || 1, FX.mobile ? 1.5 : 2);

function makeRenderer(canvas) {
  var r = new THREE.WebGLRenderer({ canvas: canvas, antialias: !FX.mobile, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR);
  r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  return r;
}

/* Run a render loop only while its element is on screen and the tab is visible. */
function loop(el, tick) {
  var on = false, raf = 0, last = performance.now();
  function frame(now) {
    raf = 0;
    if (!on || doc.hidden) return;
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    tick(dt, now / 1000);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && on && !doc.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new IntersectionObserver(function (es) { on = es[0].isIntersecting; start(); }, { rootMargin: '120px 0px' }).observe(el);
  doc.addEventListener('visibilitychange', start);
}

/* A soft studio environment so glossy surfaces have something to reflect. */
function studioEnv(renderer, dark) {
  var pm = new THREE.PMREMGenerator(renderer);
  var s = new THREE.Scene();
  var g = new THREE.SphereGeometry(10, 32, 16);
  var col = [], pos = g.attributes.position;
  var top = new THREE.Color(dark ? 0x1a1824 : 0xffffff), bot = new THREE.Color(dark ? 0x07060a : 0xb9b5c8);
  for (var i = 0; i < pos.count; i++) { var c = bot.clone().lerp(top, (pos.getY(i) / 10 + 1) / 2); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  function box(x, y, z, w, h, c, k) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  box(-5, 5, 4, 6, 3, 0xffffff, 3.2);
  box(6, 2, 3, 3, 5, 0xfff1e8, 2.2);
  box(0, -3, 7, 8, 1, 0xffffff, 1.2);
  box(-6, -1, -4, 2, 6, 0xd9ceff, 1.6);
  var tex = pm.fromScene(s, .04).texture;
  pm.dispose();
  return tex;
}

function glowTexture() {
  var c = doc.createElement('canvas'); c.width = c.height = 128;
  var x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* =====================================================================
   1. HERO — glass triad
===================================================================== */
function hero() {
  var canvas = doc.getElementById('hero-gl'), heroEl = doc.querySelector('.hero'), card = doc.getElementById('builder');
  if (!canvas || !heroEl || !card) return;
  // Two canvases share one scene: the back one sits behind the builder card, the front one
  // (click-through) sits above it. Clipping at the card's plane lets the nodes orbit around it.
  var front = doc.createElement('canvas');
  front.className = 'hero-gl hero-gl-front'; front.setAttribute('aria-hidden', 'true');
  heroEl.appendChild(front);
  var rBack = makeRenderer(canvas), rFront = makeRenderer(front);
  rBack.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  rFront.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)];
  var envBack = studioEnv(rBack, false), envFront = studioEnv(rFront, false);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  camera.position.set(0, 0, 10);

  var key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 4, 6); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, .25));

  var NODES = [
    { name: 'Build', sub: 'sites, stores, apps', col: 0x6B43FF, href: '#services' },
    { name: 'Secure', sub: 'checked before launch', col: 0xC13BE0, href: '#security' },
    { name: 'Maintain', sub: 'Managed Care', col: 0xFF5B1F, href: '#pricing' }
  ];
  var rig = new THREE.Group(), triad = new THREE.Group();
  rig.add(triad); scene.add(rig);
  var seg = FX.mobile ? 40 : 72;
  var sphereGeo = new THREE.SphereGeometry(1, seg, seg / 2);
  var glowTex = glowTexture();
  var spheres = [], verts = [];
  NODES.forEach(function (n, i) {
    var a = TAU / 4 + i * TAU / 3;
    var v = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    verts.push(v);
    var mat = new THREE.MeshPhysicalMaterial({
      color: n.col, roughness: .16, metalness: .08, clearcoat: 1, clearcoatRoughness: .05,
      iridescence: .35, iridescenceIOR: 1.5, envMapIntensity: .85
    });
    var m = new THREE.Mesh(sphereGeo, mat);
    m.userData = { i: i, base: 1, hover: 0, phase: i * 2.1 };
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: n.col, transparent: true, opacity: .35, depthWrite: false }));
    halo.scale.setScalar(3.2); m.add(halo);
    triad.add(m); spheres.push(m);
  });

  // edges: thin glass rods + data packets flowing Build → Secure → Maintain → Build
  var rodMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .2, transmission: 0, metalness: 0, clearcoat: 1, transparent: true, opacity: .55 });
  var rodGeo = new THREE.CylinderGeometry(.018, .018, 1, 10, 1, true);
  var rods = [];
  for (var e = 0; e < 3; e++) { var rod = new THREE.Mesh(rodGeo, rodMat); rod.visible = false; triad.add(rod); rods.push(rod); }
  var PER = FX.mobile ? 26 : 48, P = PER * 3;
  var pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(P * 3), pCol = new Float32Array(P * 3), pT = new Float32Array(P);
  for (var k = 0; k < P; k++) pT[k] = Math.random();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  var pMat = new THREE.PointsMaterial({ size: FX.mobile ? .06 : .07, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, opacity: .95 });
  var packets = new THREE.Points(pGeo, pMat); triad.add(packets);
  var cols = NODES.map(function (n) { return new THREE.Color(n.col); });

  // ambient dust
  var D = FX.mobile ? 120 : 260, dGeo = new THREE.BufferGeometry(), dPos = new Float32Array(D * 3);
  for (var d = 0; d < D; d++) { dPos[d * 3] = (Math.random() - .5) * 9; dPos[d * 3 + 1] = (Math.random() - .5) * 6; dPos[d * 3 + 2] = (Math.random() - .5) * 4; }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  var dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ size: .035, map: glowTex, color: 0x8a7cff, transparent: true, opacity: .45, depthWrite: false }));
  rig.add(dust);

  // layout: centre the triad on the builder card so the nodes peek out around it
  var W = 1, H = 1, R = 2, SR = .4, worldPerPx = .01, tilt = -1;
  function layout() {
    var hr = heroEl.getBoundingClientRect(), cr = card.getBoundingClientRect();
    W = hr.width; H = hr.height;
    rBack.setSize(W, H, false); rFront.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    worldPerPx = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / H;
    var cx = cr.left - hr.left + cr.width / 2, cy = cr.top - hr.top + cr.height / 2;
    var narrow = W < 820;
    tilt = narrow ? -1.1 : -.78;
    rig.position.set((cx - cr.width * (narrow ? 0 : .06) - W / 2) * worldPerPx, -(cy - H / 2 + cr.height * .04) * worldPerPx, 0);
    R = cr.width * (narrow ? .5 : .62) * worldPerPx;
    SR = clamp(cr.width * worldPerPx * (narrow ? .09 : .115), .22, .9);
    triad.scale.setScalar(1);
  }
  layout();
  addEventListener('resize', layout);
  new ResizeObserver(layout).observe(card);

  // interaction: pointer parallax, drag to spin with inertia, hover + click nodes
  var mx = 0, my = 0, spin = 0, spinV = .1, drag = null, hovered = -1;
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-9, -9);
  var tip = doc.getElementById('node-tip');
  function interactive(t) { return t.closest && t.closest('a,button,input,label,textarea,.builder,.hero-copy'); }
  heroEl.addEventListener('pointermove', function (e) {
    var r = heroEl.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
    if (drag) { var dx = e.clientX - drag.x; drag.x = e.clientX; spinV = dx * .004; spin += dx * .004; return; }
    if (interactive(e.target)) { ndc.set(-9, -9); return; }
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  heroEl.addEventListener('pointerleave', function () { ndc.set(-9, -9); mx = my = 0; });
  heroEl.addEventListener('pointerdown', function (e) {
    if (interactive(e.target) || e.pointerType === 'touch') return;
    drag = { x: e.clientX, moved: 0, t: performance.now() }; heroEl.classList.add('grabbing');
  });
  addEventListener('pointerup', function () {
    if (!drag) return;
    var quick = performance.now() - drag.t < 220 && Math.abs(spinV) < .02;
    drag = null; heroEl.classList.remove('grabbing');
    if (quick && hovered > -1) { var tgt = doc.querySelector(NODES[hovered].href); tgt && tgt.scrollIntoView({ behavior: 'smooth' }); }
  });

  var tmp = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  var intro = 0;
  loop(heroEl, function (dt, t) {
    intro = Math.min(1, intro + dt * .7);
    var ie = ease(intro);
    if (!drag) { spinV = lerp(spinV, .1, dt * .8); spin += spinV * dt * 2.4; }
    triad.rotation.set(tilt, 0, spin);
    rig.rotation.y = lerp(rig.rotation.y, mx * .5, dt * 3);
    rig.rotation.x = lerp(rig.rotation.x, my * .35, dt * 3);
    dust.rotation.y = t * .02; dust.rotation.x = Math.sin(t * .1) * .05;

    // hover test
    ray.setFromCamera(ndc, camera);
    var hit = ray.intersectObjects(spheres, false)[0];
    var h = hit ? hit.object.userData.i : -1;
    if (h !== hovered) {
      hovered = h;
      if (h > -1) { tip.innerHTML = NODES[h].name + ' · <b>' + NODES[h].sub + '</b>'; tip.classList.add('on'); }
      else tip.classList.remove('on');
    }

    spheres.forEach(function (m, i) {
      var u = m.userData;
      u.hover = lerp(u.hover, i === hovered ? 1 : 0, dt * 8);
      var breathe = 1 + Math.sin(t * 1.4 + u.phase) * .035;
      var s = SR * breathe * (1 + u.hover * .22) * ie;
      m.scale.setScalar(Math.max(s, .0001));
      var rr = R * lerp(.6, 1, ie);
      m.position.set(verts[i].x * rr, verts[i].y * rr, Math.sin(t * .9 + u.phase) * .12);
      m.rotation.y = t * .3 + u.phase;
      m.children[0].material.opacity = .28 + u.hover * .35;
    });
    if (hovered > -1) {
      spheres[hovered].getWorldPosition(tmp); tmp.project(camera);
      tip.style.left = ((tmp.x + 1) / 2 * W) + 'px'; tip.style.top = ((1 - tmp.y) / 2 * H - SR / worldPerPx * .6) + 'px';
    }
    // rods between nodes
    for (var e = 0; e < 3; e++) {
      var a = spheres[e].position, b = spheres[(e + 1) % 3].position;
      var rod = rods[e];
      tmp.subVectors(b, a); var len = tmp.length();
      rod.position.copy(a).addScaledVector(tmp, .5);
      rod.scale.set(1, Math.max(len, .0001), 1);
      q.setFromUnitVectors(up, tmp.normalize()); rod.quaternion.copy(q);
    }
    // packets
    for (var k = 0; k < P; k++) {
      var edge = Math.floor(k / PER);
      pT[k] = (pT[k] + dt * (.18 + (k % 7) * .015)) % 1;
      var A = spheres[edge].position, B = spheres[(edge + 1) % 3].position, tt = pT[k];
      var j = k * 3, wob = Math.sin(tt * Math.PI) * .06 * ((k % 3) - 1);
      pPos[j] = lerp(A.x, B.x, tt) + wob; pPos[j + 1] = lerp(A.y, B.y, tt) + wob; pPos[j + 2] = lerp(A.z, B.z, tt);
      var c = cols[edge].clone().lerp(cols[(edge + 1) % 3], tt);
      pCol[j] = c.r; pCol[j + 1] = c.g; pCol[j + 2] = c.b;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
    scene.environment = envBack; packets.visible = true; rBack.render(scene, camera);
    scene.environment = envFront; packets.visible = false; rFront.render(scene, camera);
  });
  heroEl.classList.add('grab');
  root.classList.add('fx-hero');
}

/* =====================================================================
   2. PROCESS — a website, exploded into its layers
===================================================================== */
function drawLayer(i, fontsReady) {
  var Wc = 1024, Hc = 683, c = doc.createElement('canvas'); c.width = Wc; c.height = Hc;
  var x = c.getContext('2d');
  var sans = '"Geist", system-ui, sans-serif', mono = '"Geist Mono", ui-monospace, monospace', serif = '"Instrument Serif", Georgia, serif';
  function rr(X, Y, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); }
  function label(t, col) { x.font = '500 22px ' + mono; x.fillStyle = col; x.fillText(t, 44, Hc - 40); }
  if (i === 0) { // structure: wireframe
    x.fillStyle = '#16151d'; x.fillRect(0, 0, Wc, Hc);
    x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 1;
    for (var g = 0; g < Wc; g += 32) { x.beginPath(); x.moveTo(g, 0); x.lineTo(g, Hc); x.stroke(); }
    for (g = 0; g < Hc; g += 32) { x.beginPath(); x.moveTo(0, g); x.lineTo(Wc, g); x.stroke(); }
    x.setLineDash([10, 8]); x.strokeStyle = '#9b97b0'; x.lineWidth = 3;
    rr(44, 40, 936, 56, 12); x.stroke();
    rr(44, 130, 470, 300, 16); x.stroke();
    rr(550, 130, 430, 300, 16); x.stroke();
    x.beginPath(); x.moveTo(550, 130); x.lineTo(980, 430); x.moveTo(980, 130); x.lineTo(550, 430); x.stroke();
    [44, 362, 680].forEach(function (X) { rr(X, 462, 300, 120, 14); x.stroke(); });
    x.setLineDash([]); x.fillStyle = '#9b97b0';
    [[80, 200, 330], [80, 250, 380], [80, 300, 220]].forEach(function (b) { rr(b[0], b[1], b[2], 22, 11); x.fill(); });
    x.fillStyle = '#FF5B1F'; rr(80, 360, 170, 44, 22); x.fill();
    label('01 · STRUCTURE', '#c9c5da');
  } else if (i === 1) { // design
    x.fillStyle = '#F6EFE4'; x.fillRect(0, 0, Wc, Hc);
    x.fillStyle = '#2A1D14'; x.font = '600 34px ' + serif; x.fillText('Filter & Co.', 48, 82);
    x.fillStyle = '#2A1D14'; rr(830, 50, 150, 46, 23); x.fill();
    x.fillStyle = '#F6EFE4'; x.font = '600 20px ' + sans; x.fillText('Reserve', 868, 80);
    x.fillStyle = '#2A1D14'; x.font = '400 92px ' + serif; x.fillText('Come hungry.', 44, 230); x.fillText('Stay late.', 44, 320);
    x.fillStyle = '#B5532A'; rr(48, 360, 230, 58, 29); x.fill();
    x.fillStyle = '#fff'; x.font = '600 22px ' + sans; x.fillText('Reserve a table', 76, 396);
    var gr = x.createLinearGradient(600, 130, 980, 440); gr.addColorStop(0, '#E8D9C3'); gr.addColorStop(1, '#C99A6B');
    x.fillStyle = gr; rr(600, 130, 380, 300, 22); x.fill();
    x.fillStyle = '#B5532A'; x.beginPath(); x.arc(700, 400, 120, 0, TAU); x.fill();
    x.fillStyle = '#2A1D14'; x.beginPath(); x.arc(890, 230, 50, 0, TAU); x.fill();
    [['Filter coffee', '₹90'], ['Ghee roast', '₹180'], ['Terrace nights', 'Fri–Sun']].forEach(function (cd, k) {
      var X = 44 + k * 318; x.fillStyle = 'rgba(255,255,255,.7)'; rr(X, 470, 298, 110, 18); x.fill();
      x.fillStyle = '#C99A6B'; rr(X + 18, 492, 66, 66, 14); x.fill();
      x.fillStyle = '#2A1D14'; x.font = '600 24px ' + sans; x.fillText(cd[0], X + 100, 520);
      x.globalAlpha = .6; x.font = '400 21px ' + sans; x.fillText(cd[1], X + 100, 552); x.globalAlpha = 1;
    });
    label('02 · DESIGN', 'rgba(42,29,20,.6)');
  } else if (i === 2) { // code
    x.fillStyle = '#0d0c12'; x.fillRect(0, 0, Wc, Hc);
    x.fillStyle = '#1a1922'; x.fillRect(0, 0, 64, Hc);
    var L = [
      [['#6E6A85', '<!-- reserve.html -->']],
      [['#C792EA', '<form '], ['#FFCB6B', 'id'], ['#ddd', '='], ['#C3E88D', '"reserve"'], ['#C792EA', '>']],
      [['#ddd', '  '], ['#C792EA', '<input '], ['#FFCB6B', 'name'], ['#ddd', '='], ['#C3E88D', '"guests"'], ['#FFCB6B', ' required'], ['#C792EA', '>']],
      [['#ddd', '  '], ['#C792EA', '<button>'], ['#ddd', 'Reserve a table'], ['#C792EA', '</button>']],
      [['#C792EA', '</form>']],
      [['#ddd', '']],
      [['#82AAFF', 'form'], ['#ddd', '.'], ['#82AAFF', 'onsubmit'], ['#ddd', ' = (e) => {']],
      [['#ddd', '  '], ['#C792EA', 'const '], ['#ddd', 'msg = '], ['#82AAFF', 'brief'], ['#ddd', '(e.target);']],
      [['#ddd', '  '], ['#82AAFF', 'open'], ['#ddd', '('], ['#C3E88D', '`https://wa.me/${owner}`'], ['#ddd', ');']],
      [['#ddd', '};']],
      [['#ddd', '']],
      [['#6E6A85', '// lighthouse: performance ▲ accessibility ▲']]
    ];
    x.font = '400 25px ' + mono;
    L.forEach(function (ln, k) {
      var X = 90, Y = 64 + k * 44;
      x.fillStyle = '#4a4858'; x.fillText(String(k + 1).padStart(2, ' '), 14, Y);
      ln.forEach(function (tk) { x.fillStyle = tk[0]; x.fillText(tk[1], X, Y); X += x.measureText(tk[1]).width; });
    });
    label('03 · CODE', '#7f7c8c');
  } else if (i === 3) { // security
    var bg = x.createLinearGradient(0, 0, Wc, Hc); bg.addColorStop(0, '#1d0a26'); bg.addColorStop(1, '#0d0612');
    x.fillStyle = bg; x.fillRect(0, 0, Wc, Hc);
    x.strokeStyle = 'rgba(193,59,224,.18)'; x.lineWidth = 2;
    for (var hy = 0; hy < Hc + 60; hy += 52) for (var hx = 0; hx < Wc + 60; hx += 60) {
      var ox = hx + ((hy / 52) % 2) * 30; x.beginPath();
      for (var a = 0; a < 6; a++) { var an = a * TAU / 6 + TAU / 12; x.lineTo(ox + Math.cos(an) * 30, hy + Math.sin(an) * 30); }
      x.closePath(); x.stroke();
    }
    x.save(); x.translate(270, 330);
    var sg = x.createLinearGradient(0, -170, 0, 170); sg.addColorStop(0, '#E14BD2'); sg.addColorStop(1, '#6B43FF');
    x.fillStyle = sg; x.beginPath(); x.moveTo(0, -180); x.bezierCurveTo(90, -130, 140, -130, 160, -130);
    x.bezierCurveTo(160, 40, 110, 130, 0, 190); x.bezierCurveTo(-110, 130, -160, 40, -160, -130);
    x.bezierCurveTo(-140, -130, -90, -130, 0, -180); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 16; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(-60, 10); x.lineTo(-15, 55); x.lineTo(70, -40); x.stroke();
    x.restore();
    x.font = '500 30px ' + mono;
    ['HTTPS + HSTS', 'Content-Security-Policy', 'Forms hardened', 'Admin locked down', 'Deps scanned'].forEach(function (t, k) {
      var Y = 170 + k * 72; x.fillStyle = '#3DDC97'; x.fillText('✓', 500, Y); x.fillStyle = '#f2e9ff'; x.fillText(t, 545, Y);
    });
    label('04 · SECURITY', '#c79bd6');
  } else { // care
    x.fillStyle = '#0f1512'; x.fillRect(0, 0, Wc, Hc);
    x.fillStyle = '#e9f5ee'; x.font = '600 34px ' + sans; x.fillText('Managed Care', 44, 80);
    x.fillStyle = '#1f3a2c'; rr(760, 46, 220, 48, 24); x.fill();
    x.fillStyle = '#3DDC97'; x.beginPath(); x.arc(790, 70, 8, 0, TAU); x.fill();
    x.font = '500 20px ' + mono; x.fillText('ALL SYSTEMS OK', 808, 77);
    x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1;
    for (var gy = 150; gy <= 430; gy += 56) { x.beginPath(); x.moveTo(44, gy); x.lineTo(980, gy); x.stroke(); }
    var pts = [], n = 24;
    for (var pI = 0; pI <= n; pI++) pts.push([44 + pI * (936 / n), 410 - Math.pow(pI / n, 1.4) * 220 - Math.sin(pI * 1.3) * 18]);
    var fill = x.createLinearGradient(0, 150, 0, 430); fill.addColorStop(0, 'rgba(61,220,151,.35)'); fill.addColorStop(1, 'rgba(61,220,151,0)');
    x.beginPath(); x.moveTo(44, 430); pts.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(980, 430); x.closePath(); x.fillStyle = fill; x.fill();
    x.beginPath(); pts.forEach(function (p, k) { k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.strokeStyle = '#3DDC97'; x.lineWidth = 5; x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(pts[n][0], pts[n][1], 10, 0, TAU); x.fill();
    x.font = '500 24px ' + mono;
    [['✓ Plugins updated', '#3DDC97'], ['✓ Backup verified', '#3DDC97'], ['✓ New menu live', '#3DDC97']].forEach(function (t, k) {
      x.fillStyle = 'rgba(255,255,255,.06)'; rr(44 + k * 318, 470, 298, 90, 16); x.fill();
      x.fillStyle = t[1]; x.fillText(t[0], 68 + k * 318, 524);
    });
    label('05 · CARE', '#86a796');
  }
  var t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function roundedPlane(w, h, r) {
  var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  var g = new THREE.ShapeGeometry(s, 12), p = g.attributes.position, uv = g.attributes.uv;
  for (var i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
  return { geo: g, shape: s };
}

function anatomy() {
  var canvas = doc.getElementById('anat-gl'), stage = doc.querySelector('.anat-stage'), section = doc.getElementById('process');
  if (!canvas || !stage) return;
  var renderer = makeRenderer(canvas);
  renderer.toneMapping = THREE.NoToneMapping;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  var ACC = [0x8F6BFF, 0xA97BFF, 0x6B9BFF, 0xE14BD2, 0x3DDC97];
  var stack = new THREE.Group(); scene.add(stack);
  var Wp = 3, Hp = 2, rp = roundedPlane(Wp, Hp, .12);
  var edgeGeo = new THREE.BufferGeometry().setFromPoints(rp.shape.getPoints(24));
  var layers = [];
  for (var i = 0; i < 5; i++) {
    var mat = new THREE.MeshBasicMaterial({ map: drawLayer(i), transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false });
    var m = new THREE.Mesh(rp.geo, mat);
    var edge = new THREE.LineLoop(edgeGeo, new THREE.LineBasicMaterial({ color: ACC[i], transparent: true, opacity: .5 }));
    m.add(edge);
    m.renderOrder = i;
    stack.add(m);
    layers.push({ mesh: m, edge: edge, on: 0 });
  }
  // a scanning light that passes through the stack at the security step
  var scanTex = glowTexture();
  var scan = new THREE.Mesh(new THREE.PlaneGeometry(Wp * 1.25, Hp * 1.25), new THREE.MeshBasicMaterial({ map: scanTex, color: 0xE14BD2, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  stack.add(scan);
  // floor glow
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: scanTex, color: 0x6B43FF, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.55; scene.add(floor);
  // sparks
  var S = FX.mobile ? 90 : 200, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(S * 3), sSpd = new Float32Array(S);
  for (var k = 0; k < S; k++) { sPos[k * 3] = (Math.random() - .5) * 6; sPos[k * 3 + 1] = (Math.random() - .5) * 4.5; sPos[k * 3 + 2] = (Math.random() - .5) * 4; sSpd[k] = .1 + Math.random() * .3; }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  var sparks = new THREE.Points(sGeo, new THREE.PointsMaterial({ size: .05, map: scanTex, color: 0xb9a6ff, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(sparks);

  function size() {
    var r = stage.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(1, r.height);
    camera.position.set(0, 0, camera.aspect < 1 ? 9.6 : 7.6);
    camera.updateProjectionMatrix();
  }
  size(); addEventListener('resize', size); new ResizeObserver(size).observe(stage);

  var mx = 0, my = 0, sp = 0;
  stage.parentElement.addEventListener('pointermove', function (e) {
    var r = stage.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
  });
  loop(section, function (dt, t) {
    sp = lerp(sp, FX.ap || 0, Math.min(1, dt * 6));
    var step = FX.step || 0;
    var collapse = ease(clamp((sp - .82) / .16, 0, 1));          // final: the layers fuse into one live site
    var gap = lerp(.62, .025, collapse);
    stack.rotation.x = lerp(-1.02, -.08, collapse) + my * .12;
    stack.rotation.y = lerp(0, 0, collapse) + mx * .25;
    stack.rotation.z = lerp(.62, 0, collapse) + Math.sin(t * .4) * .015 * (1 - collapse);
    stack.position.y = lerp(-.1, .15, collapse);
    layers.forEach(function (L, i) {
      L.on = lerp(L.on, i === step && collapse < .5 ? 1 : 0, dt * 6);
      var built = i <= step || collapse > 0 ? 1 : .0;
      var m = L.mesh;
      m.position.z = (i - 2) * gap + L.on * .18;
      m.position.x = L.on * .35 * (1 - collapse);
      m.scale.setScalar(1 + L.on * .04);
      var target = collapse > 0 ? (i === 4 ? 1 : lerp(.85, 0, collapse)) : (i === step ? 1 : i < step ? .55 : .14);
      if (collapse > .6 && i === 1) target = 1; // the design layer is what visitors see
      m.material.opacity = lerp(m.material.opacity, target * (built ? 1 : 1), dt * 6);
      L.edge.material.opacity = .25 + L.on * .75;
    });
    // put the design layer on top once fused
    layers[1].mesh.renderOrder = collapse > .6 ? 10 : 1;
    layers[1].mesh.position.z += collapse * .1;
    // scan pass on the security step
    var sOn = step === 3 && collapse < .3 ? 1 : 0;
    scan.material.opacity = lerp(scan.material.opacity, sOn * .9, dt * 5);
    scan.position.z = ((t * .9) % 1 - .5) * 5 * gap + .0;
    sparks.rotation.y = t * .03;
    for (var k = 0; k < S; k++) { sPos[k * 3 + 1] += sSpd[k] * dt * .4; if (sPos[k * 3 + 1] > 2.3) sPos[k * 3 + 1] = -2.3; }
    sGeo.attributes.position.needsUpdate = true;
    floor.material.opacity = .16 + .1 * Math.sin(t * .8);
    renderer.render(scene, camera);
  });
  root.classList.add('fx-anat');
}

function boot() {
  try { if (FX.hero) hero(); } catch (e) { console.warn('hero 3D off', e); }
  try { if (FX.anat) anatomy(); } catch (e) { console.warn('process 3D off', e); }
}
(doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve()).then(boot);
