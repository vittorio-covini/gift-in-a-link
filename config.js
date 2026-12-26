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
    name: 'default',
    options: {
      // Confetti colors for the opening burst.
      confettiColors: ['#c64b5c', '#f2d49b', '#e88a97', '#fff4e6', '#b23a48', '#f7b8a8'],
      // The warm light that fills the screen when the box opens.
      washInner: '#fffaf3',
      washOuter: '#f8dcd3'
    }
  },

  /* --------------------------------------------------------------------------
   * COLORS (intro + letter screens)
   * Each key becomes a CSS variable: `boxShade` → `--color-box-shade`.
   * ------------------------------------------------------------------------ */
  colors: {
    background: '#f6e3dc',      // page background
    backgroundGlow: '#fff4ee',  // soft light behind the gift
    ink: '#4a2c31',             // main text
    inkSoft: '#8a6267',         // secondary text (hints)
    accent: '#b23a48',          // buttons, focus rings
    accentInk: '#ffffff',       // text on buttons
    box: '#c64b5c',             // gift box paper
    ribbon: '#f2d49b',          // ribbon and bow
    envelope: '#f3dfcf',        // envelope paper
    seal: '#a8323f',            // wax seal
    paper: '#fffaf4',           // letter sheet
    heart: '#e0566b',           // floating hearts
    backdrop: 'rgba(58, 30, 36, 0.58)' // dim layer behind the open letter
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

    // The letter. Add or remove paragraphs freely.
    letter: {
      greeting: 'Ciao!',
      paragraphs: [
        'Questo è un piccolo pensiero, preparato con cura solo per te.',
        'Qui puoi scrivere il tuo messaggio: un ricordo, un augurio, il motivo di questa sorpresa. Può essere lungo quanto vuoi, la lettera scorre da sola.',
        'Quando hai finito di leggere, chiudi la lettera: il pacco ti aspetta.'
      ],
      signature: 'Con affetto',
      closeButton: 'Chiudi la lettera'
    },

    // The gift, shown by the theme after the box opens.
    gift: {
      eyebrow: 'Il tuo regalo',
      title: 'Una sorpresa tutta per te',
      description: 'Qui puoi descrivere il regalo: che cos’è, quando e dove si usa, e tutto quello che serve sapere.',
      message: 'Buon divertimento!',
      replayButton: 'Rivedi dall’inizio'
    }
  }
};
