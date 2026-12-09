// ==UserScript==
// @name         Snowfall Overlay
// @namespace    http://tampermonkey.net/
// @version      2.8
// @description  Gentle snowfall on Paragon pages that fades out a short way down from the top of the page, with the amount of snow varying randomly over time \u2014 light flurries, steady snow, or a heavier fall. The flakes carry a dark rim so they read on white pages too, and a faint vignette is built in to give them something to stand out against. Self-contained: runs in its own shadow DOM and never touches the page. No toggle \u2014 turn the script on or off in Tampermonkey. v2.7: the idle snowman army, battle, heroes, forts and snow buildup are removed \u2014 just the snowfall. v2.8: the script now reads the page background and adjusts \\u2014 on light pages the flakes get a deeper fill, a stronger dark rim and a soft shadow, and the vignette strengthens a touch, so the snow reads on white as well as on dark themes.
// @author       J.T.
// @match        https://paragon-na.amazon.com/*
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Top-level pages only — never run inside iframes, so a page with
  // embedded frames gets one snowfall, not one per frame.
  if (window.top !== window.self) return;

  // How much snow is falling changes randomly over time, like real weather.
  // Each level sets how often flakes spawn, how many can be on screen at
  // once, and how big and fast they are.
  var INTENSITIES = [
    { name: 'Light flurries', spawnMs: 700, max: 15, sizeMin: 8, sizeMax: 16, durMin: 4.0, durMax: 7.0 },
    { name: 'Steady snow', spawnMs: 350, max: 35, sizeMin: 10, sizeMax: 22, durMin: 3.5, durMax: 6.5 },
    { name: 'Heavy snow', spawnMs: 160, max: 70, sizeMin: 12, sizeMax: 26, durMin: 3.0, durMax: 5.5 }
  ];

  var host = document.createElement('div');
  host.id = 'snowfall-overlay-host';
  host.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;pointer-events:none!important;z-index:9998!important;';
  document.documentElement.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });

  var style = document.createElement('style');
  style.textContent = [
    '.snow-layer { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }',
    '.flake { position: absolute; top: 0; color: #e8f1ff; text-shadow: 0 0 2px rgba(15, 23, 42, 0.7), 0 0 5px rgba(15, 23, 42, 0.35), 0 0 9px rgba(255, 255, 255, 0.9); line-height: 1; user-select: none; animation-name: snow-fall; animation-timing-function: linear; animation-fill-mode: forwards; will-change: transform, opacity; }',
    '@keyframes snow-fall {',
    '  0% { transform: translate(0, -4vh) rotate(0deg); opacity: 0; }',
    '  8% { opacity: var(--o, 0.8); }',
    '  50% { transform: translate(var(--drift, 10px), calc(var(--fall, 20vh) / 2)) rotate(120deg); }',
    '  100% { transform: translate(calc(var(--drift, 10px) * -0.5), var(--fall, 20vh)) rotate(240deg); opacity: 0; }',
    '}',
    '.veil { position: fixed; inset: 0; pointer-events: none; background: radial-gradient(ellipse at center, transparent 58%, rgba(10, 25, 50, 0.04) 82%, rgba(10, 25, 50, 0.07) 100%); }',
    // Light pages (v2.8): the pale fill vanishes on white, so the flake
    // gets a deeper fill, a stronger dark rim and a soft shadow instead
    // of the white glow, and the vignette strengthens a touch.
    ':host(.snow-light-bg) .flake { color: #d5e4f8; text-shadow: 0 0 2px rgba(15, 23, 42, 0.9), 0 0 4px rgba(15, 23, 42, 0.45), 0 1px 4px rgba(15, 23, 42, 0.3); }',
    ':host(.snow-light-bg) .veil { background: radial-gradient(ellipse at center, transparent 55%, rgba(10, 25, 50, 0.07) 80%, rgba(10, 25, 50, 0.12) 100%); }',
  ].join('\n');
  shadow.appendChild(style);

  // The veil sits under the flakes (first child, so it paints first).
  var veil = document.createElement('div');
  veil.className = 'veil';
  shadow.appendChild(veil);

  var layer = document.createElement('div');
  layer.className = 'snow-layer';
  shadow.appendChild(layer);



  var timer = null;
  var intensityTimer = null;
  var intensity = INTENSITIES[1]; // start with steady snow

  function rand(min, max) { return min + Math.random() * (max - min); }

  function restartSpawner() {
    if (timer) { clearInterval(timer); timer = null; }
    timer = setInterval(spawn, intensity.spawnMs);
  }

  function pickIntensity() {
    // Weighted toward steady snow; never pick the same level twice in a row,
    // so the change is always visible.
    var roll = Math.random();
    var idx = roll < 0.25 ? 0 : roll < 0.75 ? 1 : 2;
    if (INTENSITIES[idx] === intensity) idx = (idx + 1) % INTENSITIES.length;
    intensity = INTENSITIES[idx];
    restartSpawner();
  }

  function scheduleIntensityChange() {
    if (intensityTimer) clearTimeout(intensityTimer);
    // A new amount of snow every 20–45 seconds.
    intensityTimer = setTimeout(function () {
      pickIntensity();
      scheduleIntensityChange();
    }, rand(20000, 45000));
  }

  function spawn() {
    if (layer.childElementCount >= intensity.max) return;
    var f = document.createElement('span');
    f.className = 'flake';
    f.textContent = '\u2744';
    var size = rand(intensity.sizeMin, intensity.sizeMax);
    // Fall distance: 12–32vh, then fades out — a short way down from the
    // top, never reaching the bottom of the page.
    var fall = 12 + Math.random() * 20;
    var dur = rand(intensity.durMin, intensity.durMax);
    var drift = Math.round(Math.random() * 30 - 15);
    f.style.left = (Math.random() * 100).toFixed(2) + 'vw';
    f.style.fontSize = size.toFixed(0) + 'px';
    f.style.setProperty('--fall', fall.toFixed(1) + 'vh');
    f.style.setProperty('--drift', drift + 'px');
    f.style.setProperty('--o', (0.5 + Math.random() * 0.5).toFixed(2));
    f.style.animationDuration = dur.toFixed(2) + 's';
    f.addEventListener('animationend', function () { f.remove(); });
    layer.appendChild(f);
  }

  // ---- Background detection (v2.8) ----
  // Reads the page background and picks a flake style for it, so the snow
  // reads on a white lobby page as well as on a dark theme. Re-checked
  // every couple of seconds and when the tab comes back, so a theme change
  // or a navigation is picked up without a reinstall.
  function bgLuminance(r, g, b) {
    function lin(c) {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function pageBackgroundIsLight() {
    var el = document.body || document.documentElement;
    var color = '';
    while (el) {
      try { color = window.getComputedStyle(el).backgroundColor; } catch (e) { color = ''; }
      if (color && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') break;
      el = el === document.body ? document.documentElement : null;
    }
    // No opaque background anywhere: Paragon's default is white.
    if (!color || color === 'transparent' || color === 'rgba(0, 0, 0, 0)') return true;
    var m = color.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s\/]+([\d.]+))?/);
    if (!m) return true;
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return true;
    return bgLuminance(+m[1], +m[2], +m[3]) > 0.5;
  }

  var bgCheckTimer = null;

  function detectBackground() {
    var light = pageBackgroundIsLight();
    var cls = light ? 'snow-light-bg' : 'snow-dark-bg';
    if (host.classList.contains(cls)) return;
    host.classList.remove(light ? 'snow-dark-bg' : 'snow-light-bg');
    host.classList.add(cls);
  }

  function start() {
    detectBackground();
    bgCheckTimer = setInterval(detectBackground, 2000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) detectBackground();
    });
    for (var i = 0; i < 8; i++) spawn();
    restartSpawner();
    scheduleIntensityChange();
  }

  start();
})();
