// ==UserScript==
// @name         Christmas Tree Overlay
// @namespace    http://tampermonkey.net/
// @version      1.11
// @description  A Christmas tree in a traditional snow globe in the corner of Paragon pages — a nighttime scene in a round glass dome (glowing moon, twinkling stars, a little village house and a flocked tree beside the big tree, glitter suspended in the water) settled into a socket in a wide snowy village base, like the photo, so dome and base read as one solid piece. The base is dressed for Christmas: a distant back row of houses and trees, snowdrifts, warm light spilling from the windows, a string of coloured lights, wreaths, footprints and sparkle on the snow. Click the globe to shake it (the snow stirs, the lights change, and a Christmas fact appears); double-click it for a little flip. Self-contained: runs in its own shadow DOM and never touches the page. No toggle — turn the script on or off in Tampermonkey. v1.11: many more Christmas facts \\u2014 64 in all.
// @author       J.T.
// @match        https://paragon-na.amazon.com/*
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Top-level pages only — never run inside iframes, so a page with
  // embedded frames gets one tree, not one per frame.
  if (window.top !== window.self) return;

  var SVGNS = 'http://www.w3.org/2000/svg';

  // Light modes the tree cycles through on each click.
  var LIGHT_MODES = [
    { name: 'Classic multi', kind: 'palette', colors: ['#ff5a5a', '#4ade80', '#facc15', '#60a5fa', '#c084fc'] },
    { name: 'Warm white', kind: 'palette', colors: ['#ffd98a'] },
    { name: 'Red & green', kind: 'palette', colors: ['#ff5a5a', '#4ade80'] },
    { name: 'Ice blue', kind: 'palette', colors: ['#7dd3fc', '#e0f2fe', '#60a5fa', '#bae6fd'] },
    { name: 'Rainbow chase', kind: 'chase' }
  ];

  var FACTS = [
    "'Jingle Bells' was written for Thanksgiving, not Christmas — James Pierpont published it in 1857 as 'The One Horse Open Sleigh.'",
    'The first artificial Christmas trees were made in Germany in the 1800s, from dyed goose feathers.',
    "The first Christmas trees were decorated with real lit candles, clipped to the branches. Electric lights didn't arrive until 1882.",
    'The tallest Christmas tree ever displayed was a 221-foot Douglas fir in Seattle, in 1950.',
    'The first official Rockefeller Center Christmas tree went up in 1933 — construction workers had put up a smaller one two years earlier.',
    "'Silent Night' was written in Austria in 1818, and first performed on Christmas Eve that year.",
    'The first Christmas card was sent in London in 1843.',
    'Rudolph was created in 1939, for a Montgomery Ward coloring-book giveaway.',
    'The star on top of the tree represents the Star of Bethlehem.',
    'Christmas trees became popular in England after Prince Albert set one up at Windsor Castle in 1841.',
    'A typical Christmas tree takes around 7 years to grow to 6 feet tall.',
    'Tinsel was originally made from real silver.',
    'Around 25 million real Christmas trees are sold in the United States each year.',
    "The first electric Christmas tree lights were used in 1882, by Edward Johnson, one of Thomas Edison's associates.",
    "'White Christmas,' sung by Bing Crosby, is the best-selling single of all time.",
    'Christmas was once banned in England. Parliament outlawed it in 1647, and the ban lasted until 1660.',
    'The town of Santa Claus, Indiana, gets thousands of letters to Santa every year, and volunteers answer them.',
    "NORAD has tracked Santa's flight every Christmas Eve since 1955, after a misprinted phone number in a Sears ad sent children calling a military line.",
    'In Japan, many families eat KFC for Christmas dinner, a tradition that started with a 1974 advertising campaign.',
    'The first Christmas celebration on record was held in Rome in 336 AD.',
    "The word 'Christmas' comes from the Old English 'Cristes Maesse,' meaning 'Christ's Mass.'",
    "'Xmas' is not a modern shortcut. The X is the Greek letter Chi, the first letter of Christ in Greek, used since the 1500s.",
    'St. Nicholas was a real 4th-century bishop in Myra, in what is now Turkey.',
    "The name Santa Claus comes from the Dutch 'Sinterklaas.'",
    "Santa's eight reindeer were named in the 1823 poem 'A Visit from St. Nicholas.' Rudolph came later, in 1939.",
    "The '12 Days of Christmas' in the song run from Christmas Day to Epiphany on January 6.",
    "A real set of the '12 Days of Christmas' gifts would cost well over $100,000 today.",
    "The seven swans a-swimming are the most expensive gift in the '12 Days of Christmas.'",
    "Norway gives London a Christmas tree every year, as thanks for Britain's help in World War II. It stands in Trafalgar Square.",
    'The first Christmas tree in the White House went up in the 1850s, under President Franklin Pierce.',
    'The National Christmas Tree lighting began in 1923, with President Calvin Coolidge.',
    'The Rockefeller Center tree is usually a Norway spruce, 75 to 100 feet tall.',
    'The Rockefeller Center tree has been topped with a Swarovski crystal star since 2004.',
    "Candy canes were shaped like a shepherd's crook, to remind children of the shepherds at the first Christmas.",
    'The first Christmas crackers were made in London in 1847, by a confectioner named Tom Smith.',
    'The Christmas pickle is often called a German tradition, but most Germans have never heard of it. It is mostly an American invention.',
    'Poinsettias are named after Joel Poinsett, the first American ambassador to Mexico, who brought them to the United States.',
    "The red 'petals' of a poinsettia are actually leaves, called bracts.",
    'Mistletoe is a parasitic plant. It grows on trees and takes water and nutrients from them.',
    'The first nativity scene was set up by St. Francis of Assisi in Italy, in 1223.',
    'The Bible never names the Three Wise Men, or says there were three. The number comes from the three gifts.',
    "The Bible never gives a date for Jesus' birth. December 25 was chosen centuries later.",
    'The Christmas Truce of 1914 saw British and German soldiers stop fighting on Christmas Day, sing carols across the trenches, and exchange small gifts.',
    'On Christmas Eve 1968, the Apollo 8 astronauts read from the Book of Genesis while orbiting the Moon.',
    "'O Holy Night' was the first song ever played on a radio broadcast, on Christmas Eve 1906.",
    "'Silent Night' has been translated into more than 300 languages.",
    "'Jingle Bells' was the first song broadcast from space, by the Gemini 6 astronauts in 1965.",
    "The song 'Let It Snow! Let It Snow! Let It Snow!' was written in July 1945, during a heat wave in California.",
    'The Nutcracker ballet premiered in St. Petersburg, Russia, in 1892.',
    "Handel's Messiah premiered in Dublin, Ireland, in 1742.",
    "'A Christmas Carol' was written by Charles Dickens in about six weeks, and published on December 19, 1843.",
    "'A Christmas Carol' has never been out of print since it was first published.",
    "'It's a Wonderful Life' was a flop when it came out in 1946. It only became a classic through television reruns.",
    'In the original 1957 book, the Grinch was not green. The 1966 TV special gave him his green color.',
    "The 'Rudolph the Red-Nosed Reindeer' TV special premiered in 1964, and is the longest-running Christmas special on television.",
    "'A Charlie Brown Christmas' won an Emmy when it first aired in 1965.",
    "The 'Home Alone' house is a real house in Winnetka, Illinois.",
    "The first Christmas movie was a short British film called 'Santa Claus,' made in 1898.",
    'In Iceland, Christmas brings 13 Yule Lads, mischievous trolls who visit children over 13 nights.',
    "In Catalonia, families keep a Christmas log called the Tió de Nadal, which children 'feed' until it 'poops' out presents.",
    'In the Czech Republic, Christmas dinner is carp, and people keep one of its scales in their wallet for good luck.',
    'In Venezuela, many people in Caracas roller-skate to Christmas Mass.',
    "In Ukraine, spider webs are hung on Christmas trees for good luck, from a folk tale about a spider that decorated a poor family's tree.",
    'In Sweden, a giant straw goat called the Gävle Goat is built every year, and it is often burned down before Christmas.',
  ];

  var JOY = [
    'Merry Christmas!',
    'Joy to the world!',
    'May your days be merry and bright!',
    'Peace on Earth, goodwill to all!',
    'Jingle all the way!',
    'Warm wishes and happy holidays!',
    'May your queue be calm and your coffee strong!',
    'Ho ho ho — Merry Christmas!'
  ];

  // Ornament positions (x, y) in the 160x200 viewBox — each sits on a branch.
  var ORNAMENTS = [[72, 48], [88, 48], [64, 66], [80, 66], [96, 66], [66, 86], [94, 86], [56, 106], [80, 106], [104, 106], [62, 124], [98, 124], [48, 146], [80, 146], [112, 146]];
  // Little snow dots resting on the branches.
  var SNOW_DOTS = [[64, 60], [100, 100], [56, 130], [108, 140], [76, 90]];

  var STORE_KEY = 'xmas-tree-lights-mode';

  function loadMode() {
    try {
      var v = (typeof GM_getValue === 'function') ? GM_getValue(STORE_KEY, 0) : 0;
      return (v >= 0 && v < LIGHT_MODES.length) ? v : 0;
    } catch (e) { return 0; }
  }
  function saveMode(i) {
    try { if (typeof GM_setValue === 'function') GM_setValue(STORE_KEY, i); } catch (e) { /* storage unavailable — light mode just won't persist */ }
  }

  var modeIndex = loadMode();
  var lastFact = -1;
  var cardTimer = null;

  var host = document.createElement('div');
  host.id = 'xmas-tree-overlay-host';
  host.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;pointer-events:none!important;z-index:9999!important;';
  document.documentElement.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });

  var style = document.createElement('style');
  style.textContent = [
    '.scene { position: fixed; right: 12px; bottom: 8px; width: 300px; height: 306px; pointer-events: none; }',
    '.dome { position: absolute; top: 0; left: 30px; width: 240px; height: 240px; border-radius: 50%; overflow: hidden; background: linear-gradient(180deg, #0a1f3d 0%, #123a5c 55%, #1b4d5e 100%); border: 1px solid rgba(255, 255, 255, 0.3); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.12), 0 6px 28px rgba(0, 0, 0, 0.45); pointer-events: auto; cursor: pointer; }',
    '.moon { position: absolute; top: 30px; right: 40px; width: 30px; height: 30px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fffbe6, #f6d365 70%, #eab308); box-shadow: 0 0 14px 4px rgba(246, 211, 101, 0.5); }',
    '.sky-stars { position: absolute; inset: 0; pointer-events: none; }',
    '.sky-star { position: absolute; border-radius: 50%; background: #ffffff; animation: star-glow 2.5s ease-in-out infinite alternate; }',
    '.glitter { position: absolute; inset: 0; pointer-events: none; }',
    '.glitter-dot { position: absolute; border-radius: 50%; background: #ffffff; box-shadow: 0 0 3px rgba(255, 255, 255, 0.8); animation: star-glow 2.5s ease-in-out infinite alternate; }',
    '.bg-star { animation: star-glow 2.5s ease-in-out infinite alternate; }',
    '.base-sparkle { animation: star-glow 2.5s ease-in-out infinite alternate; }',
    '.glass { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(ellipse at 30% 18%, rgba(255, 255, 255, 0.40) 0%, rgba(255, 255, 255, 0.12) 32%, transparent 58%); pointer-events: none; }',
    '.village-base { position: absolute; left: 0; bottom: 0; width: 300px; height: 112px; pointer-events: none; }',
    '.snow-ground { position: absolute; left: -10px; right: -10px; bottom: -14px; height: 56px; border-radius: 50%; background: #f7f1e4; }',
    '.scene.shake { animation: globe-shake 0.7s ease-in-out; }',
    '@keyframes globe-shake { 0%, 100% { transform: rotate(0deg); } 20% { transform: rotate(-4deg); } 40% { transform: rotate(3deg); } 60% { transform: rotate(-2deg); } 80% { transform: rotate(1deg); } }',
    '.scene.flip { animation: globe-flip 0.9s ease-in-out; }',
    '@keyframes globe-flip { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }',
    '.tree-wrap { position: absolute; left: 50%; bottom: 0; width: 160px; height: 200px; margin-left: -80px; cursor: pointer; pointer-events: auto; }',
    '.tree-wrap.wiggle { animation: tree-wiggle 0.7s ease-in-out; }',
    '@keyframes tree-wiggle { 0%, 100% { transform: rotate(0deg) translateY(0); } 25% { transform: rotate(-4deg) translateY(-4px); } 50% { transform: rotate(4deg) translateY(-2px); } 75% { transform: rotate(-2deg) translateY(-3px); } }',
    '.tree-wrap svg { display: block; width: 100%; height: 100%; }',
    '.star { filter: drop-shadow(0 0 6px rgba(250, 204, 21, 0.8)); animation: star-glow 2.5s ease-in-out infinite alternate; }',
    '@keyframes star-glow { from { opacity: 0.85; } to { opacity: 1; } }',
    '.orn { animation: twinkle 2.2s ease-in-out infinite alternate; }',
    '@keyframes twinkle { from { opacity: 0.55; } to { opacity: 1; } }',
    '.chase .orn { animation: twinkle 2.2s ease-in-out infinite alternate, rainbow 1.8s linear infinite; }',
    '@keyframes rainbow { 0% { fill: #ff5a5a; } 20% { fill: #facc15; } 40% { fill: #4ade80; } 60% { fill: #60a5fa; } 80% { fill: #c084fc; } 100% { fill: #ff5a5a; } }',
    '.sparkles { position: absolute; inset: 0; overflow: visible; pointer-events: none; }',
    '.spark { position: absolute; color: #ffd700; text-shadow: 0 0 6px rgba(255, 215, 0, 0.9); animation: sparkle-rise 1.2s ease-out forwards; }',
    '@keyframes sparkle-rise { 0% { transform: translateY(0) scale(0.6) rotate(0deg); opacity: 1; } 100% { transform: translateY(-110px) scale(1.2) rotate(120deg); opacity: 0; } }',
    '.fact-card { position: fixed; right: 12px; bottom: 322px; width: 280px; background: #fffaf0; color: #3a2415; border: 2px solid #1b6b3a; border-radius: 12px; padding: 12px 14px; font: 13px/1.45 system-ui, sans-serif; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35); opacity: 0; transform: translateY(8px); transition: opacity 0.35s, transform 0.35s; pointer-events: none; cursor: pointer; }',
    '.fact-card.show { opacity: 1; transform: translateY(0); pointer-events: auto; }',
    '.fact-card .joy { font-weight: 700; color: #1b6b3a; font-size: 14px; margin-bottom: 6px; }',
    '.fact-card .mode { margin-top: 8px; font-size: 12px; color: #8a5a2b; }',
    '.flurry { position: absolute; inset: 0; overflow: visible; pointer-events: none; }',
    '.flurry-flake { position: absolute; top: -12px; color: #e8f1ff; text-shadow: 0 0 2px rgba(15, 23, 42, 0.7), 0 0 5px rgba(15, 23, 42, 0.35), 0 0 9px rgba(255, 255, 255, 0.9); line-height: 1; animation-name: flurry-fall; animation-timing-function: linear; animation-fill-mode: forwards; }',
    '@keyframes flurry-fall { 0% { transform: translate(0, 0) rotate(0deg); opacity: 0; } 10% { opacity: 0.9; } 100% { transform: translate(var(--drift, 10px), 250px) rotate(180deg); opacity: 0; } }',
  ].join('\n');
  shadow.appendChild(style);

  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  // The village base, like the photo: a wide snowy drum with pastel houses
  // and flocked bottle-brush trees all around it — now dressed for
  // Christmas, with a distant back row, snowdrifts, warm window light, a
  // string of lights, wreaths, footprints and sparkle on the snow.
  function buildVillageBase() {
    var b = document.createElementNS(SVGNS, 'svg');
    b.setAttribute('viewBox', '0 -34 300 112');
    b.setAttribute('class', 'village-base');
    b.setAttribute('aria-label', 'Snowy village base');
    var defs = svgEl('defs', {});
    var grad = svgEl('linearGradient', { id: 'baseSnow', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
    grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#f7f1e4' }));
    grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#ded3ba' }));
    defs.appendChild(grad);
    var glowGrad = svgEl('radialGradient', { id: 'windowGlow' });
    glowGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#ffd97a', 'stop-opacity': 0.5 }));
    glowGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#ffd97a', 'stop-opacity': 0 }));
    defs.appendChild(glowGrad);
    b.appendChild(defs);
    // The base: a wide drum whose top edge is a socket following the dome's
    // own circle (radius 120, same centre), so the globe sits in it.
    b.appendChild(svgEl('path', { d: 'M 0 78 L 0 12 Q 30 -40 61 -28 A 120 120 0 0 0 239 -28 Q 270 -40 300 12 L 300 78 Z', fill: 'url(#baseSnow)' }));
    // A soft shadow where the dome meets the base.
    b.appendChild(svgEl('ellipse', { cx: 150, cy: 14, rx: 124, ry: 6, fill: 'rgba(0,0,0,0.12)' }));

    // --- Back row: smaller, paler, a little faded — a village in the
    // distance behind the front row.
    [[12, 18], [85, 18], [155, 18], [230, 20], [285, 16]].forEach(function (t) {
      var tr = villageTree(t[0], 60, t[1]);
      tr.setAttribute('opacity', '0.7');
      b.appendChild(tr);
    });
    [[78, '#e8d5e8'], [148, '#d5e0c8'], [214, '#f2e2b8']].forEach(function (h) {
      var hs = villageHouse(0, 0, 36, 40, h[1]);
      hs.setAttribute('transform', 'translate(' + h[0] + ',31) scale(0.72)');
      hs.setAttribute('opacity', '0.7');
      b.appendChild(hs);
    });

    // --- Front row: the houses and trees, with soft blue shadows at their
    // feet so they stand on the snow instead of floating on it.
    var frontHouses = [
      { x: 34, y: 34, w: 36, h: 40, color: '#f2b8b8' },
      { x: 100, y: 30, w: 40, h: 44, color: '#7fb3d5' },
      { x: 172, y: 34, w: 36, h: 40, color: '#f0a868' }
    ];
    var frontTrees = [[14, 26], [80, 22], [152, 26], [218, 22], [246, 28], [276, 24]];
    frontHouses.forEach(function (hs) {
      b.appendChild(svgEl('ellipse', { cx: hs.x + hs.w / 2, cy: 74, rx: hs.w / 2 + 5, ry: 3, fill: '#b8c8e0', opacity: 0.45 }));
    });
    frontTrees.forEach(function (t) {
      b.appendChild(svgEl('ellipse', { cx: t[0], cy: 74, rx: 10, ry: 2.5, fill: '#b8c8e0', opacity: 0.45 }));
    });
    frontTrees.forEach(function (t) { b.appendChild(villageTree(t[0], 74, t[1])); });
    frontHouses.forEach(function (hs) { b.appendChild(villageHouse(hs.x, hs.y, hs.w, hs.h, hs.color)); });

    // Snow caps on the front roofs and tree tops, and wreaths on the doors.
    frontHouses.forEach(function (hs) {
      var roofH = Math.round(hs.h * 0.35);
      b.appendChild(svgEl('ellipse', { cx: hs.x + hs.w / 2, cy: hs.y - roofH + 1, rx: 6, ry: 3, fill: '#ffffff', opacity: 0.95 }));
      var wx = hs.x + hs.w / 2, wy = hs.y + hs.h - 8;
      b.appendChild(svgEl('circle', { cx: wx, cy: wy, r: 3.5, fill: '#228b45' }));
      b.appendChild(svgEl('circle', { cx: wx, cy: wy, r: 1.5, fill: '#6b4423' }));
      [[-2, -1], [2, -1], [0, 2]].forEach(function (p) {
        b.appendChild(svgEl('circle', { cx: wx + p[0], cy: wy + p[1], r: 0.8, fill: '#c0392b' }));
      });
    });
    frontTrees.forEach(function (t) {
      b.appendChild(svgEl('circle', { cx: t[0], cy: 74 - t[1], r: 2, fill: '#ffffff', opacity: 0.95 }));
    });

    // --- Snowdrifts piled in front of the houses' feet.
    [[50, 45, 7], [130, 50, 8], [215, 48, 7], [280, 28, 6]].forEach(function (d) {
      b.appendChild(svgEl('ellipse', { cx: d[0], cy: 77, rx: d[1], ry: d[2], fill: '#ffffff', opacity: 0.9 }));
    });

    // --- Warm light spilling from the windows onto the snow.
    frontHouses.forEach(function (hs) {
      b.appendChild(svgEl('ellipse', { cx: hs.x + hs.w / 2, cy: 75, rx: 18, ry: 5, fill: 'url(#windowGlow)' }));
    });

    // --- Footprints winding up to the blue house's door.
    for (var fi = 0; fi < 8; fi++) {
      var fx = 110 + fi * 1.5 + (fi % 2 ? 3 : -3);
      var fy = 78 - fi * 1.6;
      b.appendChild(svgEl('circle', { cx: fx, cy: fy, r: 1.2, fill: '#a8b8d0', opacity: 0.6 }));
    }

    // --- A string of tiny coloured lights draped across the top of the
    // village, just under the dome.
    var lightColors = ['#ff3b30', '#f59e0b', '#16a34a', '#2563eb', '#f97316'];
    var swagPath = 'M 6 16';
    for (var si = 0; si < 3; si++) {
      var x0 = 6 + si * 96;
      swagPath += ' Q ' + (x0 + 48) + ' 28 ' + (x0 + 96) + ' 16';
    }
    b.appendChild(svgEl('path', { d: swagPath, fill: 'none', stroke: '#6b4423', 'stroke-width': 0.75 }));
    for (var si2 = 0; si2 < 3; si2++) {
      addSwagBulbs(6 + si2 * 96, si2);
    }

    // One swag's worth of bulbs, hung on the string by the quadratic
    // formula. A separate function (not a closure inside the loop) so the
    // loop's variables arrive as plain parameters.
    function addSwagBulbs(sx0, si2) {
      [0.2, 0.4, 0.5, 0.6, 0.8].forEach(function (t, bi) {
        var bx = (1 - t) * (1 - t) * sx0 + 2 * (1 - t) * t * (sx0 + 48) + t * t * (sx0 + 96);
        var by = (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * 28 + t * t * 16;
        var col = lightColors[(si2 * 5 + bi) % lightColors.length];
        b.appendChild(svgEl('circle', { cx: bx, cy: by + 4, r: 3.5, fill: col, opacity: 0.3 }));
        b.appendChild(svgEl('circle', { cx: bx, cy: by + 4, r: 2.2, fill: col }));
      });
    }

    // --- Sparkle on the snow.
    for (var spi = 0; spi < 14; spi++) {
      var sp = svgEl('circle', {
        cx: (4 + Math.random() * 292).toFixed(1),
        cy: (60 + Math.random() * 16).toFixed(1),
        r: (0.8 + Math.random() * 0.7).toFixed(1),
        fill: '#ffffff', 'class': 'base-sparkle'
      });
      sp.style.animationDelay = (Math.random() * 2.5).toFixed(2) + 's';
      sp.style.animationDuration = (2 + Math.random() * 2).toFixed(2) + 's';
      b.appendChild(sp);
    }
    return b;
  }

  // One tiny pastel house: snowy roof, lit windows, door, chimney.
  function villageHouse(x, y, w, h, color) {
    var g = svgEl('g', {});
    var roofH = Math.round(h * 0.35);
    g.appendChild(svgEl('polygon', { points: (x - 3) + ',' + (y + 2) + ' ' + (x + w / 2) + ',' + (y - roofH) + ' ' + (x + w + 3) + ',' + (y + 2), fill: '#ffffff', stroke: '#e8e0d2', 'stroke-width': 1 }));
    g.appendChild(svgEl('rect', { x: x, y: y, width: w, height: h, fill: color }));
    g.appendChild(svgEl('rect', { x: x + w / 2 - 4, y: y + h - 14, width: 8, height: 14, fill: '#6b4423' }));
    g.appendChild(svgEl('rect', { x: x + 5, y: y + 8, width: 7, height: 8, fill: '#ffd97a', stroke: '#ffffff', 'stroke-width': 0.75 }));
    g.appendChild(svgEl('rect', { x: x + w - 12, y: y + 8, width: 7, height: 8, fill: '#ffd97a', stroke: '#ffffff', 'stroke-width': 0.75 }));
    g.appendChild(svgEl('rect', { x: x + w - 12, y: y - roofH + 4, width: 6, height: 10, fill: '#b08968' }));
    return g;
  }

  // One flocked bottle-brush tree, gold-tan like the photo.
  function villageTree(x, y, h) {
    var g = svgEl('g', {});
    var w = Math.round(h * 0.55);
    g.appendChild(svgEl('polygon', { points: x + ',' + (y - h) + ' ' + (x - w / 2) + ',' + (y - h * 0.45) + ' ' + (x + w / 2) + ',' + (y - h * 0.45), fill: '#d9b878' }));
    g.appendChild(svgEl('polygon', { points: x + ',' + (y - h * 0.6) + ' ' + (x - w * 0.62) + ',' + (y - h * 0.08) + ' ' + (x + w * 0.62) + ',' + (y - h * 0.08), fill: '#c9a86a' }));
    g.appendChild(svgEl('rect', { x: x - 2, y: y - 4, width: 4, height: 5, fill: '#6b4423' }));
    [[-3, -0.7], [3, -0.55], [0, -0.35], [-4, -0.2], [4, -0.3]].forEach(function (p) {
      g.appendChild(svgEl('circle', { cx: x + p[0], cy: y + p[1] * h, r: 1.1, fill: '#ffffff', opacity: 0.9 }));
    });
    return g;
  }

  // --- Snow globe, shaped like the photo: a round glass dome on a wide
  // snowy village base, with the nighttime scene back inside the dome.
  var scene = document.createElement('div');
  scene.className = 'scene';
  var dome = document.createElement('div');
  dome.className = 'dome';
  dome.title = 'Click to shake the snow globe — double-click to flip it';
  var moon = document.createElement('div');
  moon.className = 'moon';
  dome.appendChild(moon);
  var skyStars = document.createElement('div');
  skyStars.className = 'sky-stars';
  for (var si = 0; si < 12; si++) {
    var ss = document.createElement('span');
    ss.className = 'sky-star';
    var sz = (1 + Math.random() * 1.5).toFixed(1);
    ss.style.width = sz + 'px';
    ss.style.height = sz + 'px';
    ss.style.left = (4 + Math.random() * 92).toFixed(1) + '%';
    ss.style.top = (3 + Math.random() * 55).toFixed(1) + '%';
    ss.style.animationDelay = (Math.random() * 2.5).toFixed(2) + 's';
    skyStars.appendChild(ss);
  }
  dome.appendChild(skyStars);
  // Glitter suspended in the water, scattered through the whole dome.
  var glitter = document.createElement('div');
  glitter.className = 'glitter';
  for (var gi = 0; gi < 18; gi++) {
    var gd = document.createElement('span');
    gd.className = 'glitter-dot';
    var gz = (1 + Math.random() * 1.5).toFixed(1);
    gd.style.width = gz + 'px';
    gd.style.height = gz + 'px';
    gd.style.left = (5 + Math.random() * 90).toFixed(1) + '%';
    gd.style.top = (5 + Math.random() * 90).toFixed(1) + '%';
    gd.style.animationDelay = (Math.random() * 2.5).toFixed(2) + 's';
    gd.style.animationDuration = (2 + Math.random() * 2).toFixed(2) + 's';
    glitter.appendChild(gd);
  }
  dome.appendChild(glitter);
  // The white snow floor the tree stands on, clipped to the dome's circle.
  var ground = document.createElement('div');
  ground.className = 'snow-ground';
  dome.appendChild(ground);
  // --- Build the tree (flat design, 160x200 viewBox) ---
  var treeWrap = document.createElement('div');
  treeWrap.className = 'tree-wrap';

  var svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 160 200');
  svg.setAttribute('aria-label', 'Christmas tree');

  // Nighttime backdrop inside the globe: a soft green glow behind the tree
  // and a few faint stars, above the snowy mound it stands on.
  var defs = svgEl('defs', {});
  var glowGrad = svgEl('radialGradient', { id: 'treeGlow', cx: '50%', cy: '50%', r: '50%' });
  glowGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#2d6a4f', 'stop-opacity': 0.5 }));
  glowGrad.appendChild(svgEl('stop', { offset: '60%', 'stop-color': '#1b4332', 'stop-opacity': 0.22 }));
  glowGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#1b4332', 'stop-opacity': 0 }));
  defs.appendChild(glowGrad);
  svg.appendChild(defs);
  svg.appendChild(svgEl('circle', { cx: 80, cy: 110, r: 95, fill: 'url(#treeGlow)' }));
  [[20, 50], [140, 44], [24, 120], [146, 130], [128, 66]].forEach(function (p, i) {
    var st = svgEl('circle', { cx: p[0], cy: p[1], r: 1.3, fill: '#ffffff', opacity: 0.85, 'class': 'bg-star' });
    st.style.animationDelay = (i * 0.5).toFixed(2) + 's';
    svg.appendChild(st);
  });
  svg.appendChild(svgEl('ellipse', { cx: 80, cy: 192, rx: 78, ry: 13, fill: '#f7f1e4', opacity: 0.95 }));
  // Trunk.
  svg.appendChild(svgEl('rect', { x: 72, y: 158, width: 16, height: 24, rx: 3, fill: '#8a5a2b' }));
  // Three tiers, drawn bottom to top so each upper tier overlaps the one below.
  svg.appendChild(svgEl('polygon', { points: '80,92 30,160 130,160', fill: '#1b6b3a', stroke: '#1b6b3a', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  svg.appendChild(svgEl('polygon', { points: '80,58 42,118 118,118', fill: '#228b45', stroke: '#228b45', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  svg.appendChild(svgEl('polygon', { points: '80,28 52,78 108,78', fill: '#2da85a', stroke: '#2da85a', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  // Snow resting on the branches.
  SNOW_DOTS.forEach(function (p) {
    svg.appendChild(svgEl('circle', { cx: p[0], cy: p[1], r: 2, fill: '#ffffff', opacity: 0.85 }));
  });
  // The lights — ornaments whose fill changes with the light mode.
  var ornaments = [];
  ORNAMENTS.forEach(function (pos, i) {
    var c = svgEl('circle', { cx: pos[0], cy: pos[1], r: 4.5, 'class': 'orn' });
    c.style.animationDelay = (i * 0.18).toFixed(2) + 's';
    svg.appendChild(c);
    ornaments.push(c);
  });
  // Gold star on top.
  var starGroup = svgEl('g', { transform: 'translate(0,4)' });
  starGroup.appendChild(svgEl('polygon', {
    points: '80,0 83.3,9.5 93.3,9.7 85.3,15.7 88.2,25.3 80,19.6 71.8,25.3 74.7,15.7 66.7,9.7 76.7,9.5',
    fill: '#facc15', 'class': 'star'
  }));
  svg.appendChild(starGroup);
  // A little house and a flocked tree in front of the big tree, like the
  // village inside the globe in the photo.
  svg.appendChild(villageHouse(6, 152, 36, 40, '#f5e6e6'));
  svg.appendChild(villageTree(129, 192, 30));

  treeWrap.appendChild(svg);

  var sparkles = document.createElement('div');
  sparkles.className = 'sparkles';
  treeWrap.appendChild(sparkles);
  dome.appendChild(treeWrap);
  var flurry = document.createElement('div');
  flurry.className = 'flurry';
  dome.appendChild(flurry);
  // The glass highlight sits on top of everything inside the dome.
  var glass = document.createElement('div');
  glass.className = 'glass';
  dome.appendChild(glass);
  scene.appendChild(dome);
  scene.appendChild(buildVillageBase());
  shadow.appendChild(scene);

  // --- Fact card (joy message + random fact + current light mode) ---
  var card = document.createElement('div');
  card.className = 'fact-card';
  card.title = 'Click to hide';
  var joyEl = document.createElement('div');
  joyEl.className = 'joy';
  var factEl = document.createElement('div');
  var modeEl = document.createElement('div');
  modeEl.className = 'mode';
  card.appendChild(joyEl);
  card.appendChild(factEl);
  card.appendChild(modeEl);
  shadow.appendChild(card);

  function applyLights() {
    var m = LIGHT_MODES[modeIndex];
    svg.classList.toggle('chase', m.kind === 'chase');
    ornaments.forEach(function (c, i) {
      if (m.kind === 'chase') {
        c.style.filter = 'drop-shadow(0 0 4px rgba(255,255,255,0.7))';
      } else {
        var color = m.colors[i % m.colors.length];
        c.setAttribute('fill', color);
        c.style.filter = 'drop-shadow(0 0 4px ' + color + ')';
      }
    });
  }

  function burst() {
    for (var i = 0; i < 12; i++) {
      var s = document.createElement('span');
      s.className = 'spark';
      s.textContent = '\u2726';
      s.style.left = (10 + Math.random() * 80).toFixed(1) + '%';
      s.style.bottom = (20 + Math.random() * 60).toFixed(1) + '%';
      s.style.fontSize = (10 + Math.random() * 8).toFixed(0) + 'px';
      s.style.color = Math.random() < 0.5 ? '#ffd700' : '#ffffff';
      s.style.animationDuration = (0.9 + Math.random() * 0.6).toFixed(2) + 's';
      s.addEventListener('animationend', function () { this.remove(); });
      sparkles.appendChild(s);
    }
  }

  // Gentle snowfall around the tree itself, so the snowflake effect is
  // visible right where the tree is, whatever the page behind it looks like.
  function spawnFlurryFlake(force) {
    if (!force && flurry.childElementCount >= 14) return;
    var f = document.createElement('span');
    f.className = 'flurry-flake';
    f.textContent = '\u2744';
    f.style.left = (Math.random() * 100).toFixed(1) + '%';
    f.style.fontSize = (9 + Math.random() * 6).toFixed(0) + 'px';
    f.style.top = (force ? Math.round(Math.random() * 180) : -12) + 'px';
    f.style.setProperty('--drift', Math.round(Math.random() * 30 - 15) + 'px');
    f.style.animationDuration = (3.5 + Math.random() * 2).toFixed(2) + 's';
    f.addEventListener('animationend', function () { this.remove(); });
    flurry.appendChild(f);
  }

  function pickFact() {
    var i;
    do { i = Math.floor(Math.random() * FACTS.length); } while (i === lastFact);
    lastFact = i;
    return FACTS[i];
  }

  function showCard() {
    joyEl.textContent = JOY[Math.floor(Math.random() * JOY.length)];
    factEl.textContent = pickFact();
    modeEl.textContent = 'Lights: ' + LIGHT_MODES[modeIndex].name + ' — click the tree again to change them.';
    card.classList.add('show');
    if (cardTimer) clearTimeout(cardTimer);
    cardTimer = setTimeout(hideCard, 9000);
  }

  function hideCard() {
    card.classList.remove('show');
    if (cardTimer) { clearTimeout(cardTimer); cardTimer = null; }
  }

  // Shake the whole globe — a quick wobble, like shaking a real snow globe.
  function shakeGlobe() {
    scene.classList.remove('shake');
    scene.classList.remove('flip');
    void scene.offsetWidth; // reflow so the shake retriggers
    scene.classList.add('shake');
  }

  // A little flip — one full twirl of the globe.
  function flipGlobe() {
    scene.classList.remove('flip');
    scene.classList.remove('shake');
    void scene.offsetWidth;
    scene.classList.add('flip');
    snowBurst(12);
  }

  // A burst of snow all at once, like shaking a real snow globe.
  function snowBurst(n) {
    for (var i = 0; i < n; i++) spawnFlurryFlake(true);
  }

  function onGlobeClick() {
    // Every click does it all: the globe shakes, the snow stirs, the lights
    // change, a new fact appears, and the tree wiggles with sparkles.
    shakeGlobe();
    snowBurst(10);
    modeIndex = (modeIndex + 1) % LIGHT_MODES.length;
    saveMode(modeIndex);
    applyLights();
    showCard();
    treeWrap.classList.remove('wiggle');
    void treeWrap.offsetWidth; // reflow so the wiggle retriggers
    treeWrap.classList.add('wiggle');
    burst();
  }

  // A single click waits 250ms so a double-click can claim it for the flip.
  var clickTimer = null;
  dome.addEventListener('click', function () {
    if (clickTimer) return; // second click of a double-click — dblclick takes it
    clickTimer = setTimeout(function () {
      clickTimer = null;
      onGlobeClick();
    }, 250);
  });
  dome.addEventListener('dblclick', function () {
    if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
    flipGlobe();
  });
  card.addEventListener('click', hideCard);

  setInterval(spawnFlurryFlake, 450);
  applyLights();
})();
