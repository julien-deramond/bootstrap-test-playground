# Pages and tools

## Layout

```text
index.html               Home: every page, with search and filters
pages/                   Starter screens (cheatsheet, dashboard, checkout and sign-in forms, product and pricing marketing), utility API checks, focus rings, state matrix, forced colors, print, the JavaScript API, Bootstrap in shadow roots, the layout pages (`layout-grid`, `layout-cssgrid`, `layout-containers`)
screens/                 Real app screens ported from shadcn/ui (dashboard, tasks, authentication, playground, cards, mail, music, login and signup blocks) and Primer React (settings), plus original kanban, products, forms and onboarding screens
kitchen-sink/            One page per component or form doc, with all of its docs examples (generated)
compare.html             Any page in two to four panes, side by side or stacked
matrix.html              One page or example under several configs, themes and directions
issues/<name>/           Issue reproductions (index.html + the three config files)
src/styles/              Working copy of the styles (see Customizing)
configs/<name>/          Saved configs; configs/default/ is Bootstrap's defaults
src/js/main.js           Example pages' entry: Bootstrap JS, demo wiring, config switcher, toolbar
src/js/generated/        The docs' demo wiring, snippets.js, copied by the kitchen sink sync (generated)
src/js/home.js           Home page: page search and the Configs section, without the toolbar
src/js/page-index.js     Page list and search, shared by the home page and the page switcher
public/                  Favicon, the early preferences script and the StackBlitz launcher of exports
scripts/                 npm scripts: configs, reproductions, updates, checks and audits, and their allowlists
tests/visual/            Visual regression suite (Playwright) and its baselines
tests/console/           Console crawl (Playwright) and its known issues
tests/smoke/             Interaction smoke tests (Playwright) and their known issues
tests/a11y/              Accessibility scan (Playwright and axe-core) and its known issues
docs/                    This documentation
```

Every `.html` file under `pages/`, `screens/`, `kitchen-sink/` and `issues/` is picked up automatically. There's no list to maintain.

## Finding pages

- **Home page**: search by title, description, tag, source or example heading, then narrow down with the sidebar's groups, upstream statuses and tags. Press <kbd>/</kbd> to focus the search, <kbd>Enter</kbd> to open the first result and the arrow keys to move through them. Filters live in the URL (`/?q=menu&tag=forms`, `/?status=reported`), so a filtered list can be shared. Reproductions show their upstream status, with links to their upstream issue and their tracking issue, and the sidebar's *Upstream status* filters them by it (see [Issue reproductions](#issue-reproductions)); the page switcher shows the status too. Switch between compact tiles and a denser list, and find recently viewed pages at the top. The sidebar's *Configs* (`/?group=configs`, or `/#configs`) lists the saved configs by category, applies one in a click, layers a *tokens only* one on top of it with its *Layer* button, and the search filters them too. The home page is playground UI, not a page under test: it has no toolbar and always renders with Bootstrap's defaults, following the system's color mode, whatever the toolbar preferences or URL parameters.
- **Page switcher**: press <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> on macOS) on any example page, or use *Search* in the toolbar. On the home page, it focuses the search field. A search that matches an example heading jumps straight to it, like `tool place` for the tooltip *Placement* example.
- **Previous and next**: the toolbar's <kbd>‹</kbd> <kbd>›</kbd> flip through the pages of the current group.

Both searches also take **class names and tokens**, to find where something is used:

- `btn-subtle` or `.btn-subtle` finds every page whose markup uses the class, the most uses first, and jumps to the first example that does. The start of a name works too while typing (`btn-sub`). A word without a dash matches a class (`btn`) only where it matches nothing else.
- `--alert-padding-x`, with or without `bs-`, or its start (`--alert-`), finds the pages using the classes that declare it, here `.alert`.

Each result lists what matched. The index keeps the Bootstrap classes, those named in Bootstrap's `dist/css/bootstrap.css`, built from the source under test (the `BOOTSTRAP_PATH` checkout's when set), and leaves out the playground's own chrome. A token maps to the classes whose rules declare it, so a global token like `--primary` finds nothing. On the home page, kitchen sink cards also link to their docs source.

Each page describes itself in its `<head>`, and the index picks it up:

```html
<title>Screens: Tasks</title>                             <!-- group prefixes like "Screens:" are dropped -->
<meta name="description" content="One line about the page.">
<meta name="playground-tags" content="table, forms, menu">
<meta name="playground-source" content="…" data-url="…">  <!-- see Real screens -->
```

Without a description, the header's lead paragraph (`.fs-lg`) is used. Every `<h2 id="…">` becomes a searchable example heading, and the Bootstrap classes in the markup, outside `data-playground-chrome`, become searchable classes. Kitchen sink pages are tagged `components` or `forms`. Give new pages a description and a few tags, reusing existing tags where they fit, so they stay easy to find.

## Native HTML elements

[`pages/elements.html`](../pages/elements.html) shows the HTML elements Bootstrap's reboot styles, with no Bootstrap class: sections, text, lists, tables, forms (every input type, `select`, `meter`, `progress`, in their disabled, read only, invalid, checked and indeterminate states), embedded content and interactive elements (`details`, an open and a modal `dialog`, a popover). Each group is written once and shown twice, in a light and a dark column (`data-bs-theme` on each), so `color-scheme` and `light-dark()` meet the browser's own controls. The *Bootstrap CSS* switch in the page's header, or `?css=none`, disables the shared stylesheets to show the same markup with the browser's defaults and see what the reboot changes. It belongs to this page: the toolbar's *Styles* menu has no such value.

## Forms matrix

[`pages/forms-matrix.html`](../pages/forms-matrix.html) puts every form control side by side so a change to a sizing, control or validation token is judged across all of them at once. A script at the end of the page fills one table per section from a data table: the rows are the controls (the nine text input types, color, file, range, select, multiple select, textarea, check, radio, switch, OTP, chips, combobox and datepicker), the columns the default, `xs`, `sm` and `lg` sizes. The sections are plain, floating label, input group (prefix, suffix, button), adorn (icon, text), valid and invalid with and without feedback, disabled, read only, required and right to left. A cell Bootstrap has no markup for shows *n/a*: form controls only have `sm` and `lg`, so the `xs` column only holds the input group's `btn-xs` button, and checks, radios, switches, ranges and chips have no size. Controls that start a script and a popup (OTP, chips, combobox, datepicker) only appear in the plain, invalid with feedback, disabled, read only and right to left sections, to keep the page light for the overlay and Tab walk checks. v6 has no required indicator class, so the required section only sets the attribute.

## Theme matrix

[`pages/theme-matrix.html`](../pages/theme-matrix.html) shows every component under every `.theme-*` color of the config, next to a "No theme" cell and a `.theme-reset` cell inside a themed container. The columns come from the compiled CSS, through the reader in [`src/js/theme-colors.js`](../src/js/theme-colors.js) that `pages/contrast.html` uses too: a theme color is a `.theme-<name>` rule that sets `--<prefix>theme-contrast` to the color's own `…<name>-contrast`, which leaves out the `theme-contrast`, `theme-subtle`, `theme-muted` and `theme-border` utilities. So `configs/brand` shows `brand` and `tertiary` and no `info` or `secondary`, and `configs/prefix-x` reads `--x-` tokens.

Each row names its Sass partial and whether that partial reads a `--theme-*` token. The list comes from `virtual:theme-partials` in `vite.config.js` ([`scripts/lib/themes.mjs`](../scripts/lib/themes.mjs), shared with `npm run audit-themes`), computed from the Bootstrap under test, so a `BOOTSTRAP_PATH` checkout or a `--pr` build gets its own. The page then measures each row: the colors, borders, outline and box shadow of its marked elements (and a pseudo-element or a component token where the color is drawn on one) in each themed cell, against the "No theme" cell. "Reacts to 7 of 8" names the colors that look like no theme, usually `primary`, the default most components fall back to. Every row also checks that the reset cell looks exactly like the "No theme" cell. Overlays (dialog, drawer, popover, tooltip, datepicker day) are static, already-open markup, and the controls in the cells are out of the tab order: the page compares colors, the keyboard walkthroughs cover the components.

A section below checks how themes nest: a theme on an ancestor, a child theme overriding it, `.theme-reset` under a theme, a link on a `.theme-contrast` surface, and a theme on `<body>`, which a control in the header sets for the whole page. The results are on `window.playgroundThemeMatrix`, and [`tests/smoke/theme-matrix.spec.js`](../tests/smoke/theme-matrix.spec.js) checks them on the default, `brand` and `prefix-x` configs.

## Token reference

[`pages/tokens.html`](../pages/tokens.html) lists every custom property of the loaded config: its scope (global, component, or helper and utility), the selectors and cascade layers that declare it, its default value, the selectors that read it, its live value in light, dark and the config's custom color modes, the flags of `npm run audit-tokens`, and a link to the kitchen sink example that uses a declaring class the most. Tokens are named like in the Sass source, without the prefix, so `configs/prefix-x` lists the same rows as `default`.

The rows come from the text of the stylesheets the page loaded, parsed with PostCSS and analyzed by [`scripts/lib/token-audit.mjs`](../scripts/lib/token-audit.mjs), the module `npm run audit-tokens` uses too, so the flags are the audit's, with the tracking issue or reason of their `scripts/known-tokens.mjs` entry, and "new" for one it doesn't know. They follow the toolbar's config, the working copy and `?css=dist`, and update without a reload when the toolbar swaps the stylesheets. The page doesn't walk the CSSOM for them: once a longhand overrides a shorthand written with `var()` (`border-color: var(--x)` then `border-bottom-color`), the CSSOM keeps the other longhands with an empty value and the read is lost. The default value and the Sass `file:line` of each declaration and read come from `virtual:playground-tokens` in `vite.config.js`, which compiles `configs/default` the way the audit does ([`scripts/lib/token-sources.mjs`](../scripts/lib/token-sources.mjs)). Only this page imports it. A token a config adds has no default, and the ones it drops are listed at the end.

Live values are measured in hidden probe elements, one container per color mode with its `data-bs-theme`, so the page itself never flips. A color token is resolved through `background-color` and shown with a swatch, since an unregistered custom property computes with `light-dark()` and `color-mix()` kept as written; any other token shows its computed value. A global token is measured on a plain element, a component token on an element built from the first declaring selector it can match (`.btn`, `kbd`, `[data-vc=calendar]`), and one declared only on a contextual selector (a combinator, a state, `:has()`) shows its declared value. The column of the mode in effect is highlighted. A config whose dark mode only follows `prefers-color-scheme` can't be measured per mode, and the page says so.

Rows sit in collapsed groups, by class family for component tokens and by the start of their name for the others, and a group renders its table when it opens, so the page stays light for the crawls. The filters (name or value, scope, read status, component) live in the URL, like `?scope=component&status=unread&component=btn`, and a filter other than the scope opens every group it leaves. Each row has the token's name as its `id`, so `pages/tokens.html#btn-padding-x` opens its group and scrolls to it. The results are on `window.playgroundTokens`, and [`tests/smoke/tokens.spec.js`](../tests/smoke/tokens.spec.js) checks them on the default, `pill` and `prefix-x` configs. The visual suite leaves this page out: its screenshot would be thousands of pixels tall and change with every token Bootstrap touches.

## Starter screens

Adapted from Bootstrap's own examples (`site/src/assets/examples/`). Like the real screens, each one credits its source with a `playground-source` meta tag (see below). They load the shared styles, so they show the working copy, or whichever config you pick in the toolbar.

The navbar examples are there too ([#67](https://github.com/julien-deramond/bootstrap-test-playground/issues/67)): `navbars` (every `expand` breakpoint, a container, centered links, and `nav-overflow` with and without menus), `navbars-drawer`, `navbar-static`, `navbar-fixed`, `navbar-bottom`, `drawer-navbar` (links that slide in from the side) and `masonry`. Masonry isn't part of Bootstrap, so `masonry` loads it from a CDN only with `?masonry=1`, or from its switch, and shows the cards in Bootstrap's grid alone otherwise.

The content and layout examples are there too ([#66](https://github.com/julien-deramond/bootstrap-test-playground/issues/66)): `starter-template`, `jumbotron`, `cover` (a full-height dark page), `sticky-footer` and `sticky-footer-navbar` (a footer pinned to the bottom of the viewport, with a fixed navbar and a drawer in the second). `album` (a collapsible header, a hero and a grid of cards with placeholder thumbnails), `blog` (a featured post, article typography, a table and a sticky sidebar) and `carousel` (a fixed navbar, an autoplaying `.carousel` with indicators and a play and pause button, then three columns and alternating featurettes) and `grid` (every breakpoint tier, equal, unequal and nested columns, mixed breakpoints, gutters and containers) follow. `grid` is the layout test page until [#75](https://github.com/julien-deramond/bootstrap-test-playground/issues/75) lands. The SVG placeholders come from `scripts/lib/placeholder.mjs`, and `blog` doesn't load the Playfair Display font, so its headings fall back to Georgia.

The `sidebars` example ([#65](https://github.com/julien-deramond/bootstrap-test-playground/issues/65)) lines up five sidebars: a dark and a light nav with a `.menu` on the profile link, an icon-only one with tooltips, collapsible groups and a list group. Its profile picture is an inline placeholder, not the GitHub avatar of the original.

The `headers` and `footers` examples ([#65](https://github.com/julien-deramond/bootstrap-test-playground/issues/65)) stack the header patterns (simple, pills, with buttons, dark with search, with an avatar `.menu`, with a logo `.menu`, double, with icons) and the footer patterns (logo and links, social icons, centered links, link columns, a newsletter form). The avatars are an inline placeholder, not the GitHub avatar of the original, and the footers' year is fixed at 2026 so the screenshots stay stable.

The `heroes` and `features` examples ([#65](https://github.com/julien-deramond/bootstrap-test-playground/issues/65)) are the two that ship pictures. Heroes shows six patterns (centered, centered with a screenshot, left-aligned with an image, a sign-up form, a bordered one with a cropped image, a dark one); features shows columns with icons, hanging icons, custom cards on photos, an icon grid and features with a title. Their images sit next to the pages (`pages/heroes-bootstrap-docs.png`, `pages/features-unsplash-photo-*.jpg`), and the card photos are set in `pages/features.css` instead of inline styles. The avatars of the cards are an inline placeholder, not the GitHub avatar of the original.

The `list-groups` and `breadcrumbs` examples ([#65](https://github.com/julien-deramond/bootstrap-test-playground/issues/65)) show five list group patterns (linked items with an avatar, checkboxes and radios, a to-do list, checkable radio cards, radio cards with the control on the side) and four breadcrumb patterns (text only, with a home icon, with chevron dividers, arrow-shaped). Compared with the originals, the item headings are `<h2 class="h6">` so the heading order holds, the secondary text uses `fg-2` instead of `opacity-50` and `opacity-75` so it keeps its contrast, each breadcrumb navigation has its own label, and the editable "Add new task" field keeps its focus ring. The avatars are an inline placeholder, not the GitHub avatar of the original.

The `buttons` and `jumbotrons` examples ([#65](https://github.com/julien-deramond/bootstrap-test-playground/issues/65)) finish the snippets. Buttons shows pill buttons in every theme, a full-width pair, buttons with an icon, disabled loading buttons and round icon-only buttons. Jumbotrons shows four: with an icon, a dashed placeholder with a close button, full-width and basic. Compared with the originals, each page has a visually hidden `<h1>` and the jumbotron titles are `<h2 class="h1">` so the heading order holds, and the indigo of the icon is a class in `pages/jumbotrons.css` instead of an inline style. The singular `jumbotron` page is a different example.

## Real screens

Modern application screens ported from [shadcn/ui](https://github.com/shadcn-ui/ui) (MIT): its examples (`apps/v4/app/(app)/examples/`, and `mail` and `music` from older commits of `apps/www/app/(app)/examples/`, since shadcn/ui removed them), the cards showcase from its home page, and its login and signup blocks. Each one is rebuilt with Bootstrap v6 components and utilities, and the little custom CSS they need sticks to Bootstrap's tokens. That way they follow the color mode, the direction, the *Primary* hue and the configs. Charts are inline SVG, so there's no chart library.

`screens/settings.html` is adapted from [Primer React](https://github.com/primer/react) (MIT) stories, the `SettingsPage` story of `SplitPageLayout` and two `FormControl` stories, to compare the [`primer`](../configs/primer/) config with Primer. GitHub's own pages are proprietary, so none is copied.

`screens/kanban.html` (a project board), `screens/products.html` (a product listing with filters), `screens/forms.html` (a settings page with a sidebar, a profile form and notification preferences) and `screens/onboarding.html` (a stepper, a one-time code input and a datepicker) are not ports: they model common app shapes with Bootstrap v6 components, so they carry no `playground-source`. They're meant as realistic test beds: the places where a screen needs custom CSS point to what Bootstrap is missing, and each screen lists its custom CSS in the comment at the top of its `.css` file.

To see how close Bootstrap can get to the originals, open them with the `shadcn` config (*Config* in the toolbar, or `?config=shadcn`). It configures Bootstrap with shadcn/ui's default theme: neutral palette, near-black primary, `.625rem` radius, Geist, 36px controls and outer focus rings. See [`configs/shadcn/`](../configs/shadcn/).

Each screen credits its source with a `<meta name="playground-source" content="…" data-url="…" data-license="…">` tag in its `<head>`. The toolbar then shows "Adapted from …" with a permalink to the shadcn/ui commit it was ported from, even when collapsed, and the home page lists it next to the page. Any other page adapted from elsewhere can use the same tag.

## Kitchen sink

`kitchen-sink/*.html` is generated from the live examples in the v6 docs (`site/src/content/docs/{components,forms}/*.mdx`), so it always uses the current markup. The npm package doesn't ship the docs, so regenerating needs a Bootstrap checkout:

```sh
npm run sync-kitchen-sink -- ../twbs/bootstrap   # or rely on BOOTSTRAP_PATH in .env.local
```

Don't edit these files by hand. They're overwritten on every sync, and so is `kitchen-sink/manifest.json`, a hash of each example's markup.

The sync also brings the docs' JavaScript along, so interactive examples work as they do on the docs site:

- `src/js/generated/snippets.js` is a copy of the docs' demo wiring, `site/src/assets/partials/snippets.js`: tooltips, popovers, static toasts, carousels, and the demos wired by id like the live toast or the accordion's "Expand all". `src/js/main.js` runs it on every page. It imports Bootstrap from `@bootstrap`, which `vite.config.js` points to `src/js/snippets-shim.js`, so it gets the build the toolbar picked (source or dist). When `snippets.js` imports a name the shim doesn't export, the sync says so: add it to the shim. An element the generator brings into an example from elsewhere in the MDX, like the live toast, carries `data-playground-attached`, and `main.js` moves it out of the example's frame while `snippets.js` runs, as it is on the docs site, so the live toast doesn't show at load like the static ones.
- A docs page with its own `<script>` blocks, written in the MDX's prose rather than in a code sample, gets them in `kitchen-sink/<section>-<slug>.js`, which the page loads after `main.js`. No components or forms page has one today.
- The sync then lists the hooks those scripts look for that the pages don't have (`Missing hooks: …`): the ids, classes and attributes of `getElementById()` and `querySelector()` calls, checked against every page for `snippets.js` and against its own page for a page script. A demo whose hook is missing does nothing here; most of them belong to docs sections the kitchen sink doesn't sync yet (#60).
- `src/js/examples.js` only keeps the playground's own wiring: the id demos of a reproduction's dark copy (ids ending in `-dark`), indeterminate checkboxes and empty links on the playground's own pages, and demo forms that never submit.

To see what a sync changed without reading 45 rewritten files, add `--report`:

```sh
npm run sync-kitchen-sink -- ../twbs/bootstrap --report
```

It writes `reports/kitchen-sink/report.md`: the examples added, removed and changed since the previous sync (the pages and the manifest as they were on disk), each changed one with the first words that differ, like `btn-ghost` -> `btn-outline`. A changed example can leave a screen that copies its markup out of date. The first sync, with no manifest yet, only writes it. The detector is the one behind [`updates/last-update.json`](bootstrap.md#what-changed-in-the-last-update) (`diffSections` in [`scripts/lib/last-update.mjs`](../scripts/lib/last-update.mjs)), so the two agree, and the nightly canary puts the report in its pull request. The dev server's resync of one page doesn't update the manifest.

An element that an example opens by id (`data-bs-target="#…"`) but that the MDX writes as raw HTML outside `<Example>`, like the sized dialogs of the dialog docs, is copied after the first example that targets it. When the target can't be found, the sync lists it with the skipped examples.

With `BOOTSTRAP_PATH` set, `npm run dev` watches those MDX files: editing one resyncs its page only, and Vite reloads it. When the list of pages changes (a page added, removed or renamed), every page is rewritten, like a full sync. The server's log says which files it wrote. The generator lives in [`scripts/lib/kitchen-sink.mjs`](../scripts/lib/kitchen-sink.mjs).

## Issue reproductions

```sh
npm run new-issue 42928                          # from configs/default (Bootstrap's defaults)
npm run new-issue pg-3 -- --config rounded-dark  # from a saved config
npm run new-issue pg-4 -- --config working       # from the working copy
npm run new-issue pg-5 -- --from kitchen-sink/components-tooltip.html#placement  # starting from a docs example
```

This creates `issues/<name>/` with an `index.html` and a copy of the config's three files, served at `/issues/<name>/`. Each reproduction **compiles its own copy of Bootstrap**, so its styles stay isolated from the shared files, from other reproductions, and from the toolbar's *Config* list.

`issues/` only holds bugs that aren't fixed. Once the fix is merged on `main`, the reproduction and its visual baselines are deleted (step 3 of the upstream workflow in [CLAUDE.md](../CLAUDE.md)). A bug that is already fixed gets no reproduction, even when the upstream issue is still open. An open pull request isn't a fix: its reproduction stays, and is the page to test it on.

The page's header comes from two `<meta>` tags, which `new-issue` fills in and [`src/js/reproduction.js`](../src/js/reproduction.js) renders:

- `<meta name="playground-upstream" content="twbs/bootstrap#42754" data-status="reported" data-tracking="julien-deramond/bootstrap-test-playground#12">`: the upstream issue or pull request, a status badge and the tracking issue. `data-status` follows the tracking issue's label: `unreported` (`upstream`), `reported` (`upstream-reported`) or `fixed` (`upstream-fixed`). A numeric name starts as `reported` with its upstream link, `pg-<n>` as `unreported` with its tracking issue. After that, the tooling keeps it in line with the label: `npm run check-issues` updates `data-status`, and fills an empty `content` with the item of the tracking issue's first *Reported upstream: twbs/bootstrap#n* comment ([`scripts/lib/repro-status.mjs`](../scripts/lib/repro-status.mjs)). The nightly canary runs it and commits the pages with the update, and the weekly status sweep opens a pull request with the pages its relabeling changes (see [Weekly status sweep](bootstrap.md#weekly-status-sweep)). A `content` already there stays: the page may name a pull request on purpose. The home page and the page switcher show the status, and the home page filters by it.
- `<meta name="playground-bootstrap" content="<sha>">`: the Bootstrap commit it was reproduced on. The header shows it next to the commit the page renders with now, which tells whether an update came in since.

`new-issue` and `import-issue` also record the config the style files were copied from, in `<meta name="playground-config" content="no-shadows">`. The header doesn't show it. `npm run audit-tokens` reads it, so the known findings of that config also apply to the reproduction (see [Auditing tokens](audits.md#auditing-tokens)).

The markup under test goes in the `data-playground-repro` block, shown in light and dark side by side. The dark copy is a clone, made before the page's own scripts run, with `-dark` added to its ids, to the references to them (`for`, `aria-*`, `href="#…"`, `data-bs-target`…) and to its radio and `<details>` names. The playground's demos wired by id, like the live toast, work in both copies. A switch shows the markup once instead, in the toolbar's color mode, and the choice is remembered. Remove the attribute when the markup needs the whole page. A comment at the top of the template lists what the tracking issue needs, from CLAUDE.md.

`--from` copies a kitchen sink example into the reproduction: its markup, the classes of its example frame, its tags and a link to it in the steps. It takes the page and the example's id (its heading's anchor), as a path, `components-tooltip#placement`, or the URL from the playground. An unknown id lists the page's ids. A few examples need the kitchen sink's own frame styles, like `bd-example-drawer`, which shows drawers in place: the page then loads `kitchen-sink/kitchen-sink.css` too, with a comment, since those styles aren't Bootstrap's.

To share a reproduction, link to its page on the deployed playground or its folder on GitHub, or export it (see [Exporting a reproduction](#exporting-a-reproduction)).

### Assertions

A reproduction can say what "fixed" looks like, in an `assert.js` next to its page:

```js
// issues/42754/assert.js
export const environment = { viewport: { width: 1280, height: 600 } }  // optional

export async function assert() {
  const sheet = document.getElementById('sheetStart')
  // open it, measure it…
  return { pass: Math.round(sheet.getBoundingClientRect().left) === 0, details: '…px from the left edge' }
}
```

`npm run check-issues [-- <name>...]` opens every reproduction in headless Chromium, with the dev server, and calls its `assert()` in the page once Bootstrap is on `window.bootstrap`, the document is loaded and a non-default config has swapped its styles in. The function returns `pass: true` when the bug is gone, `false` while it's there, `null` when the environment can't tell (`details` says why), and a one-line `details` with what it measured, which the table shows. The dark clone is there too: `document.querySelector` and `getElementById` reach the light copy, with the original ids. An optional `environment` export sets the viewport and emulates `forcedColors`, `colorScheme` or `reducedMotion` before the assertion runs. Keep the assertion to the bug itself: a check stricter than the upstream fix never passes.

A bug that needs the keyboard, a click, or a forced pseudo-class gets a Playwright spec instead, `issues/<name>/repro.spec.js`, which `npm run new-issue <name> -- --spec` creates from a template. It builds on the `repro` fixture of [`tests/issues/fixtures.js`](../tests/issues/fixtures.js):

```js
import { expect, test } from '../../tests/issues/fixtures.js'

test('a chip focused from the keyboard shows a focus ring', async ({ page, repro }) => {
  await repro.open()                                  // ?chrome=0&freeze, Bootstrap and the config's styles in
  await page.locator('[data-playground-repro] input').first().click()
  await page.keyboard.press('Shift+Tab')
  const outline = await page.locator('.chip').last().evaluate(chip => getComputedStyle(chip).outlineStyle)
  await repro.screenshot('focused chip')              // attached to the report
  repro.verdict(outline !== 'none', `outline-style: ${outline}`)
})
```

`repro.verdict(pass, details)` records the same verdict as `assert()`, and `repro.expectFixed(details, assertions)` turns failed `expect` calls into a false verdict, so the assertions describe the fixed behavior. `repro.forcePseudoState(locator, ['hover'])` forces pseudo-classes through the DevTools protocol, so the `issues` project is Chromium only. A false verdict is the expected state and the test passes; a true one means the fix landed, and the test fails with the step to take. A spec that throws fails like any test, so a broken spec never passes for a fixed bug. The specs run as the `issues` Playwright project, `npm run test:issues`, on a build like the other suites; the Chromium job of [`smoke.yml`](../.github/workflows/smoke.yml) runs them on every pull request and every night. `check-issues` runs a reproduction's spec, against its own dev server, instead of its `assert.js` when it has one.

The table has one line per reproduction, with its tracking issue and label, read with the GitHub CLI (`--no-gh` skips that). Each page's `data-status` is then updated to follow the label, and the command lists the pages it changed:

- **PASS**: the fix landed. Check the page by hand, then follow step 3 of [Upstream issue tracking](../CLAUDE.md#upstream-issue-tracking): the command prints its `gh` commands, the `git rm` of the reproduction and its visual baselines, and the allowlists that still reference the issue.
- **FAIL**: still broken, the expected state. With a closed tracking issue, the bug is back or was never fixed.
- **SKIP**: the assertion can't tell here, for example when it needs classic scrollbars, which headless Chromium has on Linux, not on macOS.
- **NONE**: no `assert.js` and no `repro.spec.js`.

The exit code is 1 when a reproduction passes, errors, or fails with a closed tracking issue. The nightly canary runs it, so a fix that lands upstream shows up in its report the next morning as a stale entry, and the status sweep gets the same answer from the tracker a few days later.

### Exporting a reproduction

Upstream maintainers want a reproduction they can open without cloning this repository, which needs Vite, Sass and the playground's scripts. Each reproduction exports itself two ways, from the toolbar's panel on its page (*Export HTML*, *Open in StackBlitz*) or from the command line:

```sh
npm run export-issue 42754         # one or more reproductions
npm run export-issue -- --all
```

- **One HTML file** (`dist/exports/42754.html`, *Export HTML*): the markup of `?chrome=0`, without the toolbar and the playground's scripts, and the page's own scripts. A paragraph of the chrome that a script writes to, like *Measured here*, stays. The styles are Bootstrap's `dist/css/bootstrap.min.css` from jsDelivr, at the same `main` commit, when the config is Bootstrap's defaults (`main.scss` and `_custom.scss` as in `configs/default/`), or the reproduction's own compiled copy, inlined, otherwise. What `tokens.css` adds to the template is inlined after them. The JavaScript is the commit's `dist/js/bootstrap.bundle.min.js` from jsDelivr, on `window.bootstrap` like in the playground, with tooltips and popovers initialized when the page has some. A comment at the top says what the page reproduces, the upstream issue, the commit and where the styles come from. Root-relative links point to the deployed playground.
- **A Vite + Sass project** (`dist/exports/42754/`, *Open in StackBlitz*): the same page with the reproduction's `main.scss`, `_custom.scss` and `tokens.css`, the playground's `postcss.config.js` and `.browserslistrc`, and a `package.json` that installs Bootstrap from a tarball of the commit, so it compiles from the commit's source like the playground does. `npm install && npm run dev` runs it locally. The toolbar opens it in StackBlitz through [`public/open-in-stackblitz.html`](../public/open-in-stackblitz.html), which posts it to StackBlitz's POST API: a page of its own, because an imported reproduction's Content-Security-Policy blocks forms to other sites. `dist/exports/42754-stackblitz.html` does the same from the command line.

The dev server makes both on request, from the current files, at `issues/<name>/export.html` and `issues/<name>/stackblitz.json`; builds write them next to every reproduction, so the toolbar's buttons work on GitHub Pages too. The exports load Bootstrap from GitHub by its commit: with a `BOOTSTRAP_PATH` checkout, push the commit first, and uncommitted changes aren't in them (`export-issue` and the dev server's log say so). An unreviewed import isn't exported. `npm run build` empties `dist/`, `dist/exports/` included. The library is [`scripts/lib/export-issue.mjs`](../scripts/lib/export-issue.mjs).

### Importing an upstream issue

```sh
npm run import-issue 42754                    # an issue, with the default config
npm run import-issue 42970                    # a pull request: its code, or the code of the issue it closes
npm run import-issue 42754 -- --config pill   # from a saved config
```

`import-issue` reads the issue with the GitHub CLI and creates `issues/<n>/` like `new-issue <n>`, then fills it in:

- **The header and steps**: the issue's title, its first paragraph of prose as the description (a bare `v5` before a code block, or a word or two, doesn't count; without any, the title), the version it was reported on (the issue form's answer, and the commit a CDN link pins), its live demos (CodePen, StackBlitz, JSFiddle…) as links, and its "Expected behavior" and "Actual behavior" lines.
- **The code** of its "Reduced test cases" section, or of every code block when that section has none. A block's language comes from its fence (`html`, `css`, `scss`, `js`…), or from its content when the fence has none. Logs and shell sessions are left out. The markup goes in the reproduction block, CSS in `tokens.css` (unlayered, as in the issue), a Sass `@use "bootstrap/scss/bootstrap" with (…)` in place of the one in `main.scss`, other Sass in `_custom.scss`. A whole HTML document gives its body, its `<style>` and its scripts. The Bootstrap files it loads from a CDN are dropped: the page compiles its own.
  - When the issue shows the same case for several versions, `v5` before one block and `v6` before the next, only the v6 blocks are imported.
  - JSX (React-Bootstrap's `<Form.Group className="…">`) isn't HTML, whatever its fence says: it stays text, in the inert script with the JavaScript.
  - An id the markup uses twice is reported: the page's dark clone adds `-dark` to every id, so each one has to be unique.
  - Without markup (an issue without code, or a pull request, whose changes are in its diff), the reproduction block keeps the template's placeholder button, and a comment there says so and names the kitchen sink pages of the components the title mentions.
- **The tags**: the kitchen sink pages of the components the markup uses and of those the title names (`popovers`, `FloatingLabels`), `javascript` for an issue with scripts or the `js` label, and `a11y` for the `accessibility` label.

The playground tests v6. An issue labeled `v5` (or `v4`, `v3`), or reported on a 5.x version, without a `v6` label is refused, unless `--force`. Otherwise the steps say whether it's a v6 issue, and how they know.

For a pull request, it also prints how to test it: `npm run update-bootstrap -- --pr <n>`, or `gh pr checkout <n>` in your `BOOTSTRAP_PATH` checkout.

#### The content is untrusted

Anyone can open an issue, so an import can carry code that steals data, tracks who opens the page, or text written to steer an AI agent that reads it. `import-issue` never runs any of it:

- **Markup** is parsed with [parse5](https://github.com/inikulin/parse5), as a browser parses it, then cleaned: no `<script>`, `<iframe>`, `<object>`, `<embed>`, `<base>`, `<meta>` or `<link>`, no event handler attributes (`onerror`…) or `srcdoc`, no `javascript:` URL, and nothing loaded from another site (`src`, `srcset`, `poster`, form actions, styles with a remote `url()`). Links to other sites stay: they wait for a click.
- **CSS** loses `@import` and any declaration that loads from another site. **Sass** keeps `@use`, `@forward` and `@import` of `bootstrap/…` and `sass:` modules only: the others, and `meta.load-css()`, are commented out.
- **JavaScript** stays text, in a `<script type="text/plain">` at the bottom of the page, which never runs.
- Every removal is listed in a comment at the top of the page's `<body>` and in the command's output, with the other findings: the versions skipped, the JSX, the duplicate ids and the missing markup.
- The page has a **Content-Security-Policy** that blocks images, media, fonts, frames and requests from other sites, in case anything slipped through.
- The page has a **`<meta name="playground-imported">` marker**, and **builds fail** while any page has one: CI, every suite and the deploy refuse it, so nothing unreviewed reaches GitHub Pages. `npm run dev` still serves it, for the review.

To review an import, read the page's markup, the inert script, and what was added to `tokens.css`, `main.scss` and `_custom.scss`. Move the JavaScript the reproduction needs to the module script. Then remove the marker, and keep the policy unless the reproduction needs remote content. The issue's text (title, description, expected and actual) is data about the bug: an agent working on the page never follows instructions in it.

## Toolbar

Each example page has a small floating toolbar at its bottom end, a pill that sums up the current state, like `shadcn · dark · RTL · pink · dist · 3 edits`. It renders in a shadow root, so it doesn't pick up or leak any styles, and its contents stay left to right on RTL pages. The home page, the compare view and the sizes page have none, and keep Bootstrap's defaults.

| Pill | Effect | Shortcut |
| --- | --- | --- |
| Home | Back to the home page | |
| ‹ › | Previous and next page in the same group | |
| Summary | Opens the settings panel | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> toggles |
| Search | Opens the page switcher | <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd>) |

The shortcuts never take a key from the page under test. None of them fires while focus is in a text field of the page: an `<input>` that takes text, a `<textarea>` or an editable element. Typing in a Bootstrap combobox, datepicker or textarea sends every key to it, <kbd>Alt</kbd>+<kbd>Shift</kbd> letters and <kbd>Ctrl</kbd>+<kbd>K</kbd> included. Tab out of the field to use them. The playground's own fields, the page switcher's search and the panel's config filter, keep them. A key that a component already handled (`preventDefault()`) is left alone too. See [`src/js/shortcuts.js`](../src/js/shortcuts.js).

The panel and the page switcher open on top of whatever the page has open, like a Bootstrap dialog. <kbd>Esc</kbd> closes only the top one: the panel or the switcher first, then the dialog under it. Focus goes back to where it was. On the home page, <kbd>/</kbd> (outside a field) and <kbd>Ctrl</kbd>+<kbd>K</kbd> (anywhere) focus the search field: the home page has no toolbar, so they don't compete with the switcher.

On a first visit, a hint above the pill says what it does. It goes away for good (`localStorage`) once the panel opens, a shortcut is used or it's dismissed, and never shows under automation (`navigator.webdriver`), so tests and screenshots don't see it.

The settings panel is a modal dialog, a bottom sheet on small screens. It closes on <kbd>Esc</kbd> and on a click outside it, and stays open from page to page until it's closed, for the browser session.

| Panel | Effect | Shortcut | URL override |
| --- | --- | --- | --- |
| Color mode | Auto (system), Light or Dark, through `data-bs-theme` on `<html>`, plus the custom modes of the current config, like *Sepia* with `configs/color-modes-custom/` | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd> cycles | `?theme=dark`, `?theme=sepia` |
| Direction | LTR or RTL, through `dir` on `<html>` | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>D</kbd> toggles | `?dir=rtl` |
| Language | `lang` on `<html>`. *Auto* follows the direction, as Bootstrap's RTL docs do: `ar` in RTL, the page's own `lang` (`en`) in LTR. Or `en`, `ar`, `he`, `ja` or `th`, whatever the direction. `lang` changes the quotes of `<q>`, `hyphens: auto` and the font the browser picks for text the stack's fonts don't cover. The URL takes any language tag, like `?lang=fr` | | `?lang=ar` |
| CSS, JavaScript | *Source* compiles Bootstrap from `scss/` or `js/src/`, *Dist* loads `dist/css/bootstrap.css` or `js/dist/`, built from the same source, (see [Where Bootstrap comes from](bootstrap.md#source-or-dist)) | | `?css=dist`, `?js=dist` |
| Primary | Remaps the `--bs-primary-*` tokens to another hue at runtime | | `?primary=teal` |
| Edit tokens | Opens the [token editor](#token-editor) | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> toggles | |
| Font | Sets `--bs-body-font-family` inline on `<html>` to system UI, Noto Serif, Inter, Roboto Condensed, Noto Sans Arabic or Noto Sans JP, so button, input and chip heights show how they follow font metrics. It wins over a config's own font, and the monospace font stays the config's. The fonts are self-hosted ([`public/fonts/`](../public/fonts/README.md)), and load only once one is picked. Noto Sans JP holds the kana and a few hundred common kanji, so rarer ones fall back to the system font | | `?font=inter`, `?font=noto-sans-jp` |
| Text size | 100%, 125%, 150%, 200% or 62.5%, as `font-size` on `<html>`, so every `rem` follows it (WCAG 1.4.4 asks for 200%). 62.5% only shrinks the text on top of any config: it doesn't rescale the tokens the way the `root-62-5` config does | | `?fs=200` |
| Zoom | 100%, 125%, 150% or 200%, as CSS `zoom` on `<body>`, a stand-in for the browser's zoom. It differs from it: the viewport keeps its width, so media and container queries don't react. The toolbar, the page switcher and the breakpoint badge keep their size. For real zoom, resize the viewport or change the device scale factor, as the visual suite does | | `?zoom=150` |
| Show breakpoint | Shows a badge at the bottom start of the page with the active breakpoint's name and the viewport width. It reads the `--breakpoint-*` tokens at runtime, so it follows a config that renames, adds or removes breakpoints (`?config=breakpoints-custom` shows `tablet` and `3xl`, not `md` and `2xl`). It stays on from page to page for the browser session, and is hidden by `?chrome=0` and `?embed` (see [`src/js/breakpoint-indicator.js`](../src/js/breakpoint-indicator.js)) | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> toggles | |
| Inspect tokens | Click an element, or press <kbd>Enter</kbd> on the focused one, to see the tokens that style it. For each property that reads a token, like `padding`, the panel shows the used value and every token's chain end to end, with the selector and cascade layer that declare each link: `--bs-btn-padding-x` on `.btn-sm` in `@layer components`, then `--bs-btn-input-sm-padding-x` on `:root`, unlayered, then `.625rem`. The winning declaration follows the cascade (inline, unlayered, layers, specificity, source order), and a link whose value doesn't match what the browser computes is flagged. Rules for `:hover`, `:focus-visible`, `:active` and pseudo-elements get their own groups, and the panel names the `.theme-*` class in effect and the custom property prefix, so `prefix-x` and `prefix-none` work too. Each token links to its row on the [token reference](#token-reference). *Copy as CSS* copies a rule for the declaring selector with the current value, to paste in a config's `tokens.css`, and *Edit* leaves the mode and opens the token in the [token editor](#token-editor): a root token in its Root tab, a component token, in a state group too, in its Component tab. It reads the stylesheets again after a config or *Dist* switch. <kbd>Esc</kbd> leaves the mode (see [`src/js/token-inspector.js`](../src/js/token-inspector.js), and [`src/js/tokens/rules.js`](../src/js/tokens/rules.js) for the rule walker) | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>I</kbd> toggles | |
| Show tab order | Numbers every tab stop of the page in the order <kbd>Tab</kbd> visits them, with positive `tabindex` in orange, for a manual review of focus order. It follows opening menus and dialogs, and stays on from page to page for the browser session (see [`src/js/tab-order.js`](../src/js/tab-order.js) for what counts as a stop) | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd> toggles | |
| Config | Swaps the working copy for a saved config, the base. Configs are grouped by category, with a filter, their description, a *tokens only* badge and their known gaps (see [`configs/README.md`](../configs/README.md#saved-configs)). A *tokens only* config also has a *Layer* checkbox, which adds its `tokens.css` on top of the base, after the layers already there; the pill then shows `square + dark-first`, and the color mode list takes every part's custom modes. A base that changes the prefix takes no layer (see [`src/js/config-composition.js`](../src/js/config-composition.js)) | | `?config=<name>`, `?config=square+dark-first` |
| What … changes | Lists the tokens the current config changes compared with `default`, global ones first, then per selector, like `npm run diff-config`. With the CSS from dist, only what its `tokens.css` changes. Hidden with `default` and on pages that compile their own styles (see [What a config changes](../configs/README.md#what-a-config-changes)) | | |
| Copy link | Copies the page's URL with the current choices as URL overrides | | |
| Export HTML, Open in StackBlitz | On an issue reproduction: downloads it as one HTML file, or opens it in StackBlitz as a Vite project (see [Exporting a reproduction](#exporting-a-reproduction)) | | |
| Compare | Opens the current page in the compare view | | |
| Reset | Back to Bootstrap's defaults, and drops the current page's token edits | | |

Toolbar choices are saved in `localStorage` and applied before first paint by `public/playground-prefs.js`. URL parameters override them for that view only, without saving, which makes links like `/pages/dashboard.html?theme=dark&dir=rtl` shareable. `window.bootstrap` is available in the console on every page.

### Token editor

The token editor has two tabs. *Root* edits the root tokens of the page live: the unlayered `:root` tokens of the loaded config, grouped like Bootstrap's `scss/_root.scss` (body, border, shadows, focus, forms and button sizes, font sizes and weights, theme colors, backgrounds, foregrounds and borders, spacers, radii, breakpoints, and Other for the rest). The palette steps (`--blue-500`) aren't in it: Bootstrap computes each one from `$colors` at compile time, so an edit would move that step only. Values can still point to them, like `var(--teal-600)`.

Each token gets a control for its kind: a swatch and suggestions from the palette for colors, a light and a dark field for `light-dark()` pairs, a number and a unit for lengths (with a slider for spacers and radii), a number, or a list of keywords. Every token keeps a raw text field, which takes any CSS value. *Remint from a hue* sets every key of a theme color at once, the way the toolbar's primary hue does. A note says when a runtime edit can't move something: `--spacer` doesn't rescale `--spacer-1` to `--spacer-12` ([#333](https://github.com/julien-deramond/bootstrap-test-playground/issues/333)), the spacing and rounded utilities and the gutters write the Sass values ([#332](https://github.com/julien-deramond/bootstrap-test-playground/issues/332)), the breakpoints move no media query, and `--shadow-strength` has its own value in dark mode, which an edit replaces.

Unlike the settings panel, the editor isn't modal: the page stays usable while it's open, so you can watch a slider move every button. It's a side sheet, a sheet above the pill on small screens, and closes on <kbd>Esc</kbd>, which clears the filter first. It stays open from page to page for the browser session. The token inspector opens it on one token: most chains end on a root token, like `--bs-btn-input-padding-x` under `--bs-btn-padding-x`, and that step has an *Edit* button.

Edits are saved in `localStorage` per config: `working` for `src/styles/`, the config's name, a composition like `square+dark-first` (however its URL spells the `+`), or the reproduction's folder on `issues/` pages, which compile their own styles. `public/playground-prefs.js` applies them before first paint as inline custom properties on `<html>`, with the config's prefix (`--x-` on `configs/prefix-x/`), after the primary hue, so an edit wins over it. The pill counts them, since screenshots and bug reports start from it. *Copy link* doesn't carry them, and `?embed` and `?chrome=0` views don't apply them, so the compare and matrix panes keep showing the saved configs.

*Component* edits the tokens a component rule declares, like `--btn-padding-x` on `.btn, .btn-link, .btn-icon, .btn-solid, .btn-outline, .btn-subtle, .btn-text`. Type or pick the rule's selector, or use *Edit* on a component token in the token inspector, which opens the tab on the whole rule that declares it. The part of the list that matched the inspected element (`.btn-solid`) is offered as a narrower target. The whole list is the default because it's what `$button-tokens` reaches, so the live edit and the `with ()` export change the same elements. Tokens named for a state (`--btn-hover-*`, `--btn-active-*`, `--btn-disabled-*`) get their own group.

Each row lists the other rules that set the same token, like the size rules `.btn-sm` and `.btn-lg` for `--btn-padding-x`, or the variant rules and `.btn-link` for `--btn-color`. Any of them can be picked as a target. A token that reads a root token links to it in the Root tab. Tokens an edit can't reach are read-only, with the reason: the ones in `@layer helpers` or `utilities`, which come after `custom` on purpose (`.icon-link`, `.vstack`, the `.theme-*` classes), and unlayered ones like `.fade` and `.collapse` ([#149](https://github.com/julien-deramond/bootstrap-test-playground/issues/149)).

Component edits go in a `<style id="playground-token-edits">` as `@layer custom { … }`, the convention of `src/styles/tokens.css`, rather than inline styles, which would only reach the elements on the page when the edit was made. In that layer, an edit wins over every rule of `components`: editing `--btn-padding-x` on the button list changes small and large buttons too, and editing `--btn-color` recolors every variant. `public/playground-prefs.js` writes the style before first paint, before Bootstrap's stylesheets, so it starts with the page's layer order: alone, `@layer custom` would declare `custom` first, as the weakest layer. The editor reads that order from the loaded stylesheets and stores it with the edits, like the prefix. The style then moves to the end of `<head>`, so it also wins over a config's own `@layer custom` rules of the same specificity. A rule missing from the loaded CSS (another config, a Bootstrap update) keeps its edit, listed as unmatched.

The editor exports the edits, root and component, two ways:

- **tokens.css**: a `:root` block with unprefixed names, then the component edits in `@layer custom`, with a comment naming the rules each one wins over. Pasted at the end of a config's `tokens.css`, it renders like the live edit.
- **Sass `with ()`**: each token goes through the map that owns it, because `_root.scss` writes its generated tokens after merging `$root-tokens` ([#334](https://github.com/julien-deramond/bootstrap-test-playground/issues/334)): `$radii` for `--radius-5`, a whole `$theme-colors` entry for `--primary-bg`, a whole `$font-sizes` entry for `--font-size-lg`, the whole `$shadows` map for `--box-shadow-sm`, and `$root-tokens` for the literal tokens like `--body-font-size`. The entries and maps that would lose their other keys are completed from the loaded config. A component edit goes in the map that writes its rule, `$button-tokens: (--btn-padding-x: …)`, which merges per key. `virtual:playground-token-maps` in `vite.config.js` gives the map of each rule, from the same compile of `configs/default` as the [token reference](#token-reference) ([`scripts/lib/token-maps.mjs`](../scripts/lib/token-maps.mjs)). Size, variant and state rules, and a part of a selector list, have no map: the block says to keep them in `tokens.css` and names the Sass file they come from. When other rules set an edited token again, like the variants for `--btn-color`, the block says they keep their value in the Sass build, while the live edit changed them. Comments in the block say where the Sass and the runtime paths differ ([`scripts/known-equivalence.mjs`](../scripts/known-equivalence.mjs)), when the config already has a `with ()` to merge it into, and that a composition's layers stay in their own `tokens.css`.

On the dev server only, *Save as config* writes the config being viewed, with the `tokens.css` of its layers, then the edits, appended to its `tokens.css`, as `configs/<name>/` (see [Saving from the browser](../configs/README.md#saving-from-the-browser)). The GitHub Pages build has the exports alone.

## Screenshot and embed flags

More URL parameters change what a page shows, for screenshots, embeds and visual tests. They combine, as in `/kitchen-sink/components-tooltip.html?chrome=0&section=placement&freeze`.

| Parameter | Effect |
| --- | --- |
| `?embed` | Hides the toolbar. The compare view uses it for its panes. |
| `?chrome=0` | Hides the toolbar and the page's own playground UI: every element marked `data-playground-chrome`, like the kitchen sink header, navigation and example headings, or the header and steps of a reproduction. Only the markup under test remains. |
| `?frame=0` | Removes the padding, border and background of the kitchen sink's `.bd-example` frames. |
| `?section=<id>` | Shows one kitchen sink example only. The id is the example heading's, as in the page's *On this page* links. |
| `?pseudo=ar` | Pseudo-localizes the kitchen sink: every Latin word in a `.bd-example`, and in its visible attributes (`placeholder`, `title`, `data-bs-title`, `data-bs-content`, `aria-label`), becomes an Arabic placeholder word of about the same length, picked by position so screenshots stay stable. Digits, punctuation and code (`code`, `pre`, `kbd`, `samp`) stay. Each changed example gets `lang="ar"` but keeps the toolbar's direction: `?pseudo=ar&dir=rtl` is the full RTL view. Text that JavaScript writes after load, like the datepicker's month names or generated toasts, stays in English. |
| `?freeze` | Makes the page render the same way on every load: no animations, transitions or text caret, no smooth scrolling, carousels don't autoplay, "today" is January 15, 2026 (for the datepicker), and `Math.random` is seeded. |

Mark playground UI on a new page with `data-playground-chrome` so `?chrome=0` hides it. The kitchen sink generator and the reproduction template already do.

## Compare

[`/compare.html`](../compare.html) shows any page in two to four panes, each with its own theme, direction, primary, config and source (CSS and JS, `src` or `dist`) settings, and keeps their scroll positions in sync. A pane's *Layers* field adds tokens-only configs on top of its *Styles*, like `dark-first` on `square`, which its URL keeps as `config=square+dark-first`. Following a link in one pane moves every pane to that page. *Add pane* copies the last pane, up to four, and panes three and four have a *Remove* button. Two or three panes sit side by side, four make a 2×2 grid, and below 768px they stack in one column.

Presets set two panes: Light / Dark, LTR / RTL, Working / Default and Source / Dist, plus Commit A / B under [`diff-bootstrap --serve`](bootstrap.md#comparing-two-commits). *Light / Dark × Working / Default* sets four, light on the first row and dark on the second, with the working copy in the first column. Under `diff-bootstrap --serve` it becomes *Light / Dark × Commit A / B*.

The *View* select puts the second pane's frame over the first one's, in the same box, to see small changes like a 1px border or a shade:

- *Overlay* shows the second frame with the opacity of the *Opacity* range.
- *Slider* shows the first pane on the start side of the split and the second on the end side. Drag the handle, or use the *Split* range with the keyboard. Each side stays clickable.
- *Difference* blends the second frame over the first with `mix-blend-mode: difference`, as the [matrix](#matrix) does: what doesn't change turns black. The second frame takes no clicks or focus, so scroll the first one.

These views compare the first two panes. A third or fourth pane stays in the URL, hidden, and comes back with *Side by side*. Scroll sync is always on in these views, since both frames must stay at the same position. Interactions aren't mirrored: an open menu or a hovered button only shows in the frame you used. Both frames keep their scrollbar, so on a system with classic scrollbars a theme change also shows up on the scrollbar in *Difference*.

*Diff tokens* opens a panel above the panes that lists the global tokens, the custom properties set on `:root`, whose value differs between the first two panes: `--radius-1: 0.125rem → 0.5rem` for `default` next to `pill`. Tokens that only one pane has come last. The list follows the panes, including <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd> pressed inside one. It works on what each page resolved, so it also covers *Primary*, custom color modes, the dist files and the two commits of `diff-bootstrap --serve`, which `npm run diff-config` doesn't see.

- Values are computed values: each `var()` is replaced, but `light-dark()`, `color-mix()` and `calc()` stay as written. Light / Dark therefore lists the tokens a color mode sets itself, like `--shadow-strength`, and not the colors.
- Names leave out each pane's custom property prefix, so `default` and `prefix-x` list no difference. A name with another prefix stays whole: *Font* always sets `--bs-body-font-family`, which does nothing on `prefix-x` and shows up there under that name. *Primary* sets `--bs-primary-*` from `--bs-*` colors that `prefix-x` doesn't have, so these tokens resolve to nothing and aren't listed.

The whole setup lives in the URL, so a comparison can be shared as a link:

| Parameter | Value |
| --- | --- |
| `page` | The page to compare, a path on the same origin. Absent: [`pages/cheatsheet.html`](../pages/cheatsheet.html), every component on one page |
| `a`, `b`, `c`, `d` | Each pane's settings, as an encoded query string (`a=theme%3Ddark%26dir%3Drtl`). There are as many panes as the last one given, at least two |
| `mode` | `overlay`, `slider` or `difference`. Absent or unknown: side by side |
| `opacity` | The overlay's opacity, 0 to 100, 50 by default |
| `split` | The slider's position from the start side, 0 to 100, 50 by default |
| `tokens` | `1` opens the *Diff tokens* panel |

For example, [`/compare.html?page=/pages/dashboard.html&a=theme%3Dlight&b=theme%3Dlight%26config%3Ddefault&mode=difference`](../compare.html?page=/pages/dashboard.html&a=theme%3Dlight&b=theme%3Dlight%26config%3Ddefault&mode=difference) shows where the working copy's styles differ from Bootstrap's defaults on the dashboard.

## Matrix

[`/matrix.html`](../matrix.html) renders one page, or one kitchen sink example, in a grid: a column per config, a row per theme and direction. Pick the configs by category, the themes and directions, the cell width and the zoom. *Diff against first column* blends the first column over every cell of its row with `mix-blend-mode: difference`, so what a config doesn't change turns black. The toolbar's *Matrix* link opens it on the current page, and the whole setup lives in the URL: `/matrix.html?page=/kitchen-sink/components-button.html&section=sizes&configs=default,square,pill`. A column can be a composition, a base and tokens-only layers joined with `+`: `configs=default,square,square+dark-first` shows one next to its parts, and the *Compositions* field of the config list adds one.

`npm run matrix -- components-button#sizes` writes the same grid as one image, `reports/page-matrix/components-button--sizes.png`, and prints how many pixels of each cell differ from the first column of its row. `--diff` shows the differences in magenta instead of the screenshots. `--configs=`, `--themes=`, `--dirs=` and `--width=` pick the grid, and `--configs=square,square+dark-first` takes compositions too; a page is a kitchen sink page's name or a path, like `/pages/dashboard.html`. It runs its own dev server, so `BOOTSTRAP_PATH` applies.

## Deployment

Every push to `main` builds the playground and deploys it to GitHub Pages at <https://julien-deramond.github.io/bootstrap-test-playground/> ([`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)). The site lives in a subfolder, so the workflow sets `BASE_PATH=/bootstrap-test-playground/`, and the build adds that prefix to every root-relative link. To check such a build locally:

```sh
BASE_PATH=/bootstrap-test-playground/ npm run build
npx vite preview --base /bootstrap-test-playground/
```
