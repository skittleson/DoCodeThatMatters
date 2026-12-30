# Design System — Code That Matters

Source of truth for the blog (Astro site) and the ebook (`blog.epub`).
Aesthetic: **technical field journal** — typographic discipline, no decoration.
Since Dec 2026 the published site runs the **Build Wall** direction: the site
is organized as a builder's workbench ("this guy builds stuff") — photos of
physical work lead, dates are stamped metadata, sections are shelves of
finished projects, not a reverse-chron feed. The EPUB stays typographic-only.

## Site design system — Build Wall (approved Dec 30 2026)

**Aesthetic:** industrial workbench / evidence board — the bench, not the
feed. Stencil signage, evidence photos, stamped spec plates. The page reads
like the front of a machine shop; photography is the proof, nothing
decorates over it.

**Typography** (all OFL, self-hosted from `public/fonts/` — no CDN, fits
static GitHub Pages):

- **Display / signage:** Big Shoulders Display 700–900, all caps, tight
  tracking. Used ONLY for the hero sign and section headers. Confined so it
  stays loud-but-intentional.
- **Body / descriptions:** Chivo (400/700). Relieves the small-size strain
  Inconsolata had for post descriptions.
- **Machine text:** Inconsolata unchanged — dates, stamps, slugs, captions,
  code, admin surface. The identity anchor.

**Site palette** (tokens; EPUB keeps its own table below):

| Token | Dark | Light | Use |
|---|---|---|---|
| `bg` | `#0f1317` | `#f6f5f1` | Graphite ground |
| `surface` | `#171d24` | `#ffffff` | Tiles, plates |
| `surface-2` | `#1e2630` | `#efeee8` | Empty photo placeholders |
| `text` | `#d5dce3` | `#1a1a1a` | Titles, body |
| `muted` | `#7f8a94` | `#6b7280` | Stamped dates, captions |
| `accent` | `#39c5cf` | `#0b6e75` | Links, rules, hover only |
| `stamp` | `#e76f2f` | `#c65a1e` | **Safety orange — stamp paint only**: BUILD/NOTES tags, section stamps, photo corner marks. Never glowing, never a gradient. |
| `cream` | `#f2ede4` | `#f2ede4` | Tiny areas only: spec plates on photo tiles |
| `rule` | `rgba(213,222,227,0.14)` | `rgba(26,26,26,0.16)` | Hairlines |

One teal accent for links/rules (as before); safety orange is the single
functional addition and stays confined to stamps/tags. No second accent may
be introduced.

**Home page layout:**

1. **Hero (full-bleed, ~40–55vh):** newest physical build photo, edges
   darkened into the ground. Left-aligned stencil title + one-line sub
   ("48 field notes. Everything here got built."). No bio block, no kicker
   chip. Capped so the ledger begins immediately below the fold.
2. **Four bench sections** stacked vertically, stamped headers: Hardware
   Hacking · Local AI & Models · Home Automation · Engineering Notes.
3. **Asymmetric evidence board per bench:** one large 16:9 featured build +
   smaller tiles beside it. Each tile: photo, title (Chivo bold), one-line
   description, stamped plate bottom-right (date in Inconsolata muted +
   BUILD/NOTES tag). Benches are internally date-ordered.
4. **Contact/about demoted to a footer "shop card"** — one hairline-ruled
   block. No sidebar competing with the work.

**Motion:** minimal-functional only. Tile hover = 2px lift + border tint.
No scroll choreography, no entrance animations.

**Spacing:** 4px base; compact ledger rhythm (12–16px) inside benches,
generous (48–64px) between sections. Medium-high density — a shop index,
not a magazine.

**Departures from category norms (deliberate, approved):**

1. Full-bleed photo hero with stencil signage — personal tech blogs open
   with a text masthead; we open with a shop sign. Fastest proof of
   "this guy builds stuff."
2. Photo-first, grouped-by-build organization with dates demoted to stamped
   metadata — inverts the reverse-chron norm. The homepage answers "what did
   he make," not "what did he publish when."

**Risks accepted:** image-heavy homepage (hero capped, ledger below fold);
second accent (confined to stamps); return visitors lose the chronological
feed (mitigated by date-ordered benches); three font families to self-host
(all OFL; Big Shoulders confined to hero + section headers).

## Palette (EPUB — unchanged)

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
