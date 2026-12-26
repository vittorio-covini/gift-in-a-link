/**
 * Gift in a Link — main orchestrator.
 *
 * Reads config.js, fills the page, preloads the theme and drives the
 * experience through the explicit state machine in state-machine.js.
 * Themes never touch this file: they only receive a `ctx` object.
 */
(function () {
  'use strict';

  var config = window.GIFT_CONFIG;
  if (!config) {
    console.error('[gift] config.js is missing or has a syntax error.');
    return;
  }

  var Kit = window.GiftKit;
  var Hearts = window.GiftHearts;
  var S = window.GiftStateMachine.STATES;
  var root = document.documentElement;
  var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wait = Kit.wait;

  function reduced() {
    return reducedMotionQuery.matches;
  }

  function $(selector) {
    return document.querySelector(selector);
  }

  var el = {
    scene: $('#scene'),
    hint: $('#hint'),
    gift: $('#gift-button'),
    envelopeButton: $('#envelope-button'),
    letter: $('#letter'),
    backdrop: $('.letter__backdrop'),
    sheet: $('#letter-sheet'),
    letterBody: $('#letter-body'),
    hearts: $('#letter-hearts'),
    close: $('#letter-close'),
    stage: $('#theme-stage')
  };

  /* ------------------------------------------------------------------------
   * Config → page
   * ---------------------------------------------------------------------- */
  var text = config.text || {};

  function t(path) {
    var value = path.split('.').reduce(function (node, key) {
      return node == null ? undefined : node[key];
    }, text);
    return value == null ? '' : value;
  }

  function applyColors() {
    var colors = config.colors || {};
    Object.keys(colors).forEach(function (key) {
      var name = '--color-' + key.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); });
      root.style.setProperty(name, colors[key]);
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && colors.background) meta.setAttribute('content', colors.background);
  }

  function applyTexts() {
    document.querySelectorAll('[data-text]').forEach(function (node) {
      node.textContent = t(node.getAttribute('data-text'));
    });

    var paragraphs = t('letter.paragraphs');
    if (typeof paragraphs === 'string') paragraphs = paragraphs.split(/\n\s*\n/);
    el.letterBody.textContent = '';
    (paragraphs || []).forEach(function (line) {
      var p = document.createElement('p');
      p.textContent = line;
      el.letterBody.appendChild(p);
    });
  }

  function buildEnvelopes() {
    var template = $('#envelope-template');
    document.querySelectorAll('[data-envelope-slot]').forEach(function (slot) {
      slot.appendChild(template.content.cloneNode(true));
    });
    el.sceneEnvelope = el.envelopeButton.querySelector('.envelope');
    el.letterEnvelope = el.letter.querySelector('.envelope');
  }

  /* ------------------------------------------------------------------------
   * State machine
   * ---------------------------------------------------------------------- */
  var letterRead = false;
  var busy = false;

  var machine = window.GiftStateMachine.create({
    initial: S.INTRO,
    onChange: function (state) {
      root.setAttribute('data-state', state);
      syncLabels();
    }
  });

  function syncLabels() {
    var state = machine.state;
    var hint = '';
    if (state === S.INTRO) hint = t('intro.hint');
    if (state === S.UNLOCKED) hint = t('intro.hintUnlocked');
    if (state !== S.LETTER) el.hint.textContent = hint;

    el.envelopeButton.setAttribute('aria-label', t(letterRead ? 'intro.letterLabelRead' : 'intro.letterLabel'));
    el.gift.setAttribute('aria-label', t(state === S.INTRO ? 'intro.boxLabelLocked' : 'intro.boxLabelUnlocked'));
  }

  /* ------------------------------------------------------------------------
   * Helpers
   * ---------------------------------------------------------------------- */

  /** Center + untransformed size of an element (rotation-safe). */
  function geometry(node) {
    var r = node.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      w: node.offsetWidth || r.width,
      h: node.offsetHeight || r.height
    };
  }

  /** Transform that makes an element at `to` look like it sits at `from`. */
  function flip(from, to, extra) {
    return 'translate(' + (from.x - to.x) + 'px,' + (from.y - to.y) + 'px) ' +
      'scale(' + from.w / to.w + ',' + from.h / to.h + ')' + (extra ? ' ' + extra : '');
  }

  /** Web Animations API with a graceful no-op where unsupported. */
  function play(node, keyframes, options) {
    if (!node.animate) return Promise.resolve();
    var animation = node.animate(keyframes, options);
    return animation.finished.then(function () { return animation; }, function () { return animation; });
  }

  /** Restart a CSS animation class. */
  function retrigger(node, className, duration) {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
    clearTimeout(node['_' + className]);
    node['_' + className] = setTimeout(function () {
      node.classList.remove(className);
    }, duration);
  }

  function resetEnvelope(envelope) {
    envelope.classList.add('no-transition');
    envelope.classList.remove('is-open', 'is-peeking');
    void envelope.offsetWidth;
    envelope.classList.remove('no-transition');
  }

  function updateSheetScroll() {
    var sheet = el.sheet;
    var scrollable = sheet.scrollHeight > sheet.clientHeight + 2;
    sheet.classList.toggle('is-scrollable', scrollable);
    sheet.classList.toggle('is-at-end', sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 4);
  }

  /* ------------------------------------------------------------------------
   * INTRO: box tapped too early
   * ---------------------------------------------------------------------- */
  function nudge() {
    el.hint.textContent = t('intro.hintBoxLocked');
    retrigger(el.gift, 'is-shaking', 600);
    retrigger(el.envelopeButton, 'is-nudged', 1000);
  }

  /* ------------------------------------------------------------------------
   * LETTER: open
   * ---------------------------------------------------------------------- */
  function openLetter() {
    if (busy || !machine.go(S.LETTER)) return;
    busy = true;

    root.classList.add('is-locked');
    el.scene.inert = true;
    el.letter.hidden = false;
    el.letter.classList.add('is-animating');
    el.sheet.classList.add('is-pending');
    el.sheet.scrollTop = 0;
    resetEnvelope(el.letterEnvelope);
    el.letterEnvelope.style.opacity = '';

    var sequence = reduced() ? openLetterReduced() : openLetterAnimated();
    sequence.then(function () {
      el.letter.classList.remove('is-animating');
      updateSheetScroll();
      Hearts.ring(el.hearts, el.sheet);
      el.sheet.focus({ preventScroll: true });
      busy = false;
    });
  }

  function openLetterReduced() {
    el.envelopeButton.classList.add('is-away');
    el.letterEnvelope.style.opacity = '0';
    el.sheet.classList.remove('is-pending');
    return Promise.all([
      play(el.backdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }),
      play(el.sheet, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 })
    ]);
  }

  function openLetterAnimated() {
    var envelope = el.letterEnvelope;
    var from = geometry(el.sceneEnvelope);
    var to = geometry(envelope);
    el.envelopeButton.classList.add('is-away');

    play(el.backdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });

    // 1. The envelope flies from the scene to the center of the screen.
    return play(envelope, [
      { transform: flip(from, to, 'rotate(-8deg)') },
      { transform: 'none' }
    ], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' })
      .then(function () {
        // 2. The seal pops and the flap opens.
        envelope.classList.add('is-open');
        return wait(520);
      })
      .then(function () {
        // 3. The letter slides out.
        envelope.classList.add('is-peeking');
        return wait(560);
      })
      .then(function () {
        // 4. The sheet unfolds from the peeking paper; the envelope sinks.
        var paper = envelope.querySelector('.envelope__paper');
        var sheetFrom = geometry(paper);
        el.sheet.classList.remove('is-pending');
        var sheetTo = geometry(el.sheet);

        envelope.style.opacity = '0';
        play(envelope, [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateY(35%) scale(.92)' }
        ], { duration: 480, easing: 'ease-in' });

        var sheetRect = el.sheet.getBoundingClientRect();
        Hearts.start(el.hearts, window.innerWidth < 600 ? 12 : 18);
        setTimeout(function () {
          Hearts.burst(el.hearts, sheetRect.left + sheetRect.width / 2, Math.max(sheetRect.top, 24), 9);
        }, 380);

        return play(el.sheet, [
          { transform: flip(sheetFrom, sheetTo), opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { transform: 'none', opacity: 1 }
        ], { duration: 680, easing: 'cubic-bezier(.22,1,.36,1)' });
      });
  }

  /* ------------------------------------------------------------------------
   * LETTER: close → UNLOCKED
   * ---------------------------------------------------------------------- */
  function closeLetter() {
    if (busy || machine.state !== S.LETTER) return;
    busy = true;
    el.letter.classList.add('is-animating');
    Hearts.stop(el.hearts);

    letterRead = true;
    el.sceneEnvelope.classList.add('no-transition');
    el.sceneEnvelope.classList.add('is-open');
    void el.sceneEnvelope.offsetWidth;
    el.sceneEnvelope.classList.remove('no-transition');

    var sequence;
    if (reduced()) {
      sequence = play(el.letter, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    } else {
      var from = geometry(el.sheet);
      var to = geometry(el.sceneEnvelope);
      play(el.backdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-in', fill: 'forwards' });
      sequence = play(el.sheet, [
        { transform: 'none', opacity: 1 },
        { opacity: 0.9, offset: 0.5 },
        { transform: flip(to, from, 'rotate(-8deg)'), opacity: 0 }
      ], { duration: 520, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'forwards' });
    }

    sequence.then(function (animation) {
      el.letter.hidden = true;
      el.letter.classList.remove('is-animating');
      if (el.letter.getAnimations) {
        el.letter.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
      }
      if (animation && animation.cancel) animation.cancel();
      resetEnvelope(el.letterEnvelope);

      el.envelopeButton.classList.remove('is-away');
      el.scene.inert = false;
      root.classList.remove('is-locked');
      if (!reduced()) {
        play(el.sceneEnvelope, [{ transform: 'scale(.9)' }, { transform: 'scale(1.04)' }, { transform: 'none' }],
          { duration: 420, easing: 'ease-out' });
      }
      machine.go(S.UNLOCKED);
      el.gift.focus({ preventScroll: true });
      busy = false;
    });
  }

  /* ------------------------------------------------------------------------
   * OPENING → REVEAL (handed over to the theme)
   * ---------------------------------------------------------------------- */
  var themePromise = Kit.loadTheme((config.theme && config.theme.name) || 'default');
  var activeTheme = null;
  var themeCtx = null;

  var replayButton = document.createElement('button');
  replayButton.type = 'button';
  replayButton.className = 'button button--ghost replay-button';
  replayButton.textContent = t('gift.replayButton');
  replayButton.addEventListener('click', replay);

  function createContext(theme, origin) {
    return {
      name: theme.name,
      root: el.stage,
      gift: text.gift || {},
      options: (config.theme && config.theme.options) || {},
      colors: config.colors || {},
      origin: origin,
      reducedMotion: reduced(),
      replayButton: replayButton,
      createCanvas: Kit.createCanvas,
      wait: wait
    };
  }

  function openGift() {
    if (busy || !machine.go(S.OPENING)) return;
    busy = true;
    root.classList.add('is-locked');

    var lidRect = el.gift.querySelector('.gift__lid').getBoundingClientRect();
    var origin = { x: lidRect.left + lidRect.width / 2, y: lidRect.top + lidRect.height * 0.7 };

    el.gift.classList.add('is-opening');

    Promise.all([themePromise, wait(reduced() ? 150 : 780)])
      .then(function (results) {
        activeTheme = results[0];
        themeCtx = createContext(activeTheme, origin);
        el.stage.setAttribute('data-theme', activeTheme.name);
        el.stage.hidden = false;
        return Promise.resolve()
          .then(function () { return activeTheme.open ? activeTheme.open(themeCtx) : null; })
          .catch(function (error) { console.error('[gift] Theme open() failed:', error); });
      })
      .then(function () {
        machine.go(S.REVEAL);
        el.scene.inert = true;
        el.scene.setAttribute('aria-hidden', 'true');
        return Promise.resolve()
          .then(function () { return activeTheme.reveal(themeCtx); })
          .catch(function (error) {
            console.error('[gift] Theme reveal() failed, showing the fallback:', error);
            el.stage.textContent = '';
            el.stage.setAttribute('data-theme', 'fallback');
            return Kit.fallback.reveal(themeCtx);
          });
      })
      .then(function () {
        var target = el.stage.querySelector('[data-autofocus]') || replayButton;
        target.focus({ preventScroll: true });
        busy = false;
      });
  }

  /* ------------------------------------------------------------------------
   * REVEAL → INTRO (replay)
   * ---------------------------------------------------------------------- */
  function replay() {
    if (busy || machine.state !== S.REVEAL) return;
    busy = true;

    play(el.stage, [{ opacity: 1 }, { opacity: 0 }], { duration: reduced() ? 150 : 450, fill: 'forwards' })
      .then(function (animation) {
        try {
          if (activeTheme && activeTheme.reset) activeTheme.reset(themeCtx);
        } catch (error) {
          console.error('[gift] Theme reset() failed:', error);
        }
        el.stage.hidden = true;
        el.stage.textContent = '';
        el.stage.removeAttribute('style');
        el.stage.removeAttribute('data-theme');
        el.stage.className = 'theme-stage';
        if (animation && animation.cancel) animation.cancel();

        // Back to a pristine scene.
        el.gift.classList.add('no-transition-tree');
        el.gift.classList.remove('is-opening', 'is-shaking');
        letterRead = false;
        resetEnvelope(el.sceneEnvelope);
        resetEnvelope(el.letterEnvelope);
        el.scene.inert = false;
        el.scene.removeAttribute('aria-hidden');
        root.classList.remove('is-locked');
        window.scrollTo(0, 0);

        el.scene.classList.remove('is-entering');
        void el.scene.offsetWidth;
        el.scene.classList.add('is-entering');
        el.gift.classList.remove('no-transition-tree');

        machine.go(S.INTRO);
        el.envelopeButton.focus({ preventScroll: true });
        busy = false;
      });
  }

  /* ------------------------------------------------------------------------
   * Events
   * ---------------------------------------------------------------------- */
  el.envelopeButton.addEventListener('click', function () {
    if (machine.state === S.INTRO || machine.state === S.UNLOCKED) openLetter();
  });

  el.gift.addEventListener('click', function () {
    if (busy) return;
    if (machine.state === S.INTRO) nudge();
    else if (machine.state === S.UNLOCKED) openGift();
  });

  document.addEventListener('visibilitychange', function () {
    root.classList.toggle('is-tab-hidden', document.hidden);
  });

  el.close.addEventListener('click', closeLetter);
  el.sheet.addEventListener('scroll', updateSheetScroll, { passive: true });
  window.addEventListener('resize', function () {
    if (machine.state !== S.LETTER) return;
    updateSheetScroll();
    if (!busy) Hearts.ring(el.hearts, el.sheet);
  });

  document.addEventListener('keydown', function (event) {
    if (machine.state !== S.LETTER) return;
    if (event.key === 'Escape') {
      closeLetter();
    } else if (event.key === 'Tab') {
      // Keep focus inside the dialog: sheet ⇄ close button.
      event.preventDefault();
      (document.activeElement === el.close ? el.sheet : el.close).focus();
    }
  });

  /* ------------------------------------------------------------------------
   * Boot
   * ---------------------------------------------------------------------- */
  applyColors();
  buildEnvelopes();
  applyTexts();
  syncLabels();
  root.classList.add('js-ready');
})();
