/**
 * Floating hearts for the open letter.
 *
 * Plain DOM elements animated by CSS (transform + opacity only), so the
 * browser can run them on the compositor. Counts are deliberately small.
 * With prefers-reduced-motion the CSS hides them entirely.
 */
(function () {
  'use strict';

  var PATH =
    'M16 28C16 28 1.5 19.3 1.5 9.4 1.5 5 5 1.5 9.3 1.5c2.9 0 5.4 1.5 6.7 3.9C17.3 3 19.8 1.5 22.7 1.5 27 1.5 30.5 5 30.5 9.4 30.5 19.3 16 28 16 28Z';

  function svg() {
    return '<svg viewBox="0 0 32 30" aria-hidden="true" focusable="false"><path d="' + PATH + '"/></svg>';
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeHeart(className) {
    var heart = document.createElement('span');
    heart.className = className;
    heart.innerHTML = svg();
    return heart;
  }

  /** Continuous, gentle stream of hearts rising behind the letter. */
  function start(container, count) {
    stop(container);
    var total = count || 14;
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < total; i++) {
      var heart = makeHeart('float-heart' + (i % 3 === 0 ? ' float-heart--light' : ''));
      var s = heart.style;
      s.setProperty('--x', rand(3, 97).toFixed(1) + '%');
      s.setProperty('--size', rand(12, 26).toFixed(0) + 'px');
      s.setProperty('--dur', rand(7, 11).toFixed(2) + 's');
      s.setProperty('--delay', rand(0, 5).toFixed(2) + 's');
      s.setProperty('--drift', rand(-40, 40).toFixed(0) + 'px');
      s.setProperty('--rot', rand(-35, 35).toFixed(0) + 'deg');
      s.setProperty('--alpha', rand(0.45, 0.9).toFixed(2));
      fragment.appendChild(heart);
    }
    container.appendChild(fragment);
  }

  /** A one-off pop of hearts from a point (viewport coordinates). */
  function burst(container, x, y, count) {
    var total = count || 8;
    for (var i = 0; i < total; i++) {
      var heart = makeHeart('burst-heart');
      var angle = (-Math.PI / 2) + rand(-1.2, 1.2);
      var distance = rand(50, 120);
      var s = heart.style;
      s.left = x + 'px';
      s.top = y + 'px';
      s.setProperty('--bx', (Math.cos(angle) * distance).toFixed(0) + 'px');
      s.setProperty('--by', (Math.sin(angle) * distance).toFixed(0) + 'px');
      s.setProperty('--size', rand(14, 24).toFixed(0) + 'px');
      s.setProperty('--rot', rand(-40, 40).toFixed(0) + 'deg');
      s.setProperty('--delay', rand(0, 0.15).toFixed(2) + 's');
      heart.addEventListener('animationend', function (event) {
        event.currentTarget.remove();
      });
      container.appendChild(heart);
    }
  }

  /** Beating hearts evenly spaced around `target`, half tucked under its edge. */
  function ring(container, target) {
    container.querySelectorAll('.ring-heart').forEach(function (old) { old.remove(); });
    var box = target.getBoundingClientRect();
    var pad = 7;
    var x = box.left - pad;
    var y = box.top - pad;
    var w = box.width + pad * 2;
    var h = box.height + pad * 2;
    var perimeter = 2 * (w + h);
    var total = Math.max(16, Math.min(34, Math.round(perimeter / 38)));
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < total; i++) {
      var d = (i / total) * perimeter;
      var px;
      var py;
      if (d < w) { px = x + d; py = y; }
      else if (d < w + h) { px = x + w; py = y + d - w; }
      else if (d < 2 * w + h) { px = x + w - (d - w - h); py = y + h; }
      else { px = x; py = y + h - (d - 2 * w - h); }
      var heart = makeHeart('ring-heart');
      heart.style.left = px.toFixed(1) + 'px';
      heart.style.top = py.toFixed(1) + 'px';
      heart.style.setProperty('--size', rand(20, 30).toFixed(0) + 'px');
      heart.style.setProperty('--rot', rand(-22, 22).toFixed(0) + 'deg');
      heart.style.setProperty('--delay', (i * 0.035).toFixed(2) + 's');
      fragment.appendChild(heart);
    }
    container.appendChild(fragment);
  }

  function stop(container) {
    container.textContent = '';
  }

  window.GiftHearts = { start: start, ring: ring, burst: burst, stop: stop, svg: svg };
})();
