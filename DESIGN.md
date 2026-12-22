# Design System — Code That Matters

Source of truth for the blog (Astro site) and the ebook (`blog.epub`).
Aesthetic: **technical field journal** — typographic only, no decoration.
Mono headings + hairline rules + one teal accent read like an engineer's lab
notebook in any reader.

## Palette

| Token | Value | Use |
|---|---|---|
| `background` | `#0d1117` | Site + cover background |
| `accent` | `#39c5cf` | Bright teal — dark surfaces only (cover, site) |
| `accent-link` | `#0b6e75` | Darkened teal — links, rules, code borders on light pages (the bright teal is illegible on white) |
| `text-muted` | `#6b7280` | Dates, captions, meta |
| `rule` | `#d4d4d8` | Hairlines, table borders |

No CSS variables in EPUB CSS (Kindle strips them). No px in EPUB CSS — em only.

## Typography

- **Headings, meta, cover:** Inconsolata (OFL), embedded in the EPUB as
  `Inconsolata.ttf` + `Inconsolata.woff2` (converted from
  `public/fonts/Inconsolata.woff2` via fonttools; static, no variable axes).
  Weight 400 only — never fake-bold a single weight (e-ink smears synthetic bold).
- **Body (EPUB):** `font-family: serif` as a hint only. KDP requires body text
  to stay unforced so the reader's font/size settings win.
- **Code:** Inconsolata/monospace stack, `0.85em`, `white-space: pre-wrap`,
  teal left border instead of gray boxes.
- Cover title: Inconsolata, wide letter-spacing, all caps.

## Layout rules (EPUB)

- `text-align: left` on everything (Kindle force-justifies otherwise).
- No forced `color` on body text — keeps dark-mode readers legible.
- Headings: `margin: 1.6em 0 0.6em`; paragraphs `margin-bottom: 1em`.
- Images `max-width: 100%; height: auto`.
- Tables: `border-collapse`, 1px `#d4d4d8` borders, left-aligned cells.
- Blockquotes: italic + teal left border, no forced color.

## Chapter furniture

Each chapter gets: `page-break-before: always`, small-caps-style mono date
line ("June 2026", `0.75em`, `letter-spacing: 0.15em`, muted), then H1.
TOC entries carry a muted mono date column. A title page chapter (after the
cover, before the preface) sets the frame: book title, "Field notes from a
builder", "2016–2026", docodethatmatters.com.

## Cover

Programmatically rendered (`scripts/assets/epub-cover.png`, 1600×2560) with
PIL + Inconsolata TTF: `#0d1117` field, hairline teal frame, engineering
registration ticks at the four corners, mono title in `#39c5cf`, short rule,
"FIELD NOTES FROM A BUILDER" in white, author + URL in gray. Regenerate with
the render script in git history / this doc's companion; deterministic.

## Risks accepted

- Mono headings in a book (books use serifs) — deliberate: signals
  "builder's journal" instantly; costs a little gravitas against Apple
  Books' serif defaults.
- Teal-on-dark cover — stands out in a cream library; prints poorly in
  grayscale (acceptable: this is a free ebook).

## Admin / editor surface

The two private, noindex admin pages (`/admin/` list + auth, `/edit/` markdown
editor) use the same field-journal identity as the published site, so opening
the editor feels like stepping inside the journal — not a generic admin panel.
The editor's job is to disappear behind the writing.

- **One system, no second theme.** Same tokens as the public site: bg `#0d1117`,
  surface `#161b22`, text `#c9d1d9`, muted `#8b949e`, teal accent `#39c5cf`,
  hairline border `rgba(230,237,243,0.13)`, Inconsolata throughout. No
  throwaway admin palette.
- **Zen editing.** The CodeMirror surface is dark and full-bleed; markdown
  formatting characters recede to muted grey so the prose leads. On a mouse, the
  toolbar sits at 45% opacity until you hover or focus the editor (quiet until
  you reach for it). On touch there is no hover, so the toolbar is always full
  opacity — the fade lives only in `@media (hover: hover)`.
- **Buttons are ghost/outlined**, teal text + teal hairline, filling to solid
  teal on hover. Destructive (Logout, Cancel, Discard draft) steps down to muted
  or red, never competing with the primary Save.
- **Dark-only.** The editor is a working tool, not a reading surface — it does
  not follow the public site's light/dark toggle; `color-scheme: dark` always.

Implementation gotchas (both cost a real cycle to find, keep them here):
- Astro **scopes** a page's `<style>` by rewriting selectors with a
  `[data-astro-cid-*]` attribute. EasyMDE builds its CodeMirror DOM at runtime
  in client JS, so those nodes never carry the attribute and scoped editor rules
  silently never match. The edit page's style block must be `<style is:global>`.
- EasyMDE's bundled `easymde.min.css` has equal-specificity rules loaded after
  the page style. The editing surface, selection, and preview panes need
  `!important` to win the cascade tie.
- Verify with pixels, not grep: the page chrome themed fine while the editing
  surface stayed white — a grep for the palette passed a broken render twice.
- The same Astro scoping trap bit `/admin/` too: its `#add-new-fab`, `#post-search`
  and `.post-card` are built at runtime in JS, so scoped CSS silently missed them
  (FAB floated to the document bottom, cards had no border). Both admin pages now
  use `<style is:global>` — required whenever a standalone page styles runtime-built
  DOM.

## Mobile editing (phone-first for the admin surface)

The editor is used on a phone on the go, so `/admin/` and `/edit/` are tuned as
a thumb-first app, not a shrunk desktop page.

- **Viewport + PWA.** Both pages carry `viewport-fit=cover`, `theme-color`,
  apple/mobile web-app metas, an `apple-touch-icon`, and a dedicated
  `/admin-manifest.json` (scope `/admin/`, standalone, portrait) so they install
  to the home screen and launch app-like.
- **No iOS focus-zoom.** All inputs/textarea are `font-size: 16px` (below 16px,
  iOS zooms the whole page on focus). `touch-action: manipulation` kills the
  300ms delay; tap-highlight removed.
- **Safe areas.** Body padding and the sticky save bar add `env(safe-area-inset-*)`
  so nothing hides under a notch or the home indicator.
- **Reachable tools.** On mobile the formatting toolbar is ONE horizontally
  scrollable sticky row (44–48px targets) — wrapping was tried and ate a third of
  the screen. Save/Cancel are a sticky bottom bar with full-width buttons; the
  post list has a filter box, whole-card tap targets, and a floating `+` FAB.
- **Desktop unchanged.** Every mobile rule is inside `@media (max-width: 640px)`;
  the hover-only toolbar fade is inside `@media (hover: hover)`. Verify both
  viewports by pixels — a phone shot is the ground truth here.
