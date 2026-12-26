/**
 * Theme: magic
 *
 * OPENING  Golden light leaves the box, the screen darkens into a starry sky
 *          seen from an ancient hall, a wand draws a trail and casts a spell,
 *          floating candles light up.
 * REVEAL   A parchment unrolls and the gift text writes itself. Afterwards
 *          the finger leaves golden sparks.
 *
 * All motion follows one clock that only advances while the tab is visible,
 * so the sequence can be paused, or skipped by tapping. Artwork is original
 * and drawn in code. Fonts: SIL OFL, see fonts/. No options.
 */
(function () {
  'use strict';

  var Kit = window.GiftKit;
  var TAU = Math.PI * 2;
  var NIGHT = '#070b1f';

  /* Seconds on the theme clock, which starts ~0.8 s after the opening tap. */
  var T = {
    skippable: 0.6,
    dark: 1.55,
    wand: 2.45,
    cast: 4.35,
    burst: 4.55,
    candles: 4.7,
    reveal: 5.35,
    write: 6.35,
    end: 8.75
  };
  var DARK_TIME = 1;
  var UNROLL_TIME = 1.05;
  var MAX_SPARKS = 150;

  /* Loaded with the theme, so the text never flashes in another font. */
  var base = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'themes/magic/';
  if (window.FontFace && document.fonts) {
    [['Magic Serif', 'im-fell-english-latin'], ['Magic Script', 'italianno-latin']].forEach(function (font) {
      var face = new FontFace(font[0], 'url("' + base + 'fonts/' + font[1] + '.woff2") format("woff2")');
      document.fonts.add(face);
      face.load().catch(function () {}); // system fonts take over
    });
  }

  /* ---------------------------------------------------------------------
   * Small helpers
   * ------------------------------------------------------------------- */
  function make(tag, className, parent) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (parent) parent.appendChild(node);
    return node;
  }

  function rand(min, max) { return min + Math.random() * (max - min); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function progress(t, start, duration) { return clamp01((t - start) / duration); }
  function smooth(p) { return p * p * (3 - 2 * p); }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }

  /** Repeatable random numbers: the scenery looks the same every time. */
  function seeded(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }

  function sprite(width, height, draw) {
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    return canvas;
  }

  function glowSprite(size, stops) {
    return sprite(size, size, function (c) {
      var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
    });
  }

  /* ---------------------------------------------------------------------
   * Sprites, drawn once when the box opens
   * ------------------------------------------------------------------- */
  var sprites = null;

  function getSprites() {
    if (sprites) return sprites;
    sprites = {
      spark: glowSprite(48, [[0, '#fffdf0'], [0.14, '#ffe9a0'], [0.32, 'rgba(255,184,50,.75)'], [0.6, 'rgba(240,140,20,.2)'], [1, 'rgba(240,140,20,0)']]),
      // Solid gold, for light backgrounds where a white core would vanish
      ember: glowSprite(48, [[0, '#d98a10'], [0.2, '#e99a18'], [0.45, 'rgba(240,160,40,.45)'], [1, 'rgba(240,150,30,0)']]),
      star: sprite(64, 64, function (c) {
        c.translate(32, 32);
        var g = c.createRadialGradient(0, 0, 0, 0, 0, 31);
        g.addColorStop(0, '#fffdf0');
        g.addColorStop(0.35, '#ffd766');
        g.addColorStop(1, 'rgba(245,160,30,0)');
        c.fillStyle = g;
        c.beginPath();
        for (var i = 0; i < 8; i++) {
          var r = i % 2 ? 4.5 : 31;
          c.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r);
        }
        c.fill();
      }),
      flash: glowSprite(256, [[0, 'rgba(255,253,240,1)'], [0.18, 'rgba(255,232,160,.9)'], [0.5, 'rgba(255,180,70,.3)'], [1, 'rgba(255,160,40,0)']]),
      halo: glowSprite(200, [[0, 'rgba(255,205,110,.6)'], [0.25, 'rgba(255,176,72,.26)'], [1, 'rgba(255,150,50,0)']]),
      flame: sprite(48, 96, function (c) {
        function drop(w, top, color) {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(24, top);
          c.bezierCurveTo(24 + w * 0.5, top + (92 - top) * 0.45, 24 + w, 74, 24 + w * 0.55, 87);
          c.quadraticCurveTo(24, 97, 24 - w * 0.55, 87);
          c.bezierCurveTo(24 - w, 74, 24 - w * 0.5, top + (92 - top) * 0.45, 24, top);
          c.fill();
        }
        drop(19, 3, 'rgba(255,150,40,.85)');
        drop(14, 22, '#ffd05c');
        drop(8, 46, '#fffbe0');
      }),
      candle: sprite(44, 210, function (c) {
        var body = c.createLinearGradient(5, 0, 39, 0);
        body.addColorStop(0, '#a98a60');
        body.addColorStop(0.35, '#f7e7c4');
        body.addColorStop(0.65, '#e6cd9d');
        body.addColorStop(1, '#8a6a44');
        c.fillStyle = body;
        c.beginPath();
        c.moveTo(6, 16);
        c.quadraticCurveTo(22, 4, 38, 16);
        c.lineTo(38, 192);
        c.quadraticCurveTo(22, 206, 6, 192);
        c.fill();
        // Wax drips
        c.fillStyle = '#fbeed0';
        [[8, 52], [15, 30], [30, 70], [36, 38]].forEach(function (d) {
          c.beginPath();
          c.moveTo(d[0] - 4, 13);
          c.lineTo(d[0] + 4, 13);
          c.lineTo(d[0] + 3, d[1]);
          c.arc(d[0], d[1], 3.4, 0, Math.PI);
          c.fill();
        });
        // Glow of the flame on top, night below
        var shade = c.createLinearGradient(0, 0, 0, 210);
        shade.addColorStop(0, 'rgba(255,190,80,.55)');
        shade.addColorStop(0.25, 'rgba(255,170,70,.1)');
        shade.addColorStop(1, 'rgba(20,16,50,.72)');
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = shade;
        c.fillRect(0, 0, 44, 210);
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = '#3a2414';
        c.fillRect(20.5, 0, 3, 13);
      })
    };
    return sprites;
  }

  /* ---------------------------------------------------------------------
   * Scenery: painted once, then only composited
   * ------------------------------------------------------------------- */
  function paintStars(canvas, width, height) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var random = seeded(77);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var c = canvas.getContext('2d');
    c.scale(dpr, dpr);

    // A pale river of light across the sky
    for (var i = 0; i < 16; i++) {
      var p = i / 15;
      var x = width * (-0.05 + p * 1.1);
      var y = height * (0.42 - p * 0.36 + (random() - 0.5) * 0.06);
      var r = Math.max(width, height) * (0.09 + random() * 0.08);
      var haze = c.createRadialGradient(x, y, 0, x, y, r);
      haze.addColorStop(0, i % 3 ? 'rgba(120,140,230,.13)' : 'rgba(170,120,200,.12)');
      haze.addColorStop(1, 'rgba(120,140,230,0)');
      c.fillStyle = haze;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    var count = Math.min(420, Math.round(width * height / 1400));
    for (i = 0; i < count; i++) {
      var size = 0.4 + Math.pow(random(), 4) * 1.5;
      c.globalAlpha = 0.35 + random() * 0.65;
      c.fillStyle = random() < 0.2 ? '#ffe7b8' : random() < 0.3 ? '#bcd0ff' : '#ffffff';
      c.beginPath();
      c.arc(random() * width, Math.pow(random(), 1.25) * height * 0.78, size, 0, TAU);
      c.fill();
    }
  }

  /**
   * The hall, in one-point perspective: frame(s) is the same pointed arch
   * scaled towards the vanishing point, so ribs, walls and floor line up.
   */
  function hallMarkup() {
    var VX = 200;
    var VY = 560;
    function X(side, s) { return VX + side * 232 * s; }
    function Y(v, s) { return VY - v * s; }
    var FLOOR = -270;
    var SPRING = 210;
    var APEX = 585;
    function n(v) { return v.toFixed(1); }
    function arch(s) {
      return 'M' + n(X(-1, s)) + ' ' + n(Y(FLOOR, s)) + 'V' + n(Y(SPRING, s)) +
        'C' + n(X(-1, s)) + ' ' + n(Y(430, s)) + ' ' + n(X(-0.42, s)) + ' ' + n(Y(540, s)) + ' ' + VX + ' ' + n(Y(APEX, s)) +
        'C' + n(X(0.42, s)) + ' ' + n(Y(540, s)) + ' ' + n(X(1, s)) + ' ' + n(Y(430, s)) + ' ' + n(X(1, s)) + ' ' + n(Y(SPRING, s)) +
        'V' + n(Y(FLOOR, s));
    }
    function quad(side, a, b, low, high) {
      return 'M' + n(X(side, a)) + ' ' + n(Y(low, a)) + 'L' + n(X(side, a)) + ' ' + n(Y(high, a)) +
        'L' + n(X(side, b)) + ' ' + n(Y(high, b)) + 'L' + n(X(side, b)) + ' ' + n(Y(low, b)) + 'Z';
    }
    function lancet(side, a, b, low, high) {
      var m = (a + b) / 2;
      return 'M' + n(X(side, a)) + ' ' + n(Y(low, a)) + 'L' + n(X(side, a)) + ' ' + n(Y(high - 45, a)) +
        'Q' + n(X(side, a)) + ' ' + n(Y(high - 12, a)) + ' ' + n(X(side, m)) + ' ' + n(Y(high, m)) +
        'Q' + n(X(side, b)) + ' ' + n(Y(high - 12, b)) + ' ' + n(X(side, b)) + ' ' + n(Y(high - 45, b)) +
        'L' + n(X(side, b)) + ' ' + n(Y(low, b)) + 'Z';
    }

    var frames = [1.24, 0.9, 0.65, 0.47, 0.34];
    var end = 0.27;
    var out = '<defs>' +
      '<linearGradient id="mg-wall" x1="0" x2="1"><stop offset="0" stop-color="#0c1026"/><stop offset=".38" stop-color="#2b2742"/><stop offset=".62" stop-color="#2b2742"/><stop offset="1" stop-color="#0c1026"/></linearGradient>' +
      '<linearGradient id="mg-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5a4038"/><stop offset=".35" stop-color="#231c30"/><stop offset="1" stop-color="#090b1a"/></linearGradient>' +
      '<linearGradient id="mg-pane" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5d74b8"/><stop offset="1" stop-color="#d99b4e"/></linearGradient>' +
      '<linearGradient id="mg-cloth" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4a0d1b"/><stop offset="1" stop-color="#84203a"/></linearGradient></defs>';

    // Far wall with three tall windows
    out += '<path d="' + arch(end) + 'Z" fill="#251f38"/>';
    [[-0.52, 120], [0, 230], [0.52, 120]].forEach(function (w) {
      var x = X(w[0], end);
      var top = Y(w[1] + 130, end);
      var bottom = Y(-40, end);
      out += '<path d="M' + n(x - 9) + ' ' + n(bottom) + 'V' + n(top + 16) + 'Q' + n(x - 8) + ' ' + n(top + 6) + ' ' + n(x) + ' ' + n(top) +
        'Q' + n(x + 8) + ' ' + n(top + 6) + ' ' + n(x + 9) + ' ' + n(top + 16) + 'V' + n(bottom) + 'Z" fill="url(#mg-pane)"/>' +
        '<path d="M' + n(x) + ' ' + n(top) + 'V' + n(bottom) + 'M' + n(x - 9) + ' ' + n(top + 34) + 'h18M' + n(x - 9) + ' ' + n(top + 58) + 'h18" stroke="#251f38" stroke-width="1.6"/>';
    });

    // Floor, flagstones and a bordeaux runner
    out += '<path d="M' + n(X(-1, 1.4)) + ' ' + n(Y(FLOOR, 1.4)) + 'L' + n(X(-1, end)) + ' ' + n(Y(FLOOR, end)) + 'H' + n(X(1, end)) + 'L' + n(X(1, 1.4)) + ' ' + n(Y(FLOOR, 1.4)) + 'Z" fill="url(#mg-floor)"/>';
    var lines = '';
    [0.3, 0.34, 0.39, 0.46, 0.55, 0.67, 0.82, 1.02].forEach(function (s) {
      lines += 'M' + n(X(-1, s)) + ' ' + n(Y(FLOOR, s)) + 'H' + n(X(1, s));
    });
    [-0.75, -0.5, 0.5, 0.75].forEach(function (u) {
      lines += 'M' + n(X(u, end)) + ' ' + n(Y(FLOOR, end)) + 'L' + n(X(u, 1.4)) + ' ' + n(Y(FLOOR, 1.4));
    });
    out += '<path d="' + lines + '" stroke="#0a0c1c" stroke-opacity=".6" fill="none"/>';
    out += '<path d="M' + n(X(-0.2, end)) + ' ' + n(Y(FLOOR, end)) + 'H' + n(X(0.2, end)) + 'L' + n(X(0.2, 1.4)) + ' ' + n(Y(FLOOR, 1.4)) + 'H' + n(X(-0.2, 1.4)) + 'Z" fill="#5e1427" stroke="#b98a3c" stroke-width="1.5"/>';

    // Side walls with windows and bordeaux pennants
    [-1, 1].forEach(function (side) {
      out += '<path d="' + quad(side, 1.4, end, FLOOR, SPRING + 45) + '" fill="url(#mg-wall)"/>';
      out += '<path d="M' + n(X(side, 1.4)) + ' ' + n(Y(SPRING + 45, 1.4)) + 'L' + n(X(side, end)) + ' ' + n(Y(SPRING + 45, end)) + '" stroke="#5b5272" stroke-width="3"/>';
      for (var i = 0; i < frames.length - 1; i++) {
        var a = frames[i];
        var b = frames[i + 1];
        var near = a - (a - b) * 0.26;
        var far = b + (a - b) * 0.22;
        out += '<path d="' + lancet(side, near, far, -90, 190) + '" fill="url(#mg-pane)" opacity="' + (0.5 + i * 0.12) + '" stroke="#100f22" stroke-width="2.5"/>';
        var mid = (near + far) / 2;
        out += '<path d="M' + n(X(side, mid)) + ' ' + n(Y(-90, mid)) + 'V' + n(Y(190, mid)) + '" stroke="#15142a" stroke-width="' + n(3.4 * a) + '"/>';
      }
    });

    // Stone ribs crossing the open sky, far to near
    frames.slice().reverse().forEach(function (s) {
      out += '<path d="' + arch(s) + '" fill="none" stroke="#0c0e22" stroke-width="' + n(30 * s) + '"/>' +
        '<path d="' + arch(s) + '" fill="none" stroke="#373251" stroke-width="' + n(20 * s) + '"/>' +
        '<path d="' + arch(s) + '" fill="none" stroke="#6a5c74" stroke-width="' + n(4 * s) + '"/>' +
        '<circle cx="200" cy="' + n(Y(APEX, s)) + '" r="' + n(17 * s) + '" fill="#3f3856" stroke="#a87f42" stroke-width="' + n(3 * s) + '"/>';
    });
    [-1, 1].forEach(function (side) {
      [0.75, 0.53].forEach(function (s) {
        var x = X(side, s) - side * 26 * s;
        var top = Y(250, s);
        var w = 24 * s;
        var h = 190 * s;
        out += '<path d="M' + n(x - w) + ' ' + n(top) + 'H' + n(x + w) + 'V' + n(top + h) + 'L' + n(x) + ' ' + n(top + h * 0.86) + 'L' + n(x - w) + ' ' + n(top + h) + 'Z" fill="url(#mg-cloth)" stroke="#b98a3c" stroke-width="' + n(2.4 * s) + '"/>' +
          '<path transform="translate(' + n(x) + ' ' + n(top + h * 0.4) + ') scale(' + n(s) + ')" d="M0-15 4-4 15 0 4 4 0 15-4 4-15 0-4-4Z" fill="#d3a550"/>';
      });
    });
    return out;
  }

  function buildScene(root) {
    var scene = make('div', 'mg-layer mg-scene', root);
    scene.setAttribute('aria-hidden', 'true');
    var stars = make('canvas', '', scene);
    paintStars(stars, scene.offsetWidth, scene.offsetHeight);
    var random = seeded(4242);
    for (var i = 0; i < 12; i++) {
      var star = make('span', 'mg-star', scene);
      star.style.left = (4 + random() * 92).toFixed(1) + '%';
      star.style.top = (2 + random() * 36).toFixed(1) + '%';
      star.style.animationDelay = (-random() * 3).toFixed(2) + 's';
      star.style.animationDuration = (2.2 + random() * 2).toFixed(2) + 's';
    }
    scene.insertAdjacentHTML('beforeend',
      '<svg viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" focusable="false">' + hallMarkup() + '</svg>');
    return { node: scene, stars: stars };
  }

  /** Worn parchment with uneven edges, stains and fibres. */
  function paintParchment(canvas, width, height) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var random = seeded(1301);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var c = canvas.getContext('2d');
    c.scale(dpr, dpr);

    c.beginPath();
    c.moveTo(4, 0);
    for (var x = 4; x < width; x += 40) c.lineTo(Math.min(x, width - 4), 0);
    for (var y = 0; y <= height; y += 7) c.lineTo(width - 2 - random() * 4.5 - (random() < 0.07 ? 5 : 0), y);
    for (y = height; y >= 0; y -= 7) c.lineTo(2 + random() * 4.5 + (random() < 0.07 ? 5 : 0), y);
    c.closePath();
    c.fillStyle = '#ecd6a4';
    c.fill();
    c.save();
    c.clip();

    for (var i = 0; i < 26; i++) {
      var r = 30 + random() * 90;
      var bx = random() * width;
      var by = random() * height;
      var blot = c.createRadialGradient(bx, by, 0, bx, by, r);
      var tint = random() < 0.5 ? '255,244,208' : '188,138,70';
      blot.addColorStop(0, 'rgba(' + tint + ',.24)');
      blot.addColorStop(1, 'rgba(' + tint + ',0)');
      c.fillStyle = blot;
      c.fillRect(bx - r, by - r, r * 2, r * 2);
    }
    c.lineWidth = 0.6;
    for (i = 0; i < 130; i++) {
      var fx = random() * width;
      var fy = random() * height;
      c.strokeStyle = random() < 0.5 ? 'rgba(120,78,30,.16)' : 'rgba(255,250,225,.3)';
      c.beginPath();
      c.moveTo(fx, fy);
      c.lineTo(fx + (random() - 0.5) * 26, fy + (random() - 0.5) * 5);
      c.stroke();
    }
    [[0, 0, 34, 0], [width, 0, width - 34, 0]].forEach(function (e) {
      var edge = c.createLinearGradient(e[0], e[1], e[2], e[3]);
      edge.addColorStop(0, 'rgba(96,52,14,.62)');
      edge.addColorStop(0.35, 'rgba(130,80,28,.22)');
      edge.addColorStop(1, 'rgba(130,80,28,0)');
      c.fillStyle = edge;
      c.fillRect(0, 0, width, height);
    });
    [[0, 34], [height, height - 34]].forEach(function (e) {
      var fold = c.createLinearGradient(0, e[0], 0, e[1]);
      fold.addColorStop(0, 'rgba(70,36,8,.6)');
      fold.addColorStop(1, 'rgba(70,36,8,0)');
      c.fillStyle = fold;
      c.fillRect(0, 0, width, height);
    });
    c.restore();
  }

  /* ---------------------------------------------------------------------
   * Floating candles. x and y are fractions of the screen; depth sets the
   * size, brightness and how far they drift.
   * ------------------------------------------------------------------- */
  var CANDLES = [
    [0.30, 0.13, 0.42], [0.66, 0.10, 0.45], [0.47, 0.055, 0.5], [0.83, 0.23, 0.5], [0.15, 0.25, 0.5],
    [0.13, 0.085, 0.72], [0.88, 0.075, 0.75], [0.055, 0.42, 0.7], [0.945, 0.46, 0.72],
    [0.07, 0.70, 1], [0.93, 0.73, 1.08], [0.24, 0.85, 0.62], [0.77, 0.87, 0.6]
  ];

  function drawCandles(run) {
    var s = run.back;
    var c = s.ctx;
    var art = getSprites();
    c.clearRect(0, 0, s.width, s.height);
    if (run.t < T.candles) return;
    var unit = Math.min(1.5, Math.max(0.8, s.width / 393));
    run.tiltX += (run.lookX - run.tiltX) * 0.06;
    run.tiltY += (run.lookY - run.tiltY) * 0.06;

    for (var i = 0; i < CANDLES.length; i++) {
      var depth = CANDLES[i][2];
      var grow = easeOut(progress(run.t, T.candles + ((i * 5) % CANDLES.length) * 0.07, 0.8));
      if (!grow) continue;
      var phase = i * 2.4;
      var x = CANDLES[i][0] * s.width + Math.sin(run.t * 0.5 + phase) * 5 * depth + run.tiltX * 16 * depth;
      var y = CANDLES[i][1] * s.height + Math.sin(run.t * 0.9 + phase) * 7 * depth + run.tiltY * 10 * depth + (1 - grow) * 46;
      var w = 15 * depth * unit;
      var h = 72 * depth * unit;
      var flicker = 1 + Math.sin(run.t * 11 + phase) * 0.06 + Math.sin(run.t * 17.3 + phase * 2) * 0.05;
      var lean = Math.sin(run.t * 3.1 + phase) * 0.07;
      var halo = 150 * depth * unit * (0.94 + flicker * 0.06);

      c.globalAlpha = grow * (0.5 + 0.5 * Math.min(1, depth));
      c.drawImage(art.candle, x - w / 2, y, w, h);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = grow * Math.min(1, 0.45 + depth * 0.5) * (0.35 + flicker * 0.5);
      c.drawImage(art.halo, x - halo / 2, y - 8 * depth - halo / 2, halo, halo);
      c.globalCompositeOperation = 'source-over';

      var fw = 11 * depth * unit;
      var fh = 24 * depth * unit * flicker * grow;
      c.save();
      c.translate(x, y + 2 * depth);
      c.rotate(lean);
      c.globalAlpha = grow;
      c.drawImage(art.flame, -fw / 2, -fh, fw, fh);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------------
   * Sparks: one capped pool shared by every effect
   * ------------------------------------------------------------------- */
  function emit(run, x, y, vx, vy, life, size, look) {
    if (run.sparks.length >= MAX_SPARKS) return;
    run.sparks.push({ x: x, y: y, vx: vx, vy: vy, age: 0, life: life, size: size, look: look, seed: rand(0, TAU) });
  }

  function drawSparks(run, dt) {
    var c = run.front.ctx;
    var art = getSprites();
    var list = run.sparks;
    var drag = Math.pow(0.965, dt * 60);
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.age += dt;
      if (p.age >= p.life) {
        list[i] = list[list.length - 1];
        list.pop();
        continue;
      }
      p.vx *= drag;
      p.vy = p.vy * drag + 95 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var left = 1 - p.age / p.life;
      var size = p.size * (0.4 + left * 0.6) * (1 + Math.sin(p.age * 16 + p.seed) * 0.22);
      c.globalAlpha = Math.min(1, left * 1.7);
      c.drawImage(art[p.look], p.x - size / 2, p.y - size / 2, size, size);
    }
    c.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------------
   * The wand and its spell
   * ------------------------------------------------------------------- */
  var WAND_PATH = [
    [1.18, 0.86], [0.88, 0.62], [0.52, 0.40], [0.24, 0.40], [0.20, 0.55], [0.42, 0.63],
    [0.64, 0.52], [0.62, 0.33], [0.80, 0.36], [0.80, 0.56]
  ];

  /** Catmull-Rom through WAND_PATH, p from 0 to 1. */
  function wandTip(run, p) {
    var last = WAND_PATH.length - 1;
    var f = clamp01(p) * last;
    var i = Math.min(last - 1, Math.floor(f));
    var u = f - i;
    function axis(k, size) {
      var a = WAND_PATH[Math.max(0, i - 1)][k];
      var b = WAND_PATH[i][k];
      var d = WAND_PATH[i + 1][k];
      var e = WAND_PATH[Math.min(last, i + 2)][k];
      return size * 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u);
    }
    return { x: axis(0, run.front.width), y: axis(1, run.front.height) };
  }

  function wandAt(run, t) {
    var p = progress(t, T.wand, T.cast - T.wand);
    return wandTip(run, p * 0.55 + smooth(p) * 0.45);
  }

  function drawWandShape(c, length) {
    var wood = c.createLinearGradient(0, -6, 0, 6);
    wood.addColorStop(0, '#b98350');
    wood.addColorStop(0.45, '#6f4322');
    wood.addColorStop(1, '#2c170b');
    c.fillStyle = wood;
    c.beginPath();
    c.moveTo(0, -1.3);
    c.lineTo(length * 0.7, -3.6);
    c.lineTo(length * 0.7, 3.6);
    c.lineTo(0, 1.3);
    c.fill();
    c.beginPath();
    c.moveTo(length * 0.7, -4);
    c.bezierCurveTo(length * 0.8, -8, length * 0.88, -4, length * 0.97, -6);
    c.quadraticCurveTo(length * 1.03, 0, length * 0.97, 6);
    c.bezierCurveTo(length * 0.88, 4, length * 0.8, 8, length * 0.7, 4);
    c.fill();
    c.fillStyle = '#d9ae5c';
    c.fillRect(length * 0.69, -5, 3.5, 10);
    c.fillRect(length * 0.735, -5.4, 2, 10.8);
    c.fillRect(length * 0.93, -5.4, 2.5, 10.8);
  }

  function drawWand(run, dt) {
    var t = run.t;
    if (t < T.wand || t > T.burst + 1) return;
    var c = run.front.ctx;
    var art = getSprites();
    var W = run.front.width;
    var H = run.front.height;
    var tip = wandAt(run, t);
    var gone = progress(t, T.burst + 0.15, 0.6);

    // Trail: the recent path of the tip, tapering into the past
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    var STEPS = 34;
    var now = wandAt(run, t);
    for (var i = 0; i < STEPS; i++) {
      var before = wandAt(run, t - ((i + 1) / STEPS) * 0.85);
      var fade = Math.pow(1 - i / STEPS, 1.5);
      if (before.x !== now.x || before.y !== now.y) {
        c.beginPath();
        c.moveTo(before.x, before.y);
        c.lineTo(now.x, now.y);
        c.strokeStyle = 'rgba(255,170,50,' + (0.3 * fade).toFixed(3) + ')';
        c.lineWidth = 13 * fade + 1;
        c.stroke();
        c.strokeStyle = 'rgba(255,240,190,' + (0.95 * fade).toFixed(3) + ')';
        c.lineWidth = 3.2 * fade + 0.4;
        c.stroke();
      }
      now = before;
    }

    // The spell flies from the tip to the middle of the screen
    var target = { x: W * 0.5, y: H * 0.36 };
    var fly = progress(t, T.cast, T.burst - T.cast);
    if (fly > 0 && fly < 1) {
      for (i = 0; i < 9; i++) {
        var q = Math.max(0, fly - i * 0.05);
        var size = 46 - i * 4;
        c.globalAlpha = 1 - i / 10;
        c.drawImage(art.spark, tip.x + (target.x - tip.x) * q - size / 2, tip.y + (target.y - tip.y) * q - size / 2, size, size);
      }
    }
    var flash = progress(t, T.burst, 0.75);
    if (flash > 0 && flash < 1) {
      var spread = Math.min(Math.max(W, 340), 700) * (0.35 + easeOut(flash) * 1.35);
      c.globalAlpha = Math.pow(1 - flash, 1.6);
      c.drawImage(art.flash, target.x - spread / 2, target.y - spread / 2, spread, spread);
      c.strokeStyle = '#ffe3a0';
      c.lineWidth = 5 * (1 - flash) + 0.5;
      c.beginPath();
      c.arc(target.x, target.y, spread * 0.36, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';

    if (gone < 1) {
      // A flick towards the target when casting
      var flick = Math.sin(progress(t, T.cast - 0.22, 0.5) * Math.PI) * 0.5;
      c.save();
      c.globalAlpha = 1 - gone;
      c.translate(tip.x + gone * 50, tip.y + gone * 70);
      c.rotate(0.95 + Math.sin((t - T.wand) * 3.2) * 0.16 - flick);
      drawWandShape(c, Math.min(210, W * 0.48));
      c.restore();
      c.globalAlpha = 1 - gone;
      c.drawImage(art.spark, tip.x + gone * 50 - 21, tip.y + gone * 70 - 21, 42, 42);
      c.globalAlpha = 1;
    }

    if (t < T.cast) {
      run.dust += dt * 48;
      while (run.dust > 1) {
        run.dust--;
        emit(run, tip.x, tip.y, rand(-50, 50), rand(-50, 40), rand(0.5, 1.1), rand(6, 15), Math.random() < 0.3 ? 'star' : 'spark');
      }
    }
    if (t >= T.burst && !run.exploded) {
      run.exploded = true;
      for (i = 0; i < 105; i++) {
        var angle = rand(0, TAU);
        var speed = rand(60, 640);
        emit(run, target.x, target.y, Math.cos(angle) * speed, Math.sin(angle) * speed, rand(0.8, 2), rand(8, 24), Math.random() < 0.4 ? 'star' : 'spark');
      }
    }
  }

  /* ---------------------------------------------------------------------
   * Golden light from the box
   * ------------------------------------------------------------------- */
  function drawLight(run, dt) {
    if (run.t > T.dark + 1.4) {
      if (run.light) run.light.remove();
      run.light = null;
      return;
    }
    if (!run.light) return;
    var on = easeOut(progress(run.t, 0, 0.9));
    var off = 1 - smooth(progress(run.t, T.dark + 0.35, 0.95));
    run.light.style.opacity = (on * off).toFixed(3);
    run.light.style.transform = 'scale(' + (0.35 + on * 0.65 + Math.sin(run.t * 3) * 0.015).toFixed(3) + ')';
    if (run.t < T.dark + 0.5) {
      run.dust += dt * 26;
      while (run.dust > 1) {
        run.dust--;
        emit(run, run.origin.x + rand(-60, 60), run.origin.y, rand(-45, 45), rand(-300, -110), rand(0.8, 1.6), rand(6, 14), 'ember');
      }
    }
  }

  /* ---------------------------------------------------------------------
   * Parchment
   * ------------------------------------------------------------------- */
  function writeText(tag, className, value, parent, letters) {
    if (!value) return null;
    var node = make(tag, className, parent);
    make('span', 'mg-sr', node).textContent = value;
    var visual = make('span', '', node);
    visual.setAttribute('aria-hidden', 'true');
    value.split(/\s+/).forEach(function (word, i) {
      if (i) visual.appendChild(document.createTextNode(' '));
      var group = make('span', 'mg-word', visual);
      Array.from(word).forEach(function (char) {
        var letter = make('span', 'mg-letter', group);
        letter.textContent = char;
        letters.push(letter);
      });
    });
    return node;
  }

  function buildParchment(run) {
    var gift = run.ctx.gift;
    var content = make('div', 'mg-content', run.root);
    var scroll = make('section', 'mg-scroll', content);
    scroll.setAttribute('aria-labelledby', 'mg-title');
    var win = make('div', 'mg-window', scroll);
    var paper = make('div', 'mg-paper', win);
    var texture = make('canvas', '', paper);
    texture.setAttribute('aria-hidden', 'true');
    var body = make('div', 'mg-text', paper);

    var letters = [];
    writeText('p', 'mg-eyebrow', gift.eyebrow, body, letters);
    var title = writeText('h2', 'mg-title', gift.title, body, letters);
    if (title) {
      title.id = 'mg-title';
      title.tabIndex = -1;
      title.setAttribute('data-autofocus', '');
    }
    writeText('p', 'mg-description', gift.description, body, letters);
    if (gift.message) {
      body.insertAdjacentHTML('beforeend',
        '<svg class="mg-divider" viewBox="0 0 150 22" aria-hidden="true" focusable="false">' +
        '<path d="M4 11c18-7 30 6 50 0M146 11c-18-7-30 6-50 0" fill="none" stroke="#a87a35" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M75 1 78 8 85 11 78 14 75 21 72 14 65 11 72 8Z" fill="#a8782c"/><circle cx="59" cy="11" r="1.8" fill="#6b1527"/><circle cx="91" cy="11" r="1.8" fill="#6b1527"/></svg>');
      letters.push(body.lastElementChild);
      writeText('p', 'mg-message', gift.message, body, letters);
    }

    var top = make('div', 'mg-roll mg-roll--top', scroll);
    var bottom = make('div', 'mg-roll mg-roll--bottom', scroll);
    var actions = make('div', 'mg-actions', content);
    actions.appendChild(run.ctx.replayButton);

    run.sheet = {
      scroll: scroll, win: win, paper: paper, texture: texture, body: body,
      top: top, bottom: bottom, actions: actions, letters: letters, written: 0, open: false
    };
    measureParchment(run);
  }

  function measureParchment(run) {
    var sheet = run.sheet;
    sheet.height = sheet.paper.offsetHeight;
    paintParchment(sheet.texture, sheet.paper.offsetWidth, sheet.height);
    run.root.classList.toggle('mg-scrollable', sheet.body.scrollHeight > sheet.body.clientHeight + 2);
  }

  /** The window slides down while the paper slides up inside it: the paper
      stays still and is uncovered from the top, using transforms only. */
  function drawParchment(run) {
    var sheet = run.sheet;
    if (!sheet || sheet.done) return;
    var show = progress(run.t, T.reveal, 0.25);
    var unroll = smooth(progress(run.t, T.reveal + 0.15, UNROLL_TIME));
    sheet.scroll.style.opacity = show.toFixed(3);
    if (!sheet.open) {
      var hidden = (1 - unroll) * sheet.height;
      sheet.win.style.transform = 'translateY(' + (-hidden).toFixed(2) + 'px)';
      sheet.paper.style.transform = 'translateY(' + hidden.toFixed(2) + 'px)';
      sheet.bottom.style.transform = 'translateY(' + (-hidden).toFixed(2) + 'px)';
      if (unroll >= 1) {
        sheet.open = true;
        sheet.win.style.transform = sheet.paper.style.transform = sheet.bottom.style.transform = '';
      }
    }

    var goal = Math.floor(progress(run.t, T.write, T.end - T.write - 0.3) * sheet.letters.length);
    var latest = null;
    while (sheet.written < goal) {
      latest = sheet.letters[sheet.written++];
      latest.classList.add('mg-on');
    }
    if (latest && !run.finished) {
      var r = latest.getBoundingClientRect();
      emit(run, r.right, r.top + r.height * 0.55, rand(-20, 45), rand(-45, 15), rand(0.35, 0.8), rand(7, 15), 'ember');
    }
    if (run.t >= T.end) sheet.actions.classList.add('mg-on');
    if (run.t >= T.end + 0.5) {
      sheet.actions.classList.add('mg-armed');
      sheet.done = true;
    }
  }

  /* ---------------------------------------------------------------------
   * One run of the theme, from the opening to "replay"
   * ------------------------------------------------------------------- */
  var current = null;

  function setSurroundings(run) {
    // Colours the area behind Safari's bars; undone by restore()
    var html = document.documentElement;
    var meta = document.querySelector('meta[name="theme-color"]');
    var previousBackground = html.style.backgroundColor;
    var previousColor = meta && meta.getAttribute('content');
    html.style.backgroundColor = NIGHT;
    if (meta) meta.setAttribute('content', NIGHT);
    run.root.classList.add('mg-dark');
    run.restore = function () {
      html.style.backgroundColor = previousBackground;
      if (meta) meta.setAttribute('content', previousColor);
    };
  }

  function createRun(ctx) {
    var run = {
      ctx: ctx,
      root: ctx.root,
      origin: ctx.origin,
      t: 0,
      sparks: [],
      dust: 0,
      lookX: 0, lookY: 0, tiltX: 0, tiltY: 0,
      waiting: [],
      cleanups: []
    };

    /** Resolves when the clock reaches `time`, or on skip. */
    run.until = function (time) {
      return new Promise(function (resolve) {
        if (run.t >= time) resolve();
        else run.waiting.push({ time: time, resolve: resolve });
      });
    };
    run.listen = function (target, type, handler, options) {
      target.addEventListener(type, handler, options);
      run.cleanups.push(function () { target.removeEventListener(type, handler, options); });
    };

    run.scene = buildScene(ctx.root);
    run.back = ctx.createCanvas(ctx.root);
    run.back.canvas.style.zIndex = 2;
    run.front = ctx.createCanvas(ctx.root);
    run.front.canvas.classList.add('mg-front');
    run.cleanups.push(run.back.destroy, run.front.destroy);

    run.listen(window, 'resize', function () {
      paintStars(run.scene.stars, run.scene.node.offsetWidth, run.scene.node.offsetHeight);
      if (run.sheet) measureParchment(run);
      if (ctx.reducedMotion) drawCandles(run);
    });
    return run;
  }

  function animate(run) {
    var frame = 0;
    var last = 0;

    function tick(now) {
      frame = requestAnimationFrame(tick);
      var dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      run.t += dt;

      if (run.t >= T.dark && !run.restore) setSurroundings(run);
      if (!run.lit) {
        run.scene.node.style.opacity = smooth(progress(run.t, T.dark, DARK_TIME)).toFixed(3);
        run.lit = run.t >= T.dark + DARK_TIME;
      }
      if (run.sparks.length || !run.clean) {
        run.front.ctx.clearRect(0, 0, run.front.width, run.front.height);
      }
      drawLight(run, dt);
      drawCandles(run);
      drawWand(run, dt);
      drawParchment(run);
      drawSparks(run, dt);
      run.clean = run.t > T.burst + 1 && !run.sparks.length;

      for (var i = run.waiting.length - 1; i >= 0; i--) {
        if (run.t >= run.waiting[i].time) run.waiting.splice(i, 1)[0].resolve();
      }
    }

    function start() {
      if (frame || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    run.listen(document, 'visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });
    run.cleanups.push(stop);
    start();
  }

  function skip(run) {
    if (run.t >= T.end) return;
    run.finished = true;
    run.exploded = true;
    run.sparks.length = 0;
    run.root.classList.add('mg-skipped');
    run.t = T.end;
  }

  function handleInput(run) {
    var pressed = false;
    var trail = null;
    var paper = { top: 0, bottom: 0 };

    function onPaper(y) {
      return y > paper.top && y < paper.bottom;
    }

    function sprinkle(x, y, count) {
      for (var i = 0; i < count; i++) {
        emit(run, x + rand(-4, 4), y + rand(-4, 4), rand(-55, 55), rand(-75, 25), rand(0.5, 1.2), rand(8, 20), Math.random() < 0.4 ? 'star' : onPaper(y) ? 'ember' : 'spark');
      }
    }

    // Only a press that starts on the stage can skip: never the opening tap.
    run.listen(run.root, 'pointerdown', function (event) {
      pressed = run.t >= T.skippable && run.t < T.end;
      if (run.t < T.end) return;
      trail = { x: event.clientX, y: event.clientY };
      if (run.sheet) paper = run.sheet.paper.getBoundingClientRect();
      sprinkle(trail.x, trail.y, 14);
    });
    run.listen(window, 'pointerup', function () {
      if (pressed) skip(run);
      pressed = false;
      trail = null;
    });
    run.listen(window, 'pointercancel', function () { pressed = false; trail = null; });
    run.listen(window, 'pointermove', function (event) {
      run.lookX = event.clientX / window.innerWidth * 2 - 1;
      run.lookY = event.clientY / window.innerHeight * 2 - 1;
      if (!trail) return;
      var dx = event.clientX - trail.x;
      var dy = event.clientY - trail.y;
      var distance = Math.hypot(dx, dy);
      if (distance < 5) return;
      var steps = Math.min(10, Math.ceil(distance / 9));
      for (var i = 1; i <= steps; i++) sprinkle(trail.x + dx * i / steps, trail.y + dy * i / steps, 1);
      trail = { x: event.clientX, y: event.clientY };
    });
    run.listen(document, 'keydown', function (event) {
      if (event.repeat || run.t < T.skippable || run.t >= T.end) return;
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        skip(run);
      }
    });
  }

  /* ---------------------------------------------------------------------
   * Theme hooks
   * ------------------------------------------------------------------- */
  Kit.registerTheme('magic', {
    open: function (ctx) {
      var run = current = createRun(ctx);

      if (ctx.reducedMotion) {
        // The same place, already still: no wand, flashes or moving sparks.
        run.t = T.end + 1;
        run.scene.node.style.opacity = 1;
        setSurroundings(run);
        drawCandles(run);
        return;
      }

      run.light = make('div', 'mg-light', ctx.root);
      run.light.style.left = ctx.origin.x + 'px';
      run.light.style.top = ctx.origin.y + 'px';
      handleInput(run);
      animate(run);
      return run.until(T.reveal);
    },

    reveal: function (ctx) {
      var run = current;
      buildParchment(run);
      if (ctx.reducedMotion) {
        run.root.classList.add('mg-skipped');
        drawParchment(run);
        return;
      }
      drawParchment(run);
      return run.until(T.end);
    },

    reset: function () {
      if (!current) return;
      current.cleanups.forEach(function (cleanup) { cleanup(); });
      if (current.restore) current.restore();
      current = null;
    }
  });
})();
