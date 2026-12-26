/**
 * Theme: default
 *
 * OPENING  A warm light spreads from the box while confetti bursts out.
 * REVEAL   A paper card with the gift texts, and a light confetti rain.
 *
 * Options (config.js → theme.options), all optional:
 *   confettiColors  array of CSS colors for the confetti
 *   washInner       color at the center of the spreading light
 *   washOuter       color at its edge (and the final background)
 */
(function () {
  'use strict';

  var Kit = window.GiftKit;

  var DEFAULT_COLORS = ['#c64b5c', '#f2d49b', '#e88a97', '#fff4e6', '#b23a48'];
  var GRAVITY = 1100; // px/s²
  var HEART = typeof Path2D === 'function'
    ? new Path2D('M0 3.2C0 3.2-5 0.2-5-3.1-5-4.7-3.8-6-2.3-6-1.3-6-0.4-5.4 0-4.6 0.4-5.4 1.3-6 2.3-6 3.8-6 5-4.7 5-3.1 5 0.2 0 3.2 0 3.2Z')
    : null;

  var confetti = null;

  function make(tag, className, textValue) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (textValue) node.textContent = textValue;
    return node;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  /* ---------------------------------------------------------------------
   * Confetti engine: one canvas, a capped number of particles, stops
   * itself when every piece has left the screen.
   * ------------------------------------------------------------------- */
  function createConfetti(ctx) {
    var surface = ctx.createCanvas(ctx.root);
    var colors = ctx.options.confettiColors || DEFAULT_COLORS;
    var particles = [];
    var frame = 0;
    var last = 0;
    var MAX = surface.width * surface.height < 450000 ? 110 : 170;

    function add(piece) {
      if (particles.length < MAX) particles.push(piece);
    }

    function shape() {
      var r = Math.random();
      return r < 0.18 && HEART ? 'heart' : r < 0.45 ? 'circle' : 'rect';
    }

    function burst(x, y, count) {
      var scale = Math.min(1.25, Math.max(0.75, Math.min(surface.width, surface.height) / 700));
      for (var i = 0; i < count; i++) {
        var angle = -Math.PI / 2 + rand(-1.05, 1.05);
        var speed = rand(520, 1250) * scale;
        add({
          x: x, y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: rand(6, 11),
          rotation: rand(0, Math.PI * 2),
          spin: rand(-9, 9),
          flip: rand(0, Math.PI * 2),
          flipSpeed: rand(5, 11),
          drag: rand(0.9, 0.96),
          color: colors[(Math.random() * colors.length) | 0],
          shape: shape()
        });
      }
      run();
    }

    function rain(count) {
      for (var i = 0; i < count; i++) {
        add({
          x: rand(0, surface.width), y: rand(-surface.height * 0.4, -20),
          vx: rand(-40, 40), vy: rand(60, 160),
          size: rand(5, 9),
          rotation: rand(0, Math.PI * 2),
          spin: rand(-5, 5),
          flip: rand(0, Math.PI * 2),
          flipSpeed: rand(3, 7),
          drag: 0.99,
          color: colors[(Math.random() * colors.length) | 0],
          shape: shape(),
          slow: true
        });
      }
      run();
    }

    function run() {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      var dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      var c = surface.ctx;
      c.clearRect(0, 0, surface.width, surface.height);

      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        var drag = Math.pow(p.drag, dt * 60);
        p.vx *= drag;
        p.vy = p.vy * drag + GRAVITY * (p.slow ? 0.12 : 1) * dt;
        if (p.slow && p.vy > 170) p.vy = 170;
        if (!p.slow && p.vy > 420) p.vy = 420; // terminal velocity: floaty fall
        p.x += p.vx * dt + Math.sin(p.flip) * 0.6;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;
        p.flip += p.flipSpeed * dt;

        if (p.y > surface.height + 30) {
          particles.splice(i, 1);
          continue;
        }

        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rotation);
        c.scale(1, Math.cos(p.flip));
        c.fillStyle = p.color;
        if (p.shape === 'heart') {
          var k = p.size / 9;
          c.scale(k, k);
          c.fill(HEART);
        } else if (p.shape === 'circle') {
          c.beginPath();
          c.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
        }
        c.restore();
      }

      if (particles.length) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
        c.clearRect(0, 0, surface.width, surface.height);
      }
    }

    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      particles.length = 0;
      surface.destroy();
    }

    return { burst: burst, rain: rain, stop: stop };
  }

  /* ---------------------------------------------------------------------
   * Theme hooks
   * ------------------------------------------------------------------- */
  Kit.registerTheme('default', {
    open: function (ctx) {
      var root = ctx.root;
      var options = ctx.options;
      if (options.washInner) root.style.setProperty('--dt-wash-inner', options.washInner);
      if (options.washOuter) root.style.setProperty('--dt-wash-outer', options.washOuter);

      // A circle big enough to cover the screen from the box position.
      var w = window.innerWidth;
      var h = window.innerHeight;
      var x = ctx.origin.x;
      var y = ctx.origin.y;
      // ×1.75 so that the opaque core (58% of the radius) reaches every corner.
      var diameter = 2 * Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * 1.75;
      var wash = make('div', 'dt-wash');
      wash.style.width = wash.style.height = diameter + 'px';
      wash.style.left = x - diameter / 2 + 'px';
      wash.style.top = y - diameter / 2 + 'px';
      root.appendChild(wash);

      if (!ctx.reducedMotion) {
        confetti = createConfetti(ctx);
        confetti.burst(x, y, 90);
      }

      var finish = function () {
        root.classList.add('dt-washed');
        wash.remove();
      };

      if (ctx.reducedMotion || !wash.animate) {
        root.classList.add('dt-fade-in');
        return ctx.wait(ctx.reducedMotion ? 250 : 600).then(finish);
      }

      var animation = wash.animate(
        [{ transform: 'scale(0.02)', opacity: 0.6 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: 1100, easing: 'cubic-bezier(.3,.6,.25,1)', fill: 'forwards' }
      );
      animation.finished.then(finish, finish);
      return ctx.wait(650);
    },

    reveal: function (ctx) {
      var gift = ctx.gift;
      var card = make('section', 'dt-card');
      card.setAttribute('aria-labelledby', 'dt-title');

      var body = make('div', 'dt-card__body');
      var ribbon = make('div', 'dt-card__ribbon');
      ribbon.setAttribute('aria-hidden', 'true');
      card.appendChild(ribbon);

      if (gift.eyebrow) body.appendChild(make('p', 'dt-card__eyebrow', gift.eyebrow));
      var title = make('h2', 'dt-card__title', gift.title);
      title.id = 'dt-title';
      title.tabIndex = -1;
      title.setAttribute('data-autofocus', '');
      body.appendChild(title);
      if (gift.description) body.appendChild(make('p', 'dt-card__description', gift.description));

      if (gift.message) {
        var divider = make('div', 'dt-card__divider');
        divider.setAttribute('aria-hidden', 'true');
        divider.innerHTML = window.GiftHearts.svg();
        body.appendChild(divider);
        body.appendChild(make('p', 'dt-card__message', gift.message));
      }

      card.appendChild(body);
      var actions = make('div', 'dt-card__actions');
      actions.appendChild(ctx.replayButton);
      card.appendChild(actions);
      ctx.root.appendChild(card);

      if (ctx.reducedMotion || !card.animate) return;

      setTimeout(function () {
        if (confetti) confetti.rain(36);
      }, 350);

      return card.animate(
        [
          { opacity: 0, transform: 'translateY(28px) scale(.95)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)' }
      ).finished.catch(function () {});
    },

    reset: function () {
      if (confetti) confetti.stop();
      confetti = null;
    }
  });
})();
