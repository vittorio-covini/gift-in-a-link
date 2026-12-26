/**
 * A tiny, explicit finite state machine.
 *
 * The whole experience moves through these states, in this order:
 *
 *   INTRO ──► LETTER ──► UNLOCKED ──► OPENING ──► REVEAL
 *                ▲           │                       │
 *                └───────────┘ (re-read the letter)  │
 *   ▲                                                │
 *   └──────────────── replay ◄───────────────────────┘
 *
 * Any transition not listed in TRANSITIONS is rejected, which keeps double
 * taps and racing animations from putting the page in an impossible state.
 */
(function () {
  'use strict';

  var STATES = Object.freeze({
    INTRO: 'intro',
    LETTER: 'letter',
    UNLOCKED: 'unlocked',
    OPENING: 'opening',
    REVEAL: 'reveal'
  });

  var TRANSITIONS = Object.freeze({
    intro: ['letter'],
    letter: ['unlocked'],
    unlocked: ['letter', 'opening'],
    opening: ['reveal'],
    reveal: ['intro']
  });

  function create(options) {
    var state = options.initial;
    var onChange = options.onChange || function () {};

    return {
      get state() {
        return state;
      },
      can: function (next) {
        return (TRANSITIONS[state] || []).indexOf(next) !== -1;
      },
      go: function (next) {
        if (!this.can(next)) {
          console.warn('[gift] Ignored transition: ' + state + ' → ' + next);
          return false;
        }
        var previous = state;
        state = next;
        onChange(next, previous);
        return true;
      }
    };
  }

  window.GiftStateMachine = { STATES: STATES, TRANSITIONS: TRANSITIONS, create: create };
})();
