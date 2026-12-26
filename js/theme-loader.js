/**
 * Theme API + loader.
 *
 * A theme lives in themes/<name>/ and contains:
 *   - theme.css  every selector scoped under .theme-stage[data-theme="<name>"]
 *   - theme.js   calls GiftKit.registerTheme('<name>', { open, reveal, reset })
 *
 * The files are loaded while the intro is on screen, but the theme stage
 * stays `hidden` until the box is opened, so nothing shows up early.
 *
 * Theme hooks (all receive the same `ctx` object, see main.js):
 *   open(ctx)    OPENING: play the transition. Return a Promise that
 *                resolves when the gift screen should appear.   (optional)
 *   reveal(ctx)  REVEAL: build the gift screen inside ctx.root and append
 *                ctx.replayButton somewhere visible.            (required)
 *   reset(ctx)   Stop timers/animations before "replay". The core empties
 *                ctx.root afterwards.                           (optional)
 */
(function () {
  'use strict';

  var registry = {};
  var LOAD_TIMEOUT_MS = 8000;

  function registerTheme(name, theme) {
    if (!theme || typeof theme.reveal !== 'function') {
      console.error('[gift] Theme "' + name + '" must define a reveal(ctx) function.');
      return;
    }
    theme.name = name;
    registry[name] = theme;
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Full-screen canvas sized to the viewport, sharp on retina screens.
   * The device pixel ratio is capped (default 2) to keep animations fluid.
   */
  function createCanvas(parent, options) {
    var maxDpr = (options && options.maxDpr) || 2;
    var canvas = document.createElement('canvas');
    canvas.className = 'gift-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    var context = canvas.getContext('2d');
    var surface = { canvas: canvas, ctx: context, width: 0, height: 0, dpr: 1 };

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      var width = window.innerWidth;
      var height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      surface.width = width;
      surface.height = height;
      surface.dpr = dpr;
    }

    resize();
    window.addEventListener('resize', resize);
    parent.appendChild(canvas);

    surface.destroy = function () {
      window.removeEventListener('resize', resize);
      canvas.remove();
    };
    return surface;
  }

  function loadStylesheet(href) {
    return new Promise(function (resolve) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = function () { resolve(true); };
      link.onerror = function () {
        console.warn('[gift] Could not load ' + href);
        resolve(false);
      };
      document.head.appendChild(link);
    });
  }

  function loadScript(src) {
    return new Promise(function (resolve) {
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = function () { resolve(true); };
      script.onerror = function () {
        console.warn('[gift] Could not load ' + src);
        resolve(false);
      };
      document.head.appendChild(script);
    });
  }

  /** Resolves with the registered theme, or the built-in fallback. */
  function loadTheme(name) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name || '')) {
      console.warn('[gift] Invalid theme name "' + name + '", using "default".');
      name = 'default';
    }
    var base = 'themes/' + name + '/';
    var loading = Promise.all([loadStylesheet(base + 'theme.css'), loadScript(base + 'theme.js')]).then(function () {
      if (registry[name]) return registry[name];
      console.warn('[gift] Theme "' + name + '" did not register itself, using the fallback.');
      return registry.fallback;
    });
    var timeout = wait(LOAD_TIMEOUT_MS).then(function () {
      return registry[name] || registry.fallback;
    });
    return Promise.race([loading, timeout]);
  }

  /* Built-in fallback: a plain card, used only if a theme fails to load.
     Styled in css/main.css under .theme-stage[data-theme="fallback"]. */
  registerTheme('fallback', {
    reveal: function (ctx) {
      var card = document.createElement('section');
      card.className = 'fallback-card';
      ['eyebrow', 'title', 'description', 'message'].forEach(function (key) {
        if (!ctx.gift[key]) return;
        var node = document.createElement(key === 'title' ? 'h2' : 'p');
        node.className = 'fallback-card__' + key;
        node.textContent = ctx.gift[key];
        if (key === 'title') {
          node.tabIndex = -1;
          node.setAttribute('data-autofocus', '');
        }
        card.appendChild(node);
      });
      card.appendChild(ctx.replayButton);
      ctx.root.appendChild(card);
    }
  });

  window.GiftKit = {
    registerTheme: registerTheme,
    loadTheme: loadTheme,
    createCanvas: createCanvas,
    get fallback() { return registry.fallback; },
    wait: wait,
    prefersReducedMotion: prefersReducedMotion
  };
})();
