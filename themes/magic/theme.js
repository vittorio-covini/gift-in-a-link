/**
 * Theme: magic
 *
 * OPENING  Light leaves the box, then a short night journey made of real
 *          photographs: the train, the castle, its gate, the great hall.
 * REVEAL   A parchment unrolls in the hall and the gift text writes itself.
 *
 * All motion follows one clock that only advances while the tab is visible,
 * so the sequence can be paused, or skipped by tapping. Photographs: see
 * CREDITS.md. Fonts: SIL OFL, see fonts/.
 *
 * OPTIONS  trailerId: YouTube video shown under the gift text ('' = none).
 *          Nothing is requested from YouTube before the gift is revealed.
 */
(function () {
  'use strict';

  var Kit = window.GiftKit;
  var TAU = Math.PI * 2;
  var NIGHT = '#060a16';

  /* Seconds on the theme clock, which starts ~0.8 s after the opening tap. */
  var T = {
    skippable: 0.6,
    dark: 0.9,
    reveal: 11.2,
    write: 12.2,
    end: 14.6
  };
  var UNROLL_TIME = 1.05;
  var MAX_SPARKS = 150;

  /* The journey. Each shot fades in over the previous one; `from`/`to` are
     the camera scale, `at` the point it moves towards (fractions of the
     photo), which also stays in frame on wide screens. */
  var SHOTS = [
    { photo: 'train', start: 1.1, fade: 0.9, from: 1.02, to: 1.13, at: [0.43, 0.74] },
    { photo: 'castle', start: 4.0, fade: 1.1, from: 1.12, to: 1.02, at: [0.5, 0.5] },
    { photo: 'gate', start: 6.5, fade: 1.1, from: 1.02, to: 1.3, at: [0.5, 0.83] },
    { photo: 'hall', start: 8.9, fade: 1.2, from: 1.0, to: 1.12, at: [0.42, 0.6], length: 16 }
  ];
  var SHOT_TIME = 4;

  /* Loaded with the theme, so the text never flashes in another font. */
  var base = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'themes/magic/';
  if (window.FontFace && document.fonts) {
    [['Magic Serif', 'im-fell-english-latin'], ['Magic Script', 'italianno-latin']].forEach(function (font) {
      var face = new FontFace(font[0], 'url("' + base + 'fonts/' + font[1] + '.woff2") format("woff2")');
      document.fonts.add(face);
      face.load().catch(function () {}); // system fonts take over
    });
  }

  /* Fetched and decoded during the intro, so no shot ever pops in. */
  SHOTS.forEach(function (shot) {
    shot.image = new Image();
    shot.image.alt = '';
    shot.image.draggable = false;
    shot.image.src = base + 'photos/' + shot.photo + '.webp';
    shot.image.style.objectPosition = shot.image.style.transformOrigin = shot.at[0] * 100 + '% ' + shot.at[1] * 100 + '%';
    if (shot.image.decode) shot.image.decode().catch(function () {}); // the night colour stays behind
  });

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
      ember: glowSprite(48, [[0, '#d98a10'], [0.2, '#e99a18'], [0.45, 'rgba(240,160,40,.45)'], [1, 'rgba(240,150,30,0)']])
    };
    return sprites;
  }

  /* ---------------------------------------------------------------------
   * The journey: photographs under one slow camera
   * ------------------------------------------------------------------- */
  function buildScene(root) {
    var scene = make('div', 'mg-layer mg-scene', root);
    scene.setAttribute('aria-hidden', 'true');
    SHOTS.forEach(function (shot) {
      shot.node = make('div', 'mg-layer mg-shot', scene);
      shot.node.appendChild(shot.image);
    });
    scene.veil = make('div', 'mg-layer mg-veil', scene);
    return scene;
  }

  function drawScene(run) {
    run.scene.veil.style.opacity = smooth(progress(run.t, T.reveal - 0.4, 1.8)).toFixed(3);
    for (var i = 0; i < SHOTS.length; i++) {
      var shot = SHOTS[i];
      var next = SHOTS[i + 1];
      // Only the shots on screen are kept alive: the others cost nothing.
      var on = run.t >= shot.start && (!next || run.t < next.start + next.fade);
      if (on !== shot.on) {
        shot.on = on;
        shot.node.style.display = on ? 'block' : 'none';
      }
      if (!on) continue;
      var p = progress(run.t, shot.start, shot.length || SHOT_TIME);
      var scale = shot.from + (shot.to - shot.from) * (shot.length ? easeOut(p) : p);
      shot.node.style.opacity = smooth(progress(run.t, shot.start, shot.fade)).toFixed(3);
      shot.image.style.transform = 'scale(' + scale.toFixed(4) + ')';
    }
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
      letters.push(make('hr', 'mg-divider', body));
      writeText('p', 'mg-message', gift.message, body, letters);
    }

    var top = make('div', 'mg-roll mg-roll--top', scroll);
    var bottom = make('div', 'mg-roll mg-roll--bottom', scroll);
    var trailer = buildTrailer(run, content);
    var actions = make('div', 'mg-actions', content);
    actions.appendChild(run.ctx.replayButton);
    if (gift.creditsLink) {
      var credits = make('a', 'mg-link mg-credits', actions);
      credits.href = 'credits.html';
      credits.target = '_blank';
      credits.rel = 'noopener';
      credits.textContent = gift.creditsLink;
    }

    run.sheet = {
      scroll: scroll, win: win, paper: paper, texture: texture, body: body,
      top: top, bottom: bottom, actions: actions, trailer: trailer, letters: letters, written: 0, open: false
    };
    measureParchment(run);
  }

  /** The frame is laid out with the parchment but stays empty: loadTrailer()
      adds the player once the text is written. Removing it stops the video. */
  function buildTrailer(run, content) {
    var id = run.ctx.options.trailerId;
    if (!/^[\w-]{6,20}$/.test(id || '')) return null;
    var gift = run.ctx.gift;
    var section = make('section', 'mg-trailer', content);
    if (gift.trailerTitle) make('h3', 'mg-trailer-title', section).textContent = gift.trailerTitle;
    section.frame = make('div', 'mg-frame', section);
    if (gift.trailerFallback) {
      var link = make('a', 'mg-link', section);
      link.href = 'https://www.youtube.com/watch?v=' + id;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = gift.trailerFallback;
    }
    return section;
  }

  function loadTrailer(run) {
    var trailer = run.sheet.trailer;
    if (!trailer || trailer.loaded) return;
    trailer.loaded = true;
    var player = document.createElement('iframe');
    player.title = run.ctx.gift.trailerTitle || 'Trailer';
    player.allow = 'encrypted-media; picture-in-picture; fullscreen';
    player.setAttribute('allowfullscreen', '');
    player.setAttribute('playsinline', '');
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    // No autoplay: the player waits for a tap, then plays inside the page.
    player.src = 'https://www.youtube-nocookie.com/embed/' + run.ctx.options.trailerId + '?playsinline=1&rel=0';
    trailer.frame.appendChild(player);
  }

  function measureParchment(run) {
    var sheet = run.sheet;
    sheet.height = sheet.paper.offsetHeight;
    paintParchment(sheet.texture, sheet.paper.offsetWidth, sheet.height);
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
    if (run.t >= T.end) {
      sheet.actions.classList.add('mg-on');
      if (sheet.trailer) sheet.trailer.classList.add('mg-on');
      loadTrailer(run);
    }
    if (run.t >= T.end + 0.5) {
      run.root.classList.add('mg-armed');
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
    run.front = ctx.createCanvas(ctx.root);
    run.front.canvas.classList.add('mg-front');
    run.cleanups.push(run.front.destroy);

    run.listen(window, 'resize', function () {
      if (run.sheet) measureParchment(run);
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
      drawScene(run);
      if (run.sparks.length || !run.clean) {
        run.front.ctx.clearRect(0, 0, run.front.width, run.front.height);
      }
      drawLight(run, dt);
      drawParchment(run);
      drawSparks(run, dt);
      run.clean = !run.sparks.length;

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
        emit(run, x + rand(-4, 4), y + rand(-4, 4), rand(-55, 55), rand(-75, 25), rand(0.5, 1.2), rand(8, 20), onPaper(y) ? 'ember' : 'spark');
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
        // The same place, already still: no journey, no moving sparks.
        run.t = T.end + 1;
        setSurroundings(run);
        drawScene(run);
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
      SHOTS.forEach(function (shot) { shot.on = null; });
      current.cleanups.forEach(function (cleanup) { cleanup(); });
      if (current.restore) current.restore();
      current = null;
    }
  });
})();
