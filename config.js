/**
 * ============================================================================
 *  Gift in a Link — configuration
 * ============================================================================
 *
 *  This is the ONLY file you need to edit to personalise your gift.
 *
 *  - `theme`  → which theme plays the opening transition and shows the gift.
 *  - `colors` → the palette of the (neutral) intro and letter screens.
 *  - `text`   → every sentence the recipient will read, in any language.
 *
 *  NOT here (on purpose): the browser tab title, the favicon and the link
 *  preview (Open Graph tags). Messaging apps build link previews without
 *  running JavaScript, so those live in plain HTML at the top of index.html.
 *
 *  ⚠️  PRIVACY: your repository and your site are PUBLIC. Anyone with the
 *  link (and anyone browsing GitHub) can read this file. Never put gift-card
 *  codes, booking numbers, addresses or other private data in here.
 *
 *  Tips:
 *  - Texts are inserted as plain text (no HTML), so any character is safe.
 *  - Long texts are fine: the letter and the gift card scroll inside.
 *  - Colors accept any CSS color: '#c64b5c', 'rgb(198 75 92)', 'hsl(…)'.
 * ============================================================================
 */
window.GIFT_CONFIG = {
  /* --------------------------------------------------------------------------
   * THEME
   * `name` must match a folder in themes/ (e.g. themes/default/).
   * `options` are passed to the theme as they are: each theme documents its
   * own options at the top of its theme.js.
   * ------------------------------------------------------------------------ */
  theme: {
    name: 'magic',
    options: {
      // Trailer under the gift text (magic theme). The id is the part after
      // "v=" in a YouTube link; leave it empty to show no trailer.
      trailerId: '6ttY6VCZPvI'
    }
  },

  /* --------------------------------------------------------------------------
   * COLORS (intro + letter screens)
   * Each key becomes a CSS variable: `boxShade` → `--color-box-shade`.
   * ------------------------------------------------------------------------ */
  colors: {
    background: '#fbe4ea',      // page background
    backgroundGlow: '#fff6f8',  // soft light behind the gift
    ink: '#4d2a36',             // main text
    inkSoft: '#875a68',         // secondary text (hints)
    accent: '#b83a64',          // buttons, focus rings
    accentInk: '#ffffff',       // text on buttons
    box: '#e27c98',             // gift box paper
    ribbon: '#fff3f5',          // ribbon and bow
    envelope: '#f9d9e0',        // envelope paper
    seal: '#d4587c',            // wax seal
    paper: '#fffafb',           // letter sheet
    heart: '#e5597f',           // floating hearts
    backdrop: 'rgba(82, 34, 52, 0.55)' // dim layer behind the open letter
  },

  /* --------------------------------------------------------------------------
   * TEXTS
   * ------------------------------------------------------------------------ */
  text: {
    // First screen: closed letter + gift box.
    intro: {
      title: 'C’è qualcosa per te',
      hint: 'Inizia dalla lettera: toccala per aprirla',
      hintBoxLocked: 'Non ancora! Prima leggi la lettera 💌',
      hintUnlocked: 'Ora sì: tocca il pacco per aprirlo',
      // Screen-reader labels for the two buttons.
      letterLabel: 'Apri la lettera',
      letterLabelRead: 'Rileggi la lettera',
      boxLabelLocked: 'Pacco regalo, si apre dopo la lettera',
      boxLabelUnlocked: 'Apri il regalo'
    },

    // The letter. `greeting` is the large handwritten text; empty parts are hidden.
    letter: {
      greeting: 'Tanti auguri di buon natale ciccia, ti amo tanto',
      paragraphs: [],
      signature: '',
      closeButton: 'Chiudi la lettera'
    },

    // The gift, shown by the theme after the box opens.
    gift: {
      eyebrow: 'Il tuo regalo',
      title: '2 mesi di HBO Max',
      description: 'Per guardare insieme la nuova serie di Harry Potter',
      message: 'Spero che questo regalo ti piaccia, bacini',
      replayButton: 'Rivedi dall’inizio',
      trailerTitle: 'Trailer ufficiale',
      trailerFallback: 'Non parte? Guardalo su YouTube',
      creditsLink: 'Crediti fotografici' // photo licences require it: keep it visible
    }
  }
};
