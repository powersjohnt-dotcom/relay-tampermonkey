// ==UserScript==
// @name         Paragon Techy Christmas Countdown
// @namespace    http://tampermonkey.net/
// @version      1.2
// @description  A techy Christmas countdown for Paragon pages: a live countdown to Christmas in a dark HUD panel with a blinking cursor. No toggle. Turn the script on or off in Tampermonkey. Self-contained: runs in its own shadow DOM and never touches the page. v1.2: the Edison bulb string across the top is removed. v1.1: the countdown panel now sits at the bottom middle of the page.
// @author       J.T.
// @match        https://paragon-na.amazon.com/*
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Top-level pages only - never run inside iframes, so a page with
  // embedded frames gets one countdown, not one per frame.
  if (window.top !== window.self) return;

  var host = document.createElement('div');
  host.id = 'techy-xmas-countdown-host';
  host.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;pointer-events:none!important;z-index:9997!important;';
  document.documentElement.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });

  var style = document.createElement('style');
  style.textContent = [
    '.veil { position: fixed; inset: 0; pointer-events: none; background: radial-gradient(ellipse at center, transparent 58%, rgba(10, 25, 50, 0.04) 82%, rgba(10, 25, 50, 0.07) 100%); }',
    '.pix-layer { position: fixed; top: 0; left: 0; width: 100vw; height: 230px; overflow: hidden; pointer-events: none; }',
    '.pix { position: absolute; top: 0; animation-name: pix-fall; animation-timing-function: linear; animation-iteration-count: infinite; }',
    '@keyframes pix-fall { 0% { transform: translateY(-8px); opacity: 0; } 12% { opacity: var(--po, 0.45); } 85% { opacity: var(--po, 0.45); } 100% { transform: translateY(230px); opacity: 0; } }',
    '.hud { position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); width: 256px; box-sizing: border-box; pointer-events: none; font-family: ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace; color: #e2e8f0; background: linear-gradient(180deg, rgba(8, 15, 26, 0.92), rgba(8, 15, 26, 0.85)); border: 1px solid rgba(34, 211, 238, 0.4); border-radius: 6px; padding: 10px 12px 11px; box-shadow: 0 0 18px rgba(34, 211, 238, 0.15), 0 4px 14px rgba(0, 0, 0, 0.35); }',
    '.hud-scan { position: absolute; inset: 0; border-radius: 6px; pointer-events: none; background-image: repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.03) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(34, 211, 238, 0.03) 0 1px, transparent 1px 24px), repeating-linear-gradient(0deg, rgba(34, 211, 238, 0.03) 0 1px, transparent 1px 24px); }',
    '.hud-label-row { display: flex; align-items: center; gap: 5px; white-space: nowrap; }',
    '.hud-label { font-size: 9px; letter-spacing: 1.2px; color: #22d3ee; text-shadow: 0 0 8px rgba(34, 211, 238, 0.5); }',
    '.hud-cursor { display: inline-block; width: 7px; height: 11px; background: #22d3ee; box-shadow: 0 0 6px rgba(34, 211, 238, 0.8); animation: hud-blink 1s steps(1) infinite; }',
    '@keyframes hud-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }',
    '.hud-digits { display: flex; align-items: flex-start; justify-content: space-between; margin-top: 8px; }',
    '.hud-cell { text-align: center; }',
    '.hud-num { display: block; font-size: 26px; font-weight: 700; line-height: 1.1; color: #fbbf24; text-shadow: 0 0 10px rgba(251, 191, 36, 0.45); }',
    '.hud-unit { display: block; margin-top: 2px; font-size: 8px; letter-spacing: 2px; color: #7dd3fc; }',
    '.hud-sep { padding-top: 3px; font-size: 22px; font-weight: 700; color: #475569; }',
    '.hud-status { margin-top: 7px; font-size: 9px; letter-spacing: 1px; color: #94a3b8; }',
    '.hud-merry { display: none; margin-top: 8px; text-align: center; }',
    '.hud-merry-text { font-size: 19px; font-weight: 700; letter-spacing: 2px; color: #fbbf24; text-shadow: 0 0 12px rgba(251, 191, 36, 0.6); }',
    '.hud-merry-sub { margin-top: 4px; font-size: 9px; letter-spacing: 1.5px; color: #7dd3fc; }',
    '.hud.merry .hud-digits { display: none; }',
    '.hud.merry .hud-status { display: none; }',
    '.hud.merry .hud-merry { display: block; }'
  ].join('\n');
  shadow.appendChild(style);

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  // The veil sits under everything else (first child, so it paints first).
  // Same faint strength as the Lights and Snowfall overlays.
  var veil = el('div', 'veil', shadow);

  // ---- Subtle digital particles ----
  // A dozen tiny glowing squares drifting slowly down through the top band
  // only. Amber and cyan, very faint, never near the middle of the page.
  var pixLayer = el('div', 'pix-layer', shadow);
  var PIX_COLORS = ['#fbbf24', '#22d3ee'];
  for (var pi = 0; pi < 12; pi++) {
    var pix = el('div', 'pix', pixLayer);
    var psize = pi % 3 === 0 ? 3 : 2;
    pix.style.width = psize + 'px';
    pix.style.height = psize + 'px';
    pix.style.left = (Math.random() * 100).toFixed(1) + 'vw';
    pix.style.background = PIX_COLORS[pi % 2];
    pix.style.setProperty('--po', (0.2 + Math.random() * 0.25).toFixed(2));
    pix.style.animationDuration = (9 + Math.random() * 7).toFixed(1) + 's';
    pix.style.animationDelay = (Math.random() * 12).toFixed(1) + 's';
  }

  // ---- Countdown HUD (bottom-middle) ----
  // Bottom-left is the Case Capture panel's corner and bottom-right is
  // the Relay switch tray, so the HUD lives at bottom-middle. It is
  // pointer-events: none like everything else here, so it can never
  // block a click on the page.
  var hud = el('div', 'hud', shadow);
  el('div', 'hud-scan', hud);
  var labelRow = el('div', 'hud-label-row', hud);
  var label = el('span', 'hud-label', labelRow);
  label.textContent = 'HOLIDAY.EXE // CHRISTMAS COUNTDOWN';
  el('span', 'hud-cursor', labelRow);
  var digits = el('div', 'hud-digits', hud);
  var UNITS = [
    { key: 'd', label: 'DAYS' },
    { key: 'h', label: 'HRS' },
    { key: 'm', label: 'MIN' },
    { key: 's', label: 'SEC' }
  ];
  var numSpans = {};
  UNITS.forEach(function (u, i) {
    if (i > 0) {
      var sep = el('span', 'hud-sep', digits);
      sep.textContent = ':';
    }
    var cell = el('div', 'hud-cell', digits);
    var num = el('span', 'hud-num', cell);
    num.textContent = '00';
    var unit = el('span', 'hud-unit', cell);
    unit.textContent = u.label;
    numSpans[u.key] = num;
  });
  var status = el('div', 'hud-status', hud);
  status.textContent = 'TARGET 2026-12-25 00:00 LOCAL';
  var merryBox = el('div', 'hud-merry', hud);
  var merryText = el('div', 'hud-merry-text', merryBox);
  merryText.textContent = 'MERRY CHRISTMAS';
  var merrySub = el('div', 'hud-merry-sub', merryBox);
  merrySub.textContent = 'TODAY // 2026-12-25';

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function tick() {
    var now = new Date();
    var y = now.getFullYear();
    var target = new Date(y, 11, 25, 0, 0, 0);
    var end = new Date(y, 11, 25, 23, 59, 59, 999);
    var isChristmas = now >= target && now <= end;
    if (now > end) target = new Date(y + 1, 11, 25, 0, 0, 0);
    if (isChristmas) {
      hud.classList.add('merry');
      label.textContent = 'HOLIDAY.EXE // MERRY CHRISTMAS';
      merrySub.textContent = 'TODAY // ' + y + '-12-25';
      return;
    }
    hud.classList.remove('merry');
    label.textContent = 'HOLIDAY.EXE // CHRISTMAS COUNTDOWN';
    var diff = target - now;
    var d = Math.floor(diff / 86400000);
    diff -= d * 86400000;
    var h = Math.floor(diff / 3600000);
    diff -= h * 3600000;
    var m = Math.floor(diff / 60000);
    diff -= m * 60000;
    var s = Math.floor(diff / 1000);
    numSpans.d.textContent = String(d).padStart(2, '0');
    numSpans.h.textContent = pad2(h);
    numSpans.m.textContent = pad2(m);
    numSpans.s.textContent = pad2(s);
    var statusText = 'TARGET ' + target.getFullYear() + '-12-25 00:00 LOCAL';
    if (status.textContent !== statusText) status.textContent = statusText;
  }

  tick();
  setInterval(tick, 1000);
})();
