# CLAUDE.md — Choonie Portfolio Site

## What This Is
Static portfolio site for Choonie Chang (Product Designer / Design Leader), built with **Eleventy (11ty)** and deployed to GitHub Pages. No frameworks, no build pipeline beyond 11ty.

## Source File Map

```
choonie/
├── .eleventy.js          # Config: passthrough css/js/images, input=src, output=_site
├── src/
│   ├── _includes/
│   │   ├── base.njk      # Inner page shell: loads shared.css + transition.css + pageCss, includes nav.njk + project-nav.njk + ba-slider.js + transition.js
│   │   ├── home.njk      # Homepage shell: canvas-based, overflow:hidden, loads home.js
│   │   ├── nav.njk       # Shared top nav (edit once, applies everywhere)
│   │   └── project-nav.njk  # Bottom prev/next case study nav
│   ├── pages/
│   │   ├── index.njk     # Homepage (layout: home.njk)
│   │   ├── viscovery.njk # Case study (layout: base.njk, pageCss: viscovery)
│   │   ├── hangie.njk    # Case study (layout: base.njk, pageCss: hangie)
│   │   ├── ics.njk       # Case study (layout: base.njk, pageCss: ics)
│   │   └── accupass.njk  # Case study (layout: base.njk, pageCss: accupass)
│   ├── css/
│   │   ├── shared.css    # All inner pages: layout, typography, components (metabar, persona-card, ba-slider, etc.)
│   │   ├── home.css      # Homepage only: canvas, hero text, project grid
│   │   ├── transition.css # Page transition overlay (clip-path, .transition-leaving, .transition-arriving)
│   │   ├── viscovery.css # Viscovery-specific overrides
│   │   ├── hangie.css    # Hangie-specific overrides
│   │   ├── ics.css       # ICS-specific overrides
│   │   └── accupass.css  # Accupass-specific overrides
│   ├── js/
│   │   ├── transition.js # Page transition logic (clip-path from left, "Choonie Chang" text, 400ms hold, sessionStorage flag)
│   │   ├── ba-slider.js  # Before/After image slider (drag handle, clip-path reveal)
│   │   └── home.js       # Canvas particle animation on homepage
│   └── images/           # Static assets, subfolders per project
└── _site/                # Build output — DO NOT edit directly
```

## Key Patterns

### Adding a New Case Study Page
1. Create `src/pages/{name}.njk` with frontmatter:
   ```
   ---
   layout: base.njk
   title: Page Title
   pageCss: {name}
   permalink: /{name}/
   nextTitle: "Next Case Study"
   nextHref: "/{next}/"
   nextImg: "/images/{next}/hero.jpg"
   ---
   ```
2. Create `src/css/{name}.css` for page-specific styles
3. Add images to `src/images/{name}/`
4. Update `project-nav.njk` if nav order changes

### Template Composition
`base.njk` loads: `shared.css` → `transition.css` → `{pageCss}.css` → inline script (transition flash prevention) → `nav.njk` → page content → `project-nav.njk` → `ba-slider.js` → `transition.js`

### CSS Architecture
- `shared.css` = all structural components used across inner pages
- Per-page CSS = visual overrides only (colors, spacing tweaks, page-specific sections)
- Breakpoint: **768px** — inner pages stack metabar/personas vertically, reduce padding 96px→20px
- Homepage uses `vw` units at desktop, switches to `px` at mobile

### Page Transition
- Mechanism: **clip-path** (not transform). White overlay clips in from left on click, shows "Choonie Chang" text, holds 400ms, navigates. On new page, clips out from left.
- Flash prevention: Inline `<head>` script checks `sessionStorage` and adds `transition-arriving` class before first paint.

### Before/After Slider (`ba-slider.js`)
- Container: `<div class="ba-slider">` with `.ba-before` + `.ba-after` + `.ba-handle`
- Used in Viscovery page for IA comparison

## Current State (as of 2026-08)

### Live pages — ALL FOUR case studies are complete and deployed (choonie.me)
- `/` — Homepage with canvas animation + text-row work list (no thumbnails yet)
- `/viscovery/` — Full case study (personas, before/after IA slider, task-manager video)
- `/hangie/` — Full case study (matching-engine trilogy diagrams; operator V1/V2 and AML flow removed from the page 2026-11-24, images kept in `images/hangie/` for the planned pricing-story rewrite; gallery section commented out pending screens)
- `/ics/` — Full case study (twin-layer architecture, three theme showcases, token pipeline)
- `/accupass/` — Full case study (rebranding process, design application, UX research)

### Languages (added 2026-11-25, not deployed yet)
- English pages stay at `/x/`. Traditional Chinese pages live in `src/pages/zh/` and publish to `/zh/x/`. `src/pages/zh/zh.json` sets `lang: zh` for the whole folder.
- A page that exists in both languages sets `altHref` (the other language's URL) in its frontmatter. That one field turns on the nav toggle, the `hreflang` links, and the redirect below. A page without `altHref` gets none of them.
- `_includes/lang-head.njk` (included by `base.njk` and `home.njk`): hreflang links, Chinese fonts (Noto Sans TC / Noto Serif TC), and the script that sends a first-time visitor on an English page to the Chinese one when `navigator.language` starts with `zh`. Clicking a toggle stores the choice in `localStorage.lang`, and that choice wins from then on. Chinese URLs never redirect.
- `css/i18n.css`: the toggle styles plus all Chinese typography, scoped to `html[lang="zh-Hant"]`. Chinese sizes and leading are set here, not in `shared.css`.
- Chinese copy comes from the `zh` column of the review pages in `../spec/case-studies/review/*.html`. Write Chinese pages from that master, not by translating the English page.
- Chinese pages so far: home, Hangie, ICS, Viscovery. Accupass has no Chinese page yet (its Chinese draft is unreviewed), so Chinese pages link to the English `/accupass/`.
- Text inside images is English in both languages.

### Pending Work
- Chinese page for Accupass; new YN page in both languages
- About page
- Hangie gallery screens (placeholders preserved in commented-out block in `hangie.njk`)
- Homepage presentation upgrade (text rows → visual cards) — under review 2026-08
- Convert `images/viscovery/task_manager.mov` to `.mp4`/`.webm` for cross-browser autoplay reliability

## Dev Commands
```bash
cd d:/Vault/10-projects/portfolio/choonie
npx @11ty/eleventy --serve   # local dev server
npx @11ty/eleventy           # build to _site/
```
