# Portfolio

Live at https://rudrasharma3.github.io/Portfolio/

Plain HTML, CSS and JavaScript. No build step, no framework, no cookies.

Continuing this work? The full project handoff (both sites, decisions, history, pending work) is in
[Freelance/HANDOFF.md](https://github.com/RudraSharma3/Freelance/blob/main/HANDOFF.md).

## Files

- `index.html`: the page. Prose sections (About, Receipts, Work, Credentials, Contact) are written here.
- `code/data.js`: projects, "How I work" cards, the GitHub archive, language counts and badges. Most edits happen here.
- `code/style.css`: design tokens at the top (light only: paper, sand, one green accent, Inter).
- `code/film/`: the scroll film at the top (see below).
- `code/script.js`: behaviour only (scroll reveals, nav, detail sheet, archive tabs, badge filter).
- `assets/film/`: the film's still pictures, and `page.jpg`, the picture of the opening that the factory builds.
- `assets/`: portrait, resume PDF, link-preview image (`og-image.png`, 1200×630), certificates.

## Scroll flow

Borrowed from the Yahin project: the opening plays once on load (name rises, a hairline draws in, then the rest),
sections fade and rise as they scroll in, a sticky column sits on the left while the right column scrolls,
projects alternate left and right as chapters, and each one opens a detail sheet that slides up (Esc or the backdrop closes it).
The contact section plays its own short sequence when it's mostly on screen. `prefers-reduced-motion` turns all of this off.

## Scroll film

Between the opening and About, one continuous 3D film plays as you scroll: a spoken question, a library, a storm of messy
data, one traced answer, a factory with guards, and a city of repositories whose lights write the name. Plain WebGL 2, no library.

- `engine.js`: the drawing kit (boxes, text, light, shadows, fog). `worlds.js`: the five worlds.
  `film.js`: the words (`scenes`), and how the worlds join and when. `player.js`: scroll position, chapter bar, sharpness.
- Everything depends only on the scroll position, so it also runs backwards. It starts loading after the page has loaded.
- **Still pictures instead** (`assets/film/*.webp`) for reduced motion, no JavaScript or no graphics chip.
  Test machines often have no graphics chip: add `?film` to the address to force the film, then `filmAt(8)` in the console jumps to a moment.
- The length is set twice: `STEP` in `player.js` and `.film-space` in `style.css`. Keep them matching.
- The table in the film is sample data and says so. Figures in the captions are the ones used elsewhere on this page.
- **New repo?** Also add it to `city.list` in `worlds.js`, and update the count in `film.js`. **Opening changed?** Retake `page.jpg`.
- **After changing a film file**, bump its `?v=` in every file that imports it, and `player.js` in `index.html`.

## Common edits

- **Add a project:** add an object to `PROJECTS` in `code/data.js`. `flow` draws the figure; mark one step with `1` to highlight it.
  Links open as `#p-<id>`, e.g. `/Portfolio/#p-vox`.
- **Add a repo to the archive:** add a line to `ARCHIVE` with the year the repo was created.
- **Add a badge:** drop `<slug>.png` in `assets/certificates/`, make `thumbs/<slug>.webp` (about 440 px wide), add a line to `BADGES`.
- **Private work:** overview only, marked private, no code link. In `ARCHIVE`, set `repo: null`.
- **Update numbers:** only use figures that appear in the resume or a public repo (or, for private work, that project's own records).
- **After changing CSS or JS:** bump the `?v=` number on the three `code/` links at the top and bottom of `index.html`,
  otherwise browsers that visited before keep using the old file for a while.

## Preview locally

```
python3 -m http.server
```

Then open http://localhost:8000/
