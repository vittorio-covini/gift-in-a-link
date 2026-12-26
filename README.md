# 🎁 Gift in a Link

**A tiny static website that lets someone unwrap a digital gift: send a link, they read your letter, untie the ribbon and discover the surprise.**

**Demo:** https://vittorio-covini.github.io/gift-in-a-link/

<!-- GIF placeholder: replace with a screen recording of the full flow -->
<p align="center">
  <img src="docs/demo.gif" alt="Demo: the letter opens, the box unwraps and the gift is revealed" width="320">
</p>

Pure HTML, CSS and vanilla JavaScript. No framework, no build step, no backend, no CDN. Designed mobile-first for Safari on iPhone, and polished on Android, tablets and desktop too.

---

## ⚠️ Before you start: everything is public

Your fork **and** your GitHub Pages site are public. Anyone can read `config.js` on GitHub, even without the link.
**Never put gift-card codes, booking numbers, addresses, phone numbers or other private data in this repository.** Describe the gift, and hand over the actual code privately.

The page includes `<meta name="robots" content="noindex">` so search engines won't list it, but that is not privacy.

---

## Quick start (3 steps)

1. **Fork** this repository (button at the top right of GitHub).
2. **Edit `config.js`** in your fork (you can do it directly in the browser with the ✏️ pencil icon): the letter, the gift title and description, colors and theme are all there and heavily commented.
   Optionally, edit the tab title and link preview at the top of `index.html` (keep them neutral: they show up *before* the gift is opened).
3. **Enable GitHub Pages:** *Settings → Pages → Build and deployment → Source: "Deploy from a branch" → Branch: `main` / `(root)` → Save*.
   After a minute your gift is live at `https://<your-username>.github.io/gift-in-a-link/`. Send that link! 💌

### Try it locally

```sh
python -m http.server
# then open http://localhost:8000
```

---

## How it works

The experience is an explicit state machine (`js/state-machine.js`):

| State | What happens |
|---|---|
| `intro` | A wrapped box and a sealed letter. Tapping the box makes it shake and highlights the letter: it won't open yet. |
| `letter` | The envelope opens, the letter slides out with floating hearts. A button closes it. |
| `unlocked` | The box wiggles and sparkles: now it can be opened. The letter can be re-read. |
| `opening` | The ribbon unties, the lid pops off, and the **theme** takes over with its transition. |
| `reveal` | The **theme** shows the gift card, with a button to replay everything from the start. |

```
index.html          markup, plus tab title / favicon / link preview (edit here)
config.js           ← everything you personalise
css/main.css        neutral styles (intro, letter, box)
js/main.js          orchestrator: config → page, animations, theme hand-off
js/state-machine.js the explicit state machine
js/hearts.js        floating hearts in the letter
js/theme-loader.js  theme API (GiftKit) and loader
themes/default/     the default theme (light + confetti, paper card)
```

---

## Themes

A theme controls **only** the opening transition and the gift screen. The intro and the letter always stay neutral, so a theme can never spoil the surprise. Theme files are preloaded while the intro is showing, but nothing is displayed until the box opens.

### Create a theme

1. Copy `themes/default/` to `themes/<your-theme>/` (lowercase letters, digits and dashes).
2. In `theme.js`, register it under the same name:

   ```js
   GiftKit.registerTheme('your-theme', {
     // OPENING — optional. Play your transition; resolve when the gift should appear.
     open(ctx) { return ctx.wait(800); },

     // REVEAL — required. Build the gift screen inside ctx.root
     // and place ctx.replayButton somewhere visible.
     reveal(ctx) {
       const title = document.createElement('h2');
       title.textContent = ctx.gift.title;
       title.tabIndex = -1;
       title.setAttribute('data-autofocus', ''); // receives focus after the reveal
       ctx.root.append(title, ctx.replayButton);
     },

     // Optional. Stop timers / animation frames before "replay".
     reset(ctx) {}
   });
   ```

3. In `theme.css`, scope **every** selector under `.theme-stage[data-theme="your-theme"]`, so the preloaded stylesheet can't affect the earlier screens.
4. Set `theme.name: 'your-theme'` in `config.js`.

**The `ctx` object**

| Property | Description |
|---|---|
| `root` | The full-screen theme container (empty, fixed, scrollable, safe-area padded). |
| `gift` | `config.text.gift` (eyebrow, title, description, message, …). |
| `options` | `config.theme.options`: anything your theme wants to make configurable. |
| `colors` | `config.colors`. Also available in CSS as `--color-*` variables. |
| `origin` | `{ x, y }`: viewport position of the box lid, to start effects from. |
| `reducedMotion` | `true` if the user prefers reduced motion: skip big movement. |
| `replayButton` | A ready-made, wired "replay" button to append to your screen. |
| `createCanvas(parent)` | Full-screen canvas, sharp on retina with the pixel ratio capped at 2. Returns `{ canvas, ctx, width, height, dpr, destroy() }`. |
| `wait(ms)` | Promise-based timeout. |

**Guidelines:** animate `transform` and `opacity`, keep particle counts modest, respect `ctx.reducedMotion`, let long texts scroll inside your card, and make it work at 320 px wide and on a landscape phone. If a theme fails to load or throws, a plain built-in card is shown instead, so the gift is never lost.

### Contribute a theme

New themes are very welcome! 🎉

1. Fork the repo and create a branch: `git checkout -b theme/<your-theme>`.
2. Add `themes/<your-theme>/theme.css` and `theme.js`, with a comment at the top of `theme.js` describing the effect and its `options`.
3. Keep it dependency-free (no external images, fonts or CDNs) and generic (no personal texts).
4. Test the whole flow, including "replay", on a phone-sized viewport and on desktop, with and without reduced motion, and check the console.
5. Open a pull request with a short description and, ideally, a GIF.

Bug fixes and improvements to the core are welcome too: please open an issue first for larger changes.

---

## License

[MIT](LICENSE)
