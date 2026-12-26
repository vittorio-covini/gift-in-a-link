/**
 * Theme: magic
 *
 * OPENING  Light leaves the box, then a short night journey made of real
 *          photographs: the train, the castle, its gate, the great hall.
 * REVEAL   A parchment is laid down in the hall and the gift text writes itself.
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
  var LAY_TIME = 1.3;
  var MAX_EMBERS = 90;

  /* The journey. Each shot fades in over the previous one. `at` is the point
     the camera moves towards (fractions of the photo); it also stays put when
     a wide screen crops the picture. Layers go from far to near: each has its
     own camera scale [from, to], which is what gives the depth. */
  var FOG = 'fog';
  var SHOTS = [
    { start: 1.0, fade: 1.0, time: 4.4, at: [0.43, 0.7415], layers: [
      { photo: 'train', scale: [1.03, 1.07] },
      { photo: FOG, top: 38, height: 40, opacity: 0.5, drift: [0, -9] },
      { photo: 'train-near', scale: [1.03, 1.17] },
      { photo: FOG, top: 66, height: 46, opacity: 0.42, drift: [-30, -48] }
    ] },
    { start: 4.0, fade: 1.2, time: 4.2, at: [0.6, 0.66], layers: [
      { photo: 'castle', scale: [1.05, 1.08] },
      { photo: 'castle-near', scale: [1.05, 1.2] },
      { photo: FOG, top: 66, height: 34, opacity: 0.6, drift: [-10, -24] }
    ] },
    { start: 6.6, fade: 1.2, time: 4, at: [0.505, 0.83], layers: [
      { photo: 'gate-back', scale: [1, 1.22] },
      { photo: 'gate-near', scale: [1.02, 1.62] },
      { photo: FOG, top: 72, height: 38, opacity: 0.4, drift: [-20, -34] }
    ] },
    { start: 9.0, fade: 1.3, time: 15, settle: true, at: [0.42, 0.6], layers: [
      { photo: 'hall', scale: [1.02, 1.13] }
    ] }
  ];
  var LAMP = SHOTS[0].at;       // the headlamp, where the light of the box ends up
  var FUNNEL = [0.44, 0.578];   // sparks of the locomotive

  /* Loaded with the theme, so the text never flashes in another font. */
  var base = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'themes/magic/';
  if (window.FontFace && document.fonts) {
    [['normal', 'im-fell-english-latin'], ['italic', 'im-fell-english-italic-latin']].forEach(function (font) {
      var face = new FontFace('Magic Serif', 'url("' + base + 'fonts/' + font[1] + '.woff2") format("woff2")', { style: font[0] });
      document.fonts.add(face);
      face.load().catch(function () {}); // system fonts take over
    });
  }

  /* Fetched and decoded during the intro, so no shot ever pops in. */
  SHOTS.forEach(function (shot) {
    shot.layers.forEach(function (layer) {
      var image = layer.image = new Image();
      image.alt = '';
      image.draggable = false;
      image.src = base + 'photos/' + layer.photo + '.webp';
      if (layer.photo === FOG) {
        image.className = 'mg-fog';
        image.style.top = layer.top + '%';
        image.style.height = layer.height + '%';
        image.style.opacity = layer.opacity;
      } else {
        image.style.objectPosition = image.style.transformOrigin = shot.at[0] * 100 + '% ' + shot.at[1] * 100 + '%';
      }
      if (image.decode) image.decode().catch(function () {}); // the night colour stays behind
    });
  });

  var sheetImage = new Image();
  sheetImage.src = base + 'photos/parchment.webp'; // cached for theme.css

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

  /* ---------------------------------------------------------------------
   * The journey: photographs under one slow camera
   * ------------------------------------------------------------------- */
  function buildScene(root) {
    var scene = make('div', 'mg-layer mg-scene', root);
    scene.setAttribute('aria-hidden', 'true');
    SHOTS.forEach(function (shot) {
      shot.node = make('div', 'mg-layer mg-shot', scene);
      shot.layers.forEach(function (layer) { shot.node.appendChild(layer.image); });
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
      var p = progress(run.t, shot.start, shot.time);
      if (shot.settle) {
        if (shot.still) continue;
        shot.still = p >= 1;
        p = easeOut(p);
      }
      shot.node.style.opacity = smooth(progress(run.t, shot.start, shot.fade)).toFixed(3);
      for (var k = 0; k < shot.layers.length; k++) {
        var layer = shot.layers[k];
        var move = layer.drift || layer.scale;
        var value = move[0] + (move[1] - move[0]) * p;
        layer.image.style.transform = layer.drift ? 'translate3d(' + value.toFixed(3) + '%,0,0)' : 'scale(' + value.toFixed(5) + ')';
      }
    }
  }

  /* ---------------------------------------------------------------------
   * Embers: thin glowing streaks that rise or fly, slow down, fall and cool
   * from pale gold to dark red. One capped pool shared by every effect.
   * ------------------------------------------------------------------- */
  var HEAT = ['110,34,12', '196,74,20', '244,140,46', '255,206,128', '255,240,208'];

  function emit(run, x, y, vx, vy, life) {
    if (run.embers.length >= MAX_EMBERS) return;
    var mass = Math.pow(Math.random(), 2.2); // many specks, few larger ones
    run.embers.push({
      x: x, y: y, x1: x, y1: y, x2: x, y2: y, vx: vx, vy: vy, age: 0,
      life: life * rand(0.6, 1.25), size: 0.5 + mass * 1.5,
      fall: rand(60, 170), drag: rand(0.6, 2.2), swirl: rand(4, 26), pace: rand(2, 7), seed: rand(0, TAU)
    });
  }

  function drawEmbers(run, dt) {
    var c = run.front.ctx;
    var list = run.embers;
    c.lineCap = 'round';
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.age += dt;
      if (p.age >= p.life) {
        list[i] = list[list.length - 1];
        list.pop();
        continue;
      }
      var slow = Math.exp(-p.drag * dt);
      p.vx = p.vx * slow + Math.sin(p.age * p.pace + p.seed) * p.swirl * dt * 6;
      p.vy = p.vy * slow + p.fall * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // The tail follows with a delay, so it bends with the path.
      var follow = 1 - Math.exp(-dt * 26);
      p.x1 += (p.x - p.x1) * follow;
      p.y1 += (p.y - p.y1) * follow;
      p.x2 += (p.x1 - p.x2) * follow;
      p.y2 += (p.y1 - p.y2) * follow;

      var left = 1 - p.age / p.life;
      var heat = HEAT[Math.min(4, Math.floor(left * 5.2))];
      var glow = Math.min(1, left * 2.4) * (0.72 + 0.28 * Math.sin(p.age * 23 + p.seed));
      c.strokeStyle = 'rgba(' + heat + ',' + (glow * 0.38).toFixed(3) + ')';
      c.lineWidth = p.size * 0.6;
      c.beginPath();
      c.moveTo(p.x2, p.y2);
      c.quadraticCurveTo(p.x1, p.y1, p.x, p.y);
      c.stroke();
      c.strokeStyle = 'rgba(' + heat + ',' + glow.toFixed(3) + ')';
      c.lineWidth = p.size * (0.6 + left * 0.4);
      c.beginPath();
      c.moveTo(p.x + (p.x1 - p.x) * 0.3, p.y + (p.y1 - p.y) * 0.3);
      c.lineTo(p.x + 0.01, p.y);
      c.stroke();
    }
  }

  /** Emits `rate` embers per second, whatever the frame rate. */
  function stream(run, dt, rate, each) {
    run.due += dt * rate;
    while (run.due > 1) {
      run.due--;
      each();
    }
  }

  /* ---------------------------------------------------------------------
   * The light of the box floods the lens, then the camera adapts to the
   * night and the same light is the headlamp of the train.
   * ------------------------------------------------------------------- */
  function drawLight(run, dt) {
    var t = run.t;
    var W = run.front.width;
    var H = run.front.height;
    if (run.light) {
      var grow = smooth(progress(t, 0, 0.95));
      var shrink = smooth(progress(t, 0.95, 1.75));
      var x = run.origin.x + (LAMP[0] * W - run.origin.x) * shrink;
      var y = run.origin.y + (LAMP[1] * H - run.origin.y) * shrink;
      var scale = (0.08 + grow * 2.6) * Math.pow(0.03, shrink);
      run.light.style.opacity = (Math.min(1, t * 5) * (1 - smooth(progress(t, 2.1, 0.9)))).toFixed(3);
      run.light.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + scale.toFixed(4) + ')';
      if (t > 3) {
        run.light.remove();
        run.light = null;
      }
    }
    if (t < 0.9) {
      stream(run, dt, 46, function () {
        emit(run, run.origin.x + rand(-55, 55), run.origin.y, rand(-70, 70), rand(-420, -140), 1.5);
      });
    } else if (t > 1.9 && t < 4.6) {
      stream(run, dt, 15, function () {
        emit(run, FUNNEL[0] * W + rand(-5, 5), FUNNEL[1] * H, rand(-75, 10), rand(-210, -90), 1.7);
      });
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
    var paper = make('div', 'mg-paper', scroll);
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
      scroll: scroll, paper: paper, actions: actions, trailer: trailer, letters: letters, written: 0
    };

    // The hall lags behind the page: one more plane of depth.
    if (run.ctx.reducedMotion) return;
    var hall = SHOTS[SHOTS.length - 1].node;
    run.listen(content, 'scroll', function () {
      hall.style.transform = 'translate3d(0,' + (-Math.max(0, content.scrollTop) * 0.07).toFixed(1) + 'px,0)';
    }, { passive: true });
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

  function drawParchment(run) {
    var sheet = run.sheet;
    if (!sheet || sheet.done) return;
    if (!sheet.laid) {
      var p = progress(run.t, T.reveal, LAY_TIME);
      var away = 1 - easeOut(p);
      sheet.laid = p >= 1;
      sheet.scroll.style.opacity = smooth(Math.min(1, p * 3)).toFixed(3);
      sheet.scroll.style.transform = sheet.laid ? '' :
        'translate3d(0,' + (away * 54).toFixed(2) + 'px,0) rotate(' + (away * -1.6).toFixed(3) + 'deg) scale(' + (1 + away * 0.05).toFixed(4) + ')';
    }

    var goal = Math.floor(progress(run.t, T.write, T.end - T.write - 0.3) * sheet.letters.length);
    var latest = null;
    while (sheet.written < goal) {
      latest = sheet.letters[sheet.written++];
      latest.classList.add('mg-on');
    }
    if (latest && !run.finished) {
      var r = latest.getBoundingClientRect();
      if (Math.random() < 0.4) emit(run, r.right, r.top + r.height * 0.6, rand(-12, 30), rand(-40, 0), 0.9);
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
      embers: [],
      due: 0,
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
      if (run.embers.length || !run.clean) {
        run.front.ctx.clearRect(0, 0, run.front.width, run.front.height);
      }
      drawLight(run, dt);
      drawParchment(run);
      drawEmbers(run, dt);
      run.clean = !run.embers.length;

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
    run.embers.length = 0;
    run.root.classList.add('mg-skipped');
    run.t = T.end;
  }

  function handleInput(run) {
    var pressed = false;
    var trail = null;

    function sprinkle(x, y, count) {
      while (count--) emit(run, x + rand(-3, 3), y + rand(-3, 3), rand(-60, 60), rand(-130, 10), 1.1);
    }

    // Only a press that starts on the stage can skip: never the opening tap.
    run.listen(run.root, 'pointerdown', function (event) {
      pressed = run.t >= T.skippable && run.t < T.end;
      if (run.t < T.end) return;
      trail = { x: event.clientX, y: event.clientY };
      sprinkle(trail.x, trail.y, 7);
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
      if (distance < 14) return;
      var steps = Math.min(4, Math.ceil(distance / 24));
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
      SHOTS.forEach(function (shot) { shot.on = shot.still = null; });
      current.cleanups.forEach(function (cleanup) { cleanup(); });
      if (current.restore) current.restore();
      current = null;
    }
  });
})();
