// ==UserScript==
// @name         Christmas Lights Overlay
// @namespace    http://tampermonkey.net/
// @version      1.8
// @description  A continuous string of 1950s-style Christmas lights — big jewel-toned C7 bulbs and bubble lights — across the top and down both sides of Paragon pages. A faint vignette is built in to give the lights something to stand out against on white pages. No toggle — turn the script on or off in Tampermonkey. Click any bulb to cycle the beat — soft twinkle, or the beat of a well-known Christmas song. When the Snowfall overlay is also running, the lights sway and flash as its snowball battle rages — including when a snow fort blocks a hit. Self-contained: runs in its own shadow DOM and never touches the page.
// @author       J.T.
// @match        https://paragon-na.amazon.com/*
// Paragon only — v1.0 matched every site and the lights spilled over onto non-Paragon pages.
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Top-level pages only — never run inside iframes, so a page with
  // embedded frames gets one string of lights, not one per frame.
  if (window.top !== window.self) return;

  var COLORS = ['#ff3b30', '#f59e0b', '#16a34a', '#2563eb', '#f97316', '#fef3c7'];
  var MODES = [
    { name: 'Soft twinkle', bpm: 0 },
    { name: 'Jingle Bells', bpm: 140 },
    { name: 'Deck the Halls', bpm: 132 },
    { name: 'We Wish You a Merry Christmas', bpm: 120 },
    { name: 'Silent Night', bpm: 72 },
    { name: 'Rudolph the Red-Nosed Reindeer', bpm: 138 }
  ];
  var STORE_KEY = 'xmas-lights-mode';

  function loadMode() {
    try {
      var v = (typeof GM_getValue === 'function') ? GM_getValue(STORE_KEY, 0) : 0;
      return (v >= 0 && v < MODES.length) ? v : 0;
    } catch (e) { return 0; }
  }
  function saveMode(i) {
    try { if (typeof GM_setValue === 'function') GM_setValue(STORE_KEY, i); } catch (e) { /* storage unavailable — beat choice just won't persist */ }
  }

  var modeIndex = loadMode();
  var beatStep = 0;
  var beatTimer = null;
  var labelTimer = null;
  var bulbs = [];

  var host = document.createElement('div');
  host.id = 'xmas-lights-overlay-host';
  host.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;pointer-events:none!important;z-index:9999!important;';
  document.documentElement.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });

  var style = document.createElement('style');
  style.textContent = [
    '.wire-layer { position: fixed; inset: 0; }',
    '.wire-layer svg { display: block; width: 100%; height: 100%; }',
    '.light { pointer-events: auto; cursor: pointer; animation-name: twinkle; animation-timing-function: ease-in-out; animation-iteration-count: infinite; animation-direction: alternate; }',
    '@keyframes twinkle { from { opacity: 0.35; } to { opacity: 1; } }',
    '.bubble { animation-name: bubble-rise; animation-timing-function: linear; animation-iteration-count: infinite; }',
    '@keyframes bubble-rise { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: 0.9; } 100% { transform: translateY(-16px); opacity: 0; } }',
    '.veil { position: fixed; inset: 0; pointer-events: none; background: radial-gradient(ellipse at center, transparent 58%, rgba(10, 25, 50, 0.04) 82%, rgba(10, 25, 50, 0.07) 100%); }',
    '.song-label { position: fixed; top: 52px; left: 50%; transform: translateX(-50%); pointer-events: auto; cursor: pointer; background: rgba(20, 12, 8, 0.78); color: #f6d9a0; border: 1px solid rgba(246, 217, 160, 0.45); font: 13px/1.3 system-ui, sans-serif; padding: 7px 14px; border-radius: 999px; opacity: 0; transition: opacity 0.6s; white-space: nowrap; }',
    '.song-label.show { opacity: 1; }',
    '.wire-layer.sway { animation: lights-sway 0.8s ease-in-out; transform-origin: 50% 0; }',
    '@keyframes lights-sway { 0% { transform: rotate(0deg); } 25% { transform: rotate(1.1deg); } 55% { transform: rotate(-0.7deg); } 80% { transform: rotate(0.35deg); } 100% { transform: rotate(0deg); } }',
    '.wire-layer.sway-hard { animation: lights-sway-hard 1s ease-in-out; transform-origin: 50% 0; }',
    '@keyframes lights-sway-hard { 0% { transform: rotate(0deg); } 20% { transform: rotate(2deg); } 45% { transform: rotate(-1.4deg); } 70% { transform: rotate(0.8deg); } 100% { transform: rotate(0deg); } }',
    '.wire-layer.excited .light { animation-duration: 0.7s !important; }',
  ].join('\n');
  shadow.appendChild(style);

  // The veil sits under the lights (first child, so it paints first).
  // Half strength — the snowfall script carries the other half, so together
  // they make the full veil.
  var veil = document.createElement('div');
  veil.className = 'veil';
  shadow.appendChild(veil);

  var layer = document.createElement('div');
  layer.className = 'wire-layer';
  shadow.appendChild(layer);

  var svgNS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(svgNS, 'svg');
  layer.appendChild(svg);

  // One continuous wire: up the left side, across the top, down the right
  // side — the strands are connected at the corners, not three separate
  // strings.
  var wire = document.createElementNS(svgNS, 'path');
  wire.setAttribute('fill', 'none');
  wire.setAttribute('stroke', '#1e3d1a');
  wire.setAttribute('stroke-width', '2');
  svg.appendChild(wire);

  var label = document.createElement('div');
  label.className = 'song-label';
  label.title = 'Click to change the beat';
  shadow.appendChild(label);

  // One radial gradient per light colour, so each bulb glows white-hot in
  // the middle and fades to its colour at the edge — the traditional look.
  var defs = document.createElementNS(svgNS, 'defs');
  COLORS.forEach(function (color, i) {
    var grad = document.createElementNS(svgNS, 'radialGradient');
    grad.setAttribute('id', 'xmas-lg' + i);
    grad.setAttribute('cx', '35%');
    grad.setAttribute('cy', '30%');
    grad.setAttribute('r', '70%');
    [['0%', '#ffffff'], ['45%', color], ['100%', color]].forEach(function (s) {
      var stop = document.createElementNS(svgNS, 'stop');
      stop.setAttribute('offset', s[0]);
      stop.setAttribute('stop-color', s[1]);
      grad.appendChild(stop);
    });
    defs.appendChild(grad);
  });
  svg.appendChild(defs);

  // 1950s-style lights: big plump C7 bulbs with brass sockets, and bubble
  // lights (the 1950s classic) on the top strand. On the side strands the
  // bulbs stick out sideways from the wire instead of hanging flat along it.
  function addLightsAlong(path, n) {
    var len = path.getTotalLength();
    for (var i = 0; i < n; i++) {
      var s = len * (i + 0.5) / n;
      var pt = path.getPointAtLength(s);
      // Which way the wire runs here: sample a point just either side.
      var p0 = path.getPointAtLength(Math.max(0, s - 4));
      var p1 = path.getPointAtLength(Math.min(len, s + 4));
      var dx = p1.x - p0.x, dy = p1.y - p0.y;
      var vertical = Math.abs(dy) > Math.abs(dx);
      // rotate(90) points the bulb left, rotate(-90) points it right.
      var rot = 0;
      if (vertical) rot = pt.x < window.innerWidth / 2 ? 90 : -90;
      var colorIdx = Math.floor(Math.random() * COLORS.length);
      var color = COLORS[colorIdx];
      var tx = pt.x, ty = pt.y + 1;
      var el = document.createElementNS(svgNS, 'g');
      el.setAttribute('class', 'light');
      el.setAttribute('transform', 'translate(' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ') rotate(' + rot + ')');
      var socket = document.createElementNS(svgNS, 'rect');
      socket.setAttribute('x', -3);
      socket.setAttribute('y', -3.5);
      socket.setAttribute('width', 6);
      socket.setAttribute('height', 7);
      socket.setAttribute('rx', 1);
      socket.setAttribute('fill', '#a16207');
      el.appendChild(socket);
      // Bubble lights only on the top strand — they are candles, they hang
      // straight down; sideways they would look wrong.
      var isBubble = !vertical && Math.random() < 0.3;
      if (isBubble) {
        var tube = document.createElementNS(svgNS, 'rect');
        tube.setAttribute('x', -4);
        tube.setAttribute('y', 3.5);
        tube.setAttribute('width', 8);
        tube.setAttribute('height', 26);
        tube.setAttribute('rx', 4);
        tube.setAttribute('fill', color);
        tube.setAttribute('fill-opacity', 0.45);
        tube.setAttribute('stroke', color);
        tube.setAttribute('stroke-width', 1);
        el.appendChild(tube);
        var liquid = document.createElementNS(svgNS, 'rect');
        liquid.setAttribute('x', -3);
        liquid.setAttribute('y', 22);
        liquid.setAttribute('width', 6);
        liquid.setAttribute('height', 7);
        liquid.setAttribute('rx', 3);
        liquid.setAttribute('fill', color);
        liquid.setAttribute('fill-opacity', 0.9);
        el.appendChild(liquid);
        for (var bi = 0; bi < 2; bi++) {
          var bubble = document.createElementNS(svgNS, 'circle');
          bubble.setAttribute('cx', bi === 0 ? -1.5 : 1.5);
          bubble.setAttribute('cy', 21);
          bubble.setAttribute('r', bi === 0 ? 1.3 : 1.6);
          bubble.setAttribute('fill', '#ffffff');
          bubble.setAttribute('class', 'bubble');
          bubble.style.animationDelay = (bi * 1.2 + Math.random() * 0.5).toFixed(2) + 's';
          bubble.style.animationDuration = (2.2 + Math.random() * 0.6).toFixed(2) + 's';
          el.appendChild(bubble);
        }
      } else {
        var bulb = document.createElementNS(svgNS, 'path');
        bulb.setAttribute('d', 'M 0 3 C 5 7 7.5 11 7.5 15 C 7.5 20 4 25 0 25 C -4 25 -7.5 20 -7.5 15 C -7.5 11 -5 7 0 3 Z');
        bulb.setAttribute('fill', 'url(#xmas-lg' + colorIdx + ')');
      bulb.setAttribute('stroke', 'rgba(15, 23, 42, 0.3)');
      bulb.setAttribute('stroke-width', 0.75);
        el.appendChild(bulb);
      }
      var title = document.createElementNS(svgNS, 'title');
      title.textContent = 'Click to change the beat';
      el.appendChild(title);
      var glow = 'drop-shadow(0 0 6px ' + color + ')';
      el.style.filter = glow;
      el.style.animationDuration = (1.6 + Math.random() * 1.8).toFixed(2) + 's';
      el.style.animationDelay = (Math.random() * 2).toFixed(2) + 's';
      el.addEventListener('click', nextMode);
      svg.appendChild(el);
      bulbs.push({ el: el, glow: glow, tx: tx, ty: ty, rot: rot });
    }
  }

  function placeBulbs() {
    bulbs.forEach(function (b) { b.el.remove(); });
    bulbs = [];
    var W = window.innerWidth, H = window.innerHeight;
    // Same bulb budget as before, now spread along the one continuous wire.
    var n = Math.max(10, Math.floor(W / 90)) + 2 * Math.max(6, Math.floor(H / 110));
    addLightsAlong(wire, n);
  }

  function layout() {
    var W = window.innerWidth, H = window.innerHeight;
    // One continuous wire: up the left side (slight inward bow), across the
    // top (anchors every ~170px, sagging ~28px between them), then down the
    // right side. Each segment starts where the last one ended, so the
    // corners are connected.
    var d = 'M 26 ' + (H - 16) + ' Q 44 ' + (H / 2) + ' 26 18';
    for (var x = 26; x < W - 26; x += 170) {
      var x2 = Math.min(x + 170, W - 26);
      d += ' Q ' + (x + (x2 - x) / 2) + ' 46 ' + x2 + ' 18';
    }
    d += ' Q ' + (W - 44) + ' ' + (H / 2) + ' ' + (W - 26) + ' ' + (H - 16);
    wire.setAttribute('d', d);
    placeBulbs();
  }

  // One beat tick: a bright pulse chases along the string, four bulbs apart.
  function tick() {
    beatStep++;
    var on = [];
    bulbs.forEach(function (b, i) {
      if (((i - beatStep) % 4 + 4) % 4 === 0) {
        // NOTE: the beat scales via the transform ATTRIBUTE, not the CSS
        // transform property — the property would override the translate
        // that positions the light on the wire and it would jump to (0,0).
        b.el.style.filter = 'brightness(1.7) ' + b.glow;
        b.el.setAttribute('transform', 'translate(' + b.tx.toFixed(1) + ' ' + b.ty.toFixed(1) + ') rotate(' + b.rot + ') scale(1.45)');
        on.push(b);
      }
    });
    setTimeout(function () {
      on.forEach(function (b) {
        b.el.style.filter = b.glow;
        b.el.setAttribute('transform', 'translate(' + b.tx.toFixed(1) + ' ' + b.ty.toFixed(1) + ') rotate(' + b.rot + ')');
      });
    }, 240);
  }

  function showLabel() {
    var m = MODES[modeIndex];
    label.textContent = '\u266A ' + m.name + (m.bpm ? '  ~' + m.bpm + ' BPM' : '  (no beat)');
    label.classList.add('show');
    if (labelTimer) clearTimeout(labelTimer);
    labelTimer = setTimeout(function () { label.classList.remove('show'); }, 3500);
  }

  function applyMode() {
    if (beatTimer) { clearInterval(beatTimer); beatTimer = null; }
    var m = MODES[modeIndex];
    if (m.bpm > 0) beatTimer = setInterval(tick, Math.round(60000 / m.bpm));
    saveMode(modeIndex);
    showLabel();
  }

  function nextMode() {
    modeIndex = (modeIndex + 1) % MODES.length;
    beatStep = 0;
    applyMode();
  }
  label.addEventListener('click', nextMode);

  // ---- Snowfall overlay interaction ----
  // The Snowfall overlay talks to us with window events (snowfall-snowball,
  // snowfall-hit, snowfall-cast, snowfall-build, snowfall-battle-start,
  // snowfall-battle-end, snowfall-melt). A snowball shakes the wire, a hit
  // flashes the bulbs, and during the battle they twinkle faster. If the
  // Snowfall script is not installed, these never fire and nothing changes.
  // The sway moves the whole wire-layer (a CSS transform on the container),
  // so it never touches the per-light transform attributes the beat pulse
  // relies on.
  function sway(hard) {
    var cls = hard ? 'sway-hard' : 'sway';
    layer.classList.remove('sway', 'sway-hard');
    void layer.offsetWidth; // restart the sway animation
    layer.classList.add(cls);
    setTimeout(function () { layer.classList.remove(cls); }, hard ? 1050 : 850);
  }
  function flashBulbs() {
    bulbs.forEach(function (b) { b.el.style.filter = 'brightness(1.6) ' + b.glow; });
    setTimeout(function () { bulbs.forEach(function (b) { b.el.style.filter = b.glow; }); }, 220);
  }
  function battleLabel(text) {
    label.textContent = text;
    label.classList.add('show');
    if (labelTimer) clearTimeout(labelTimer);
    labelTimer = setTimeout(function () { label.classList.remove('show'); }, 4000);
  }
  window.addEventListener('snowfall-snowball', function () { sway(false); });
  window.addEventListener('snowfall-hit', function () { sway(true); flashBulbs(); });
  window.addEventListener('snowfall-fort-hit', function () { sway(true); flashBulbs(); });
  window.addEventListener('snowfall-cast', function () { sway(true); flashBulbs(); });
  window.addEventListener('snowfall-build', function () { sway(false); });
  window.addEventListener('snowfall-battle-start', function () {
    layer.classList.add('excited');
    sway(true);
    battleLabel('\u2744 The snowball battle has begun! \u2744');
  });
  window.addEventListener('snowfall-battle-end', function (e) {
    layer.classList.remove('excited');
    sway(true);
    var w = (e && e.detail && e.detail.winner) || 'army';
    battleLabel(w === 'army' ? '\u2603 The snowmen win! \u2603' : '\u2744 Jack Frost wins this round! \u2744');
  });
  window.addEventListener('snowfall-melt', function () { layer.classList.remove('excited'); });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 200);
  });

  layout();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(layout);
  applyMode();
})();
