# Test suites

Four [Playwright](https://playwright.dev) suites check what Bootstrap renders and does, on every page of the playground: [visual regression](#visual-regression-tests), a [console crawl](#console-crawl), [interaction smoke tests](#interaction-smoke-tests) and an [accessibility scan](#accessibility-scan). All but the last also run in [Firefox and WebKit](#browser-engines).

## Visual regression tests

[`tests/visual/`](../tests/visual/visual.spec.js) screenshots every page with [Playwright](https://playwright.dev) and compares each screenshot with a baseline, pixel for pixel. Kitchen sink pages get one screenshot per example, other pages one full-page screenshot, except the [token reference](pages.md#token-reference), which its smoke test covers instead. Pages load with `?chrome=0&freeze` (see [Screenshot and embed flags](pages.md#screenshot-and-embed-flags)), and remote images are replaced with a local placeholder, so two runs on the same machine produce identical pixels. A page that is still working on itself after it loads, like a check page that draws its pass/fail markers after `load` or [`pages/color-modes.html`](../pages/color-modes.html), which opens overlays and switches color modes, has `data-playground-busy` on `<html>` until it's done, and the suite waits for that. Put the attribute in the markup (`<html lang="en" data-playground-busy>`) and remove it from the page's script once it's done. Setting it from that script can come too late: in a build, the page's module waits for `src/js/main.js`, whose top-level `await` can push it past `load`. The entry point pages set it from [`pages/entry-points.js`](../pages/entry-points.js), a module they share that doesn't wait for `main.js`.

The suite runs against a production build served by `vite preview`, which it starts on port 4179 (see [Running two suites at once](#running-two-suites-at-once) to change it). It builds with your `.env.local`, so `BOOTSTRAP_PATH` works here too. Once, after `npm install`:

```sh
npx playwright install chromium
```

Then, to check what a Bootstrap change does to the rendering:

```sh
npm run test:visual -- -u     # 1. record baselines from the current state
# 2. change Bootstrap: npm run update-bootstrap, a BOOTSTRAP_PATH checkout, or src/styles/
npm run test:visual           # 3. compare
npx playwright show-report tests/report   # 4. expected, actual and diff for each failure
```

After an intended change, run `npm run test:visual -- -u` again to accept the new rendering. Filter with Playwright's options, like `npm run test:visual -- -g tooltip`.

The default matrix is light and dark, LTR, with the working copy. Widen it with environment variables:

| Variable | Default | Example |
| --- | --- | --- |
| `VISUAL_THEMES` | `light,dark` | `VISUAL_THEMES=light` for a quicker run |
| `VISUAL_DIRS` | `ltr` | `VISUAL_DIRS=ltr,rtl` |
| `VISUAL_CONFIGS` | `working` | `VISUAL_CONFIGS=working,square+dark-first`, or `all` for every folder in `configs/` |
| `VISUAL_COMBOS` | none | `VISUAL_COMBOS=pairwise` adds every pair of the tokens-only configs |
| `VISUAL_FONT_SIZES` | `200` | `VISUAL_FONT_SIZES=125,200`, for `text-size.spec.js` only |

A config name can be a composition, as in [`?config=square+dark-first`](customizing.md): the first config is the base and the others add their `tokens.css`. `VISUAL_COMBOS=pairwise` adds every pair of the [tokens-only](../configs/README.md) configs other than `default` to the matrix, to find what breaks only when two customizations meet. A tokens-only config you add joins on its own. In each pair the first name alphabetically is the base, so the other one wins where both set a token.

Only the working copy has committed baselines, so record a pair's baselines before a change and compare after it. Each pair is a full run of the pages, so pick pages with `-g`:

```sh
VISUAL_COMBOS=pairwise npm run test:visual -- -u -g dashboard   # record
# change something
VISUAL_COMBOS=pairwise npm run test:visual -- -g dashboard      # compare
```

[`text-size.spec.js`](../tests/visual/text-size.spec.js) captures [`pages/forms-matrix`](../pages/forms-matrix.html) and the real screens in `screens/` with the root font size raised (`?fs=200`, the toolbar's *Text size*), full page, as a user who enlarged their default text sees them (WCAG 1.4.4). `VISUAL_FONT_SIZES` picks the sizes (default `200`; 125, 150 and 62.5 also work), and the matrix variables and `VISUAL_SCOPE` apply as usual. Baselines are `<variant>/<page>/text-<size>.png`, next to the 100% ones. The toolbar's *Zoom* is CSS `zoom`, which keeps the viewport's width, so the suite doesn't use it: narrow viewports are covered by `narrow.spec.js`. [`tests/smoke/playground-prefs.spec.js`](../tests/smoke/playground-prefs.spec.js) checks both controls: the URL overrides, the panel, the pill, Reset, and that the toolbar keeps its size when the page zooms.

[`breakpoints.spec.js`](../tests/visual/breakpoints.spec.js) captures the three layout pages ([`layout-grid`](../pages/layout-grid.html), [`layout-cssgrid`](../pages/layout-cssgrid.html) and [`layout-containers`](../pages/layout-containers.html)) and three navbar pages, whose `expand` classes switch at each breakpoint ([`navbars`](../pages/navbars.html), [`navbars-drawer`](../pages/navbars-drawer.html) and [`navbar-static`](../pages/navbar-static.html)), at every breakpoint: at its minimum width and one pixel below it, so the layout is compared where it changes. It reads the breakpoints from the page's `--breakpoint-*` tokens, so a config with other breakpoints (`VISUAL_CONFIGS=breakpoints-custom`) gets its own widths. The smallest breakpoint is captured at 320px. Light mode only; `VISUAL_DIRS`, `VISUAL_CONFIGS` and `VISUAL_SCOPE` apply as usual. Baselines are `<variant>/pages/layout-grid/<breakpoint>.png` and `<breakpoint>-below.png`. The navbar pages show the custom breakpoints config's effect: with `VISUAL_CONFIGS=breakpoints-custom`, each `expand-*` navbar switches at its own width.

[`narrow.spec.js`](../tests/visual/narrow.spec.js) captures [`pages/stress-text`](../pages/stress-text.html) and [`pages/stress-narrow`](../pages/stress-narrow.html) full page at 320px, the narrowest width WCAG 1.4.10 asks for, next to their 1280px capture. `stress-narrow` shows the dashboard and checkout pages in 320px frames, so their media queries answer as on a small phone, and passes its own `theme`, `dir` and `config` on to them. The same matrix variables apply. Baselines are `<variant>/pages/<name>/narrow.png` ([#69](https://github.com/julien-deramond/bootstrap-test-playground/issues/69)).

[`focus.spec.js`](../tests/visual/focus.spec.js) captures [`pages/focus.html`](../pages/focus.html) focused, with the same matrix, so `VISUAL_CONFIGS=all` shows what each config does to the rings, and `VISUAL_COMBOS=pairwise` what pairs do. Only one element can have focus at a time, so each component is focused alone and screenshotted, and the pixels its focus changes are pasted onto the unfocused surface: one image (and one test) per surface, `focused-<surface>.png`, shows every ring at once. A component that doesn't match `:focus-visible` once focused fails the test.

[`states.spec.js`](../tests/visual/states.spec.js) captures interactive components in every state, since most state bugs don't show at rest ([#63](https://github.com/julien-deramond/bootstrap-test-playground/issues/63)). It takes the kitchen sink examples of the components that have states (accordion, breadcrumb, buttons and button groups, cards, close button, list group, menu, nav, navbar, pagination, tabs) and of every form page, and each table of [`pages/states.html`](../pages/states.html). Each state is applied to a whole example at once:

- `hover`, `focus` and `active` force `:hover`, `:focus` with `:focus-visible`, and `:hover` with `:active` on every interactive element, through the DevTools protocol (`CSS.forcePseudoState`). Their ancestors match `:hover`, `:focus-within` or `:active`, as they would in the browser. `:disabled` elements are left alone, since they can't be hovered, focused or pressed.
- `selected`, `disabled`, `invalid` and `checked` change the markup the way Bootstrap documents each state: `.active` (with `aria-pressed` or `aria-current`), the `disabled` attribute or `.disabled` (with `aria-disabled`), `.is-invalid` (with `aria-invalid`) and `checked`, on every element it applies to. Kitchen sink examples only: the state matrix's tables already show them.

The screenshots of one example stack into one image, the rest state first and each state under a band with its name: `kitchen-sink/<page>/states/<example>.png` and `pages/states/<table>.png`, with the same matrix as the rest of the suite. A state that applies to no element of an example has no band; one that changes nothing still has its own, the same as rest. `VISUAL_STATES=hover,focus` limits the states. Forcing a pseudo-class needs the DevTools protocol, so the spec runs in Chromium only.

[`forced-colors.spec.js`](../tests/visual/forced-colors.spec.js) captures every kitchen sink example and [`pages/forced-colors.html`](../pages/forced-colors.html) with forced colors emulated (`forcedColors: 'active'`, what Windows High Contrast turns on) ([#106](https://github.com/julien-deramond/bootstrap-test-playground/issues/106)). Forced colors replace the palette with the system colors, so it runs in light mode only. Its baselines have their own variant name, `light-ltr-working-forced`, so the other captures don't move; `VISUAL_DIRS`, `VISUAL_CONFIGS` and `VISUAL_SCOPE` apply as usual. It runs in Chromium only: Firefox and WebKit skip it. [`pages/forced-colors.html`](../pages/forced-colors.html) shows each component whose state is a color alone, in both states, to compare with forced colors on. Bootstrap's `forced-colors` rules cover the checkbox, the radio, the switch and the progress bar; the states they leave out are tracked in [#305](https://github.com/julien-deramond/bootstrap-test-playground/issues/305).

[`print.spec.js`](../tests/visual/print.spec.js) captures the pages people print with print media emulated (`page.emulateMedia({ media: 'print' })`) ([#76](https://github.com/julien-deramond/bootstrap-test-playground/issues/76)): [`pages/print.html`](../pages/print.html), the checkout page, both dashboards and the tasks table, not the whole playground. Browsers print with light colors, so it runs in light mode only. Its baselines have their own variant name, `light-ltr-working-print`, so the other captures don't move; `VISUAL_DIRS`, `VISUAL_CONFIGS` and `VISUAL_SCOPE` apply as usual, and it runs in the three engines. Emulated print media doesn't drop backgrounds the way a real print does without `print-color-adjust`, so the captures show the layout and the rules inside `@media print`. Bootstrap v6's default build has none, and only its utility API's `print: true` key adds some: [`pages/print.html`](../pages/print.html) is an invoice that always loads the `utilities-custom` config, the one that generates `.print:opacity-*`, to look at in print preview too.

[`pages/states.html`](../pages/states.html) is the state matrix to eyeball without Playwright: buttons, toggle buttons, links, checks, radios, switches, form controls, nav, menu items, list group items, pagination, chips, cards with a stretched link and form field cards, in every state Bootstrap expresses in markup (`.active`, `.show`, `:disabled`, `.disabled`, checked, indeterminate, readonly, `.is-valid`, `.is-invalid`), with a row per theme color where the component takes one. Every checked state of a checkbox has an indeterminate twin (`:disabled indeterminate` next to `:disabled checked`), which should look the same: the [smoke suite](#interaction-smoke-tests) checks it. The pseudo-classes are the visual suite's job, or the developer tools' `:hov` panel's.

Baselines live in `tests/visual/screenshots/<platform>/`. Fonts and anti-aliasing differ between operating systems, so a baseline only compares with screenshots taken on the same one. Local baselines (`darwin/`, `win32/`) are ignored by git. Only `linux/`, the platform CI uses, is meant to be committed.

### In CI

[`.github/workflows/visual.yml`](../.github/workflows/visual.yml) runs the suite on every pull request and every push to `main`, against the committed Linux baselines. When it fails, the *visual-report* artifact of the run holds the report: download it and open `index.html`.

When a pull request changes the rendering on purpose, such as a Bootstrap update, add the `update-baselines` label to it. CI then records the Linux baselines the pull request needs, commits them to the pull request's branch as `test: update the Linux visual baselines` (through the GitHub API, [`scripts/commit-via-api.mjs`](../scripts/commit-via-api.mjs), so GitHub signs the commit and it shows as Verified), removes the label, and every check runs again on that commit. Review that commit's images before merging. A change over 8MB is split into consecutive commits, numbered `(1/n)` and so on (the API refuses requests over 45MB and times out well before that). When nothing changed, the commit is empty (`test: the Linux visual baselines are up to date`), so the checks still get a commit of their own. This works for branches of this repository, not for forks.

The label records only what the pull request needs, so its commit holds the images to review and nothing else:

- Chromium opens every page, as the comparison does.
- Firefox and WebKit are much slower, so they open only the pages the pull request changes, with the same rules as the other suites' scopes (`npm run test-scope` prints it under `visual`). A shared change makes them open every page: Bootstrap, the working copy in `src/styles/`, `src/js/`, `scripts/lib/`, the build and Playwright configs, the visual specs or this workflow. Saved configs don't count, since the suite only screenshots the working copy. To record every page anyway, use the `update-all-baselines` label instead.
- A baseline is only written when it's missing or fails the comparison (`--update-snapshots=changed`). One that still passes stays as it is, even when a new screenshot of it differs by a few bytes of rendering noise.
- Baselines that no test compares with any more, like those of a removed page or kitchen sink example, are deleted. Each test lists the baselines it compares with (`VISUAL_BASELINES_USED`, see [`tests/visual/shared.js`](../tests/visual/shared.js)), and [`npm run prune-baselines`](../scripts/prune-baselines.mjs) deletes the rest. Chromium's run covers every page, so its list stands for the other engines too.

Recording takes several minutes, and the pull request must not be merged in the meantime. While either label is on, the `compare` check fails at once with *Baselines are being recorded*, including when the label is added to a pull request that was already green. It turns green when the comparison runs on CI's commit. GitHub holds the workflows of a commit pushed by `github-actions[bot]` for approval (*action required*), since the repository requires it for first-time contributors, so the job approves them itself. If it can't, it fails and comments: approve them on the pull request. Removing the label by hand runs the comparison on the current commit.

CI only pushes to the branch of an open pull request, and only while it still points to the commit the baselines were recorded from. Otherwise it pushes nothing, fails and comments on the pull request:

- merged: `main` is missing the new baselines, and the run's *visual-baselines* artifact holds them for a new pull request;
- closed: reopen it and add the label again;
- the branch moved: add the label again to record from the new commit.

## Console crawl

[`tests/console/`](../tests/console/console.spec.js) opens every page, including the home and compare pages, in light and dark with the working copy and every saved config, and once more with Bootstrap's dist files, built from the same source (`?css=dist&js=dist`). It fails on anything a page reports:

- uncaught exceptions
- `console.error` and `console.warn`, which includes Bootstrap's deprecation notices
- requests to the playground itself that fail or return an error status, like a missing asset

Remote resources, such as avatars and web fonts, are blocked, so an unreachable host never fails the run. Firefox's "Layout was forced before the page was fully loaded" warning is ignored: it depends on how fast the machine loads stylesheets, not on the page. Like the visual suite, the crawl runs against a production build on port 4179 (or `PLAYWRIGHT_PORT`), with your `.env.local`:

```sh
npm run test:console
npm run test:console -- -g combobox   # only the pages whose URL matches
```

Each failure names the page, with its `?theme=` and `?config=`, and lists the messages.

Problems caused by an open upstream bug go in [`tests/console/known-issues.js`](../tests/console/known-issues.js), with the tracking issue number, a pattern for the message and the pages where it happens. They no longer fail the run on those pages. When a listed problem stops happening on a page, the crawl loads the page a second time to make sure, since an upstream fix makes it go away on every load. If it's still missing, the run fails, so the entry gets removed and the tracking issue moves to `upstream-fixed` (see [Upstream issues](../CLAUDE.md#upstream-issue-tracking)).

Sass `@warn` output shows up in the build log, not in the browser, so the crawl doesn't see it. [`npm run check-configs`](audits.md#checking-configs) reports it.

The full crawl loads about 5,000 pages, and every new config or page adds a round of them. Most changes only need part of it: a changed config on every page, and a changed page with every config. `npm run test-scope` lists what changed since `origin/main` (or `-- <base>`), committed or not, and prints a `CONSOLE_SCOPE` value that limits the crawl to it, a `SMOKE_SCOPE` value for the [smoke tests](#interaction-smoke-tests) and an `A11Y_SCOPE` value for the [accessibility scan](#accessibility-scan):

```sh
npm run test-scope
CONSOLE_SCOPE='{"full":false,"configs":["pill"],"urls":["/pages/checkout.html"]}' npm run test:console
```

The working copy and dist always open on every page. A shared change opens everything: Bootstrap, `postcss.config.js`, `vite.config.js`, `src/js/`, `public/`, `scripts/lib/`, the suite's own `tests/console/` (so a `known-issues.js` edit is checked everywhere) and workflow, and any file it doesn't recognize. Docs, the other suites and scripts outside `scripts/lib/` add nothing. The rules are in [`scripts/lib/test-scope.mjs`](../scripts/lib/test-scope.mjs).

[`.github/workflows/console.yml`](../.github/workflows/console.yml) runs the scoped crawl on every pull request, and writes the scope to the job summary. The full crawl runs every night and on demand from the *Actions* tab, and the canary runs it on every Bootstrap update. The crawl uses 4 workers, one per vCPU of the runner, and a full crawl is split across four parallel jobs with Playwright's `--shard`, so a shared change doesn't wait for 5,000 pages in a row.

## Interaction smoke tests

Screenshots and the console crawl can't see a menu that no longer opens or a dialog that ignores Escape. [`tests/smoke/`](../tests/smoke/smoke.spec.js) drives each of Bootstrap's JavaScript components on its kitchen sink page: alert, button, carousel, chips, collapse, combobox, datepicker, dialog, drawer, menu, OTP input, popover, range, scrollspy, password strength, tab, toast, toggler and tooltip. For each one it:

- opens it and checks its state (`open`, `aria-expanded`, `.show`, `aria-selected`, focus);
- walks its keyboard paths where it has them (arrows, Home and End, Escape);
- closes it and checks that nothing is stuck (focus back on the trigger, no scroll lock, no leftover open dialog or inert content);
- checks that the expected `*.bs.*` events fired, in order. An init script records every event Bootstrap dispatches, so a test fails when one stops firing.

Every scenario runs with the working copy, every config, and a `dist` variant with Bootstrap's dist files, built from the same source (`?css=dist&js=dist`): neither a config nor the built files may break behavior. Pages load with `?chrome=0&freeze`, so transitions are off. Like the other suites, it runs against a production build:

```sh
npm run test:smoke
npm run test:smoke -- -g "shadcn menu"   # one config and component
```

A scenario that fails because of an open upstream bug goes in [`tests/smoke/known-issues.js`](../tests/smoke/known-issues.js) with its tracking issue. It's marked `test.fail()`, so the run fails as soon as it passes again, and the entry gets removed. NavOverflow has no kitchen sink example yet, so it has no scenario. A config that loads only some partials, like [`configs/partial/`](../configs/partial/), skips the scenarios and walkthroughs of the components it leaves out (`PARTIALS` in [`shared.js`](../tests/smoke/shared.js)).

[`pages/js-api.html`](../pages/js-api.html) adds the programmatic API, where framework integrations break, for all 20 components (NavOverflow included), with the working copy and with `?js=dist`, whatever the scope. The page logs every call and every `*.bs.*` event in each component's section, and the `js-api` tests read that log:

- `precedence <component>`: an option set from `data-bs-config`, then its `data-bs-*` attribute, then JavaScript, the latest winning, and `getOrCreateInstance(element, options)` ignoring the options of an element that already has an instance, until `dispose()`. The expected source of each case is `PRECEDENCE` in the spec; the page reads what the instance got on fresh copies of the markup.
- `api <component>`: `dispose()`, `getInstance()` and `getOrCreateInstance()`, then the component's own flow (`FLOWS`): the exact order of calls, events and resolved promises for `show()` and `hide()` (a promise resolves right after `shown` or `hidden`), a show canceled with `preventDefault()`, a show after re-init that fires its events once, and the data API on a copy of the markup mounted after load.
- `mounted copies`: markup added after load has no instance until something creates one, even for components that initialize on load.

The page's buttons get dispatched clicks, without pointer or focus, so they test the API rather than a click outside a menu or a tooltip. Known bugs use the same `known-issues.js`, with `js-api …` names.

A baseline records whatever renders, so a state that was wrong from the start passes the visual suite ([#436](https://github.com/julien-deramond/bootstrap-test-playground/issues/436)). [`states.spec.js`](../tests/smoke/states.spec.js) compares computed styles on [`pages/states.html`](../pages/states.html) instead: in every row of the check table, each indeterminate column has the background color, border color and opacity of its checked twin, and a form field card with an indeterminate checkbox has the background and border of one with a checked checkbox. Checked + indeterminate is where engines differ: WebKit matches `:checked` on that checkbox, Chromium doesn't. Each pair is a test, `states <table> <column> looks like <twin>`, run once per engine with the working copy. Known bugs use the same `known-issues.js`, with `states <table> <column>` names.

[`pages/placement.html`](../pages/placement.html) adds positioning ([#74](https://github.com/julien-deramond/bootstrap-test-playground/issues/74)): a tooltip, a popover and a menu from 14 spots, at the corners, the edges and the center of the viewport, in a scroll container, under a transformed ancestor and inside a fixed bar. The placement (`?placement=top|right|bottom|left`) and the menu alignment (`?align=start|end`) come from the URL. [`placement.spec.js`](../tests/smoke/placement.spec.js) opens each of them in LTR and RTL and checks where the floating element ends up, since Floating UI may flip or shift: inside the viewport, off its trigger, and not cut off by a scroll container it sits in. It runs once per engine on the working copy, whatever the config, because a config restyles but doesn't change the positioning logic. A case that fails because of an open upstream bug goes in `known-issues.js` with `scenario: 'placement'`, the fields that narrow it (`kind`, `placement`, `align`, `dir`, `group`, `position`) and its tracking issue; the run fails as soon as it passes again.

[`pages/overlays.html`](../pages/overlays.html) adds stacking ([#73](https://github.com/julien-deramond/bootstrap-test-playground/issues/73)): a dialog from a dialog, a drawer from a dialog and the reverse, a drawer over a fullscreen dialog, a tooltip and a popover inside a dialog and a drawer, and a toast shown while a dialog is open. Dialogs and drawers sit in the top layer, where `z-index` doesn't apply, so the one opened last is on top; the buttons call `show()` because the data API swaps two dialogs instead of stacking them. [`overlays.spec.js`](../tests/smoke/overlays.spec.js) opens each combination and checks with `elementFromPoint` and a real click what is on top, that <kbd>Esc</kbd> closes one overlay at a time with the scroll lock kept until the last, and that no tooltip or popover is left once their dialog closes. A toast in the page's own container stays under a modal dialog, which the test records as the platform's behavior. It runs once per engine on the working copy, whatever the config. A case that fails because of an open upstream bug goes in `known-issues.js` with `scenario: 'overlays'`, the `case` name and its tracking issue; the run fails as soon as it passes again.

[`pages/compositions.html`](../pages/compositions.html) nests components in components ([#70](https://github.com/julien-deramond/bootstrap-test-playground/issues/70)), and [`compositions.spec.js`](../tests/smoke/compositions.spec.js) covers the interactive ones, once per engine on the working copy. A combobox or a datepicker in a dialog or a drawer, and a menu in a popover, must show above their container and take a real click; <kbd>Esc</kbd> closes the inner part first and then the outer overlay, which gives the focus back to its opener and leaves no menu, calendar or page lock behind. Tabs in tabs, an accordion in an accordion and an accordion in a drawer must act only on their own group. A menu with `autoClose: 'outside'` stays open while its input group, form, switch and range are used, and the default one still closes on a click on the addon, because Bootstrap ignores clicks on form controls. A case that fails because of an open upstream bug goes in `known-issues.js` with `scenario: 'compositions'`, the `case` name and its tracking issue.

[`pages/color-modes.html`](../pages/color-modes.html) measures color modes itself ([#51](https://github.com/julien-deramond/bootstrap-test-playground/issues/51)): each mode the styles define set on `<html>`, then nested contexts, a `dark` subtree of a light page and the reverse, three levels, `sepia` in a dark page, `.color-scheme-dark` without `data-bs-theme` and a menu with `data-bs-container="body"`. Each context holds every overlay's markup and a select. While a row runs, `<html>` gets the opposite mode, so an overlay that leaves the subtree fails: it passes when it opens with the innermost context's `color-scheme` and body background, and the caret when it matches a page in that mode. [`color-modes.spec.js`](../tests/smoke/color-modes.spec.js) reads every pass and fail cell, once per engine with the default styles and with `color-modes-custom`. A cell that fails because of an open upstream bug goes in `known-issues.js` with `scenario: 'color-modes'`, the `table`, the `overlay` column and, unless every row fails, the `rows`; the test fails as soon as one of them passes.

The full suite runs 19 scenarios and 13 keyboard walkthroughs, the latter in both directions, with every variant: every new config adds 45 tests per engine. [`.github/workflows/smoke.yml`](../.github/workflows/smoke.yml) runs one job per engine. On pull requests, Chromium runs what [`npm run test-scope`](#console-crawl) finds, with the same rules as the console crawl: the working copy and dist on every scenario, the changed configs on every scenario, and a scenario and a walkthrough with every config when its kitchen sink page changes (`PAGES` in `shared.js`). A change to `tests/smoke/` runs everything. Firefox and WebKit run the working copy and dist only, since engine differences seldom depend on the config. Every variant runs in all three engines every night, on demand from the *Actions* tab, and in the canary on every Bootstrap update. Locally, limit a run the same way:

```sh
SMOKE_SCOPE='{"full":false,"configs":["pill"],"urls":[]}' npm run test:smoke
```

### Keyboard walkthroughs

The scenarios open each component once. [`keyboard.spec.js`](../tests/smoke/keyboard.spec.js) goes through every key the docs document for menu, tab, dialog, drawer, chips, combobox, datepicker, OTP input, carousel, toast, tooltip, popover and collapse, in LTR and in RTL (`?dir=rtl`). It tabs into the component, presses each key and checks where focus lands, the `aria-*` state (`aria-expanded`, `aria-selected`, roving `tabindex`), and that focus is back on the trigger once the component closes. In RTL, the arrows along the inline axis flip: ← moves to the next item, as the ARIA Authoring Practices ask and as Bootstrap's submenus already do. The stepper has no JavaScript, so it has no walkthrough.

A walkthrough is a list of named steps, like *Escape closes the menu and focuses the toggle*, that each set up what they need, so one failing step doesn't hide the others: the test reports every step that failed. It's part of the smoke suite, so it runs with the same variants, engines and `SMOKE_SCOPE`, as `<variant> keyboard › <component> <dir>`:

```sh
npm run test:smoke -- -g "working keyboard menu rtl"
```

WebKit on macOS only tabs to text fields and selects, like Safari unless *Press Tab to highlight each item* is on, so there the steps that tab to a button or a link focus it directly. Its walkthroughs still check every key once focus is there.

A step that fails because of an open upstream bug goes in [`tests/smoke/known-issues.js`](../tests/smoke/known-issues.js) with `walkthrough`, `step` (its exact name), the tracking issue and, when it only fails in one direction, `dirs: ['rtl']`. The walkthrough fails as soon as a listed step passes again, so the entry gets removed.

[`playground-keyboard.spec.js`](../tests/smoke/playground-keyboard.spec.js) does the same for the playground's own UI, which sits on top of every page under test: a focus trap or a stolen key there would be blamed on Bootstrap. On a kitchen sink page with the toolbar, it checks the pill's tab order, that the settings panel takes focus, keeps it and gives it back to the pill on <kbd>Esc</kbd>, the names of the panel's segmented controls and their arrow keys, the page switcher's arrows, <kbd>Enter</kbd> and <kbd>Esc</kbd>, and each shortcut. Then the conflicts: no shortcut fires while typing in a text field of the page, the playground's own fields keep them, and with a Bootstrap dialog open under the panel or the switcher, one <kbd>Esc</kbd> closes only the top layer. It runs once, with the working copy, in each engine, as `playground keyboard › …`. A failure there is the playground's to fix, never a known-issues entry:

```sh
npm run test:smoke -- -g "playground keyboard"
```

[`token-inspector.spec.js`](../tests/smoke/token-inspector.spec.js) checks the toolbar's token inspector on the kitchen sink's buttons: the chain of `--bs-btn-padding-x` down to `:root` with each link's selector and layer, the link to the token reference, the `.btn-sm` rebinding winning on source order, the used color, the state groups, <kbd>Enter</kbd> and <kbd>Esc</kbd>, and a switch to `prefix-x` and to *Dist* without a reload. The pure parts of its rule walker (specificity, state stripping, `var()` parsing, cascade order) have unit tests in `scripts/__tests__/token-rules.test.mjs`.

## Accessibility scan

[`tests/a11y/`](../tests/a11y/a11y.spec.js) runs [axe-core](https://github.com/dequelabs/axe-core) on every page with Bootstrap's default config ([`configs/default/`](../configs/default/)), or with every config, in light and dark, with the WCAG 2.0, 2.1 and 2.2 A and AA rules. It fails on any violation, like text under 4.5:1, a control without a name or a target under 24×24px. It then runs axe's `best-practice` rules (headings, landmarks, `tabindex`, empty table headers…) on every page, as a test of its own, `<page> best practices`, so a failure there is never mistaken for a WCAG one (see below).

It checks Bootstrap's markup and styles, not the playground: pages load with `?chrome=0`, and whatever is still marked `data-playground-chrome` is left out of the scan. The home, compare, matrix and sizes pages and the reproductions (`issues/`) are skipped. The playground's own UI gets a scan of its own, below. Reduced motion is emulated so no transition is caught halfway, and `?freeze` keeps the datepicker's labels the same. axe-core reads the DOM and computed styles, which don't depend on the engine, so the scan runs in Chromium only:

```sh
npm run test:a11y
npm run test:a11y -- -g "dark-default /kitchen-sink/components-alert"
A11Y_CONFIGS=shadcn,high-contrast npm run test:a11y
A11Y_CONFIGS=all npm run test:a11y
A11Y_DIRS=ltr,rtl npm run test:a11y
```

`A11Y_CONFIGS` takes a list of configs, or `all`; without it, only the default config is scanned. `all` leaves out the builds of part of Bootstrap (`grid-only`, `partial`, `reboot-only` and `utilities-only`), which leave most pages unstyled on purpose; their own pages load their config whatever `?config` says, so the default run scans them. Custom palettes, radii and type scales are where contrast and focus rings break, and a config can fix a default violation as well as add one.

`A11Y_DIRS` takes `ltr`, `rtl` or both (`ltr,rtl`); without it, only LTR is scanned. It applies to the page scan, the open overlays' scan and the focus ring check, which load their pages with `?dir=rtl`; the Tab walk always runs in both. RTL tests are named like the LTR ones with `-rtl` after the config (`dark-default-rtl /kitchen-sink/components-alert`), so existing `-g` patterns keep matching only LTR, and their reports go to `reports/a11y/<config>/<theme>-rtl/` (`reports/a11y/default/dark-rtl/open/` for the overlays), next to the LTR ones. `a11y-summary` counts the RTL violations with their config. The color pairing check (`contrast.spec.js`) has no RTL run: it measures palette pairings on `pages/contrast.html`, which don't depend on the direction. On pull requests, a scoped run checks RTL with the default config only; the nightly and on-demand runs set `A11Y_DIRS: ltr,rtl` with every config.

An entry of `known-issues.js` applies to both directions unless it has `dirs: ['ltr']` or `dirs: ['rtl']`, and the scan fails with "no longer happens" when a listed violation is missing in a direction its entry covers. A violation that only happens in one direction needs `dirs`. In an RTL run with another config than the default, a violation that the default config's RTL page has under a known entry is inherited from it, like in LTR.

Each failure names the page, the rule, the element's selector and, for contrast, the colors axe measured. Every page's violations, known ones included, go to `reports/a11y/<config>/<theme>/<page>.json` and are attached to the test in the Playwright report. `npm run a11y-summary` sums them up in a table with one row per config and one column per axe rule, to compare configs at a glance.

Violations caused by an open upstream bug go in [`tests/a11y/known-issues.js`](../tests/a11y/known-issues.js), with the axe rule, the exact pages, the colors (`#ffffff on #0087fe`) or a `target` pattern for the selector, and the tracking issue. An intended one, like a disabled control that axe can't tell is disabled, or a config's palette under 4.5:1 on purpose, gets a `reason` instead. An entry without `configs` is expected with the default config and allowed with the others, since most keep its palette; an entry with `configs` is expected with exactly those configs. A config often only shifts the colors of a default violation, like `gray-cool` does to every gray, and then misses the entry's `colors`: when a config has a violation that no entry matches, the test scans the page with the default config too, and an element that violates the same rule there, under an entry, counts as that entry's. So only what the config itself breaks needs an entry of its own. When a listed violation stops happening on a page, the run fails, so the entry gets removed and the tracking issue moves to `upstream-fixed` (see [Upstream issues](../CLAUDE.md#upstream-issue-tracking)). A violation that only one operating system's fonts cause, like text a few pixels wider on macOS than on the Linux runners CI uses, takes `platforms: ['darwin']` (or `'linux'`, `'win32'`): its entry is neither allowed nor expected on the others, so the run still fails there if the violation shows up.

The best practices aren't WCAG failures, but they are what Lighthouse reports and how screen reader users move around a page: a heading outline without gaps, one `main`, landmarks with their own names. They run with the default config only (a config doesn't change a page's structure), in light and dark, and go to `reports/a11y/default/<theme>/best-practice/<page>.json`. Their entries in `known-issues.js` take `state: 'best-practice'`. `page-has-heading-one` is off for `kitchen-sink/` and `pages/`: their `<h1>` is in the playground's own header, which `?chrome=0` hides, so the rule would fail on every page; the `screens/` have no such header and keep it. What fires on the kitchen sink today is Bootstrap's docs markup (sections that share a name, a carousel example that starts at an `h5`), tracked in the allowlist.

axe skips hidden elements, so the page scan never sees what's inside a closed menu, combobox, datepicker, popover, tooltip, dialog or drawer. [`overlays.spec.js`](../tests/a11y/overlays.spec.js) opens them, one at a time, with the default config, in light and dark. On every page with such a trigger, it clicks each visible, enabled trigger (or focuses or hovers it, as its `data-bs-trigger` says), waits for the overlay's transitions to end, runs axe on that overlay alone, and has the component hide it again. Triggers inside an open overlay, like a tooltip in a dialog, get the same treatment while it's open. A trigger that opens nothing is attached to the test as `opens-nothing`. The violations go to `reports/a11y/default/<theme>/open/<page>.json`, and their entries in `known-issues.js` take `state: 'open'`:

```sh
npm run test:a11y -- -g "open light-default /kitchen-sink/components-menu"
```

axe doesn't check focus indicators either. [`pages/focus.html`](../pages/focus.html) puts every focusable component on `bg-body`, `bg-1` to `bg-3` and each theme's solid background, with a row per theme color on the first four, and [`focus.spec.js`](../tests/a11y/focus.spec.js) focuses them one at a time, with the default config, in light and dark. That's 784 screenshots per color mode, so other configs' rings are left to the visual captures below. It screenshots each component before and after, and measures its indicator the way WCAG 2.4.13 does: the pixels whose focused and unfocused colors contrast at least 3:1 must cover at least a 2px band along the component's edge, rounded corners included. Anti-aliased edges count for the part the ring covers. A component can name a sub-component to measure instead, like the OTP input's active slot (`data-focus-area`). A ring that fails is a `focus-appearance` violation named `<surface> <component>`, like `bg-1 btn-solid-primary`, with its most common change as its colors (`#6fc8ff on #ffffff`). Its entries in `known-issues.js` match that name with `target`, and the report goes to `reports/a11y/default/<theme>/focus/pages/focus.json`:

```sh
npm run test:a11y -- -g "focus dark-default"
```

A focus ring is no use when a sticky header sits on top of the focused element. [`focus-obscured.spec.js`](../tests/a11y/focus-obscured.spec.js) checks WCAG 2.4.11, Focus Not Obscured, with the default config in light, at 1280px and at 320px, where overlap is likeliest. It keeps the pages where some element is `position: sticky` or `fixed` once loaded (decided at runtime, since the kitchen sink forces its `.sticky-top` and `.fixed-top` examples back to `static`), then presses <kbd>Tab</kbd> through the page. After each focus it samples the element's centre and four corners with `elementFromPoint`. A `focus-obscured` violation is an element whose sampled points inside the viewport are all covered by a sticky or fixed element, or by something inside one; covered at only some points is 2.4.12 (AAA) and isn't a failure. Only the browser scrolls to the focused element, so a missing `scroll-padding-top` on a sticky header is what fails. Violations are named `<width>px <selector>`, like `320px a.nav-link[href="#orders"]`, so an entry's `target` can pin a width (`^320px `). An entry without a width must match at both widths. The report goes to `reports/a11y/default/light/obscured/<page>-<width>px.json`, and the entries in `known-issues.js` take `rule: 'focus-obscured'`:

```sh
npm run test:a11y -- -g "focus obscured 320px"
```

axe measures the text on a page, not the pairings a palette promises. [`pages/contrast.html`](../pages/contrast.html) measures each one the theme docs document, for every theme color the config has: `contrast` on `bg` and `base`, `fg` on `bg-subtle`, `bg-muted` and the body, `fg-emphasis` on `bg-muted`, and `fg-body` to `fg-3` on the backgrounds the docs allow them on. Then the components whose defaults embed a pairing: solid, outline, subtle, text and link buttons, badges, alerts, tables, list group items, form controls and their placeholder, and disabled controls, which are shown but exempt. The page switches `data-bs-theme` itself to measure light, dark and the config's custom color modes, composites each color on what's behind it, and shows the WCAG 2 ratio, AA and AAA for normal text, and the APCA Lc. [`contrast.spec.js`](../tests/a11y/contrast.spec.js) loads it with each config of `A11Y_CONFIGS` and fails on text under 4.5:1 in light or dark: a `pairing-contrast` violation named like the page's row, `primary fg on bg-subtle` or `btn-solid primary`, with its colors. Its entries in `known-issues.js` match that name with `target`, and the report goes to `reports/a11y/<config>/<theme>/contrast/pages/contrast.json`. `npm run report:contrast` runs the page on the dev server with every config, or those `--config` lists, custom color modes included, and writes a JSON and a Markdown table per config to `reports/contrast/`, with `README.md` counting the failures per config and mode and those no entry covers:

```sh
npm run test:a11y -- -g "contrast default"
npm run report:contrast -- --config default,shadcn
```

axe can't press keys either. [`tab-walk.spec.js`](../tests/a11y/tab-walk.spec.js) walks every page with the Tab key, with the default config, in light and dark, in LTR and RTL (`?dir=rtl`). It starts from a sentinel at the top and presses Tab until focus leaves the document, then comes back from the end with Shift+Tab. Five things fail it. A keyboard trap (`keyboard-trap`): focus comes back to an earlier stop, an element keeps it through 40 presses, or the walk passes the page's predicted stops plus 20. A stop that is zero-sized, hidden, inert, outside the viewport or covered at its center once focused (`hidden-stop`). A focusable control Tab never reaches (`skipped-stop`). A stop that shows no focus indicator (`focus-not-visible`). And Shift+Tab visiting other stops than Tab did, in reverse (`reverse-order`). The predicted stops come from `tabOrder()` in [`src/js/tab-order.js`](../src/js/tab-order.js), what the toolbar's *Show tab order* overlay numbers. A stop Tab visits that it didn't predict is an extra, like a scroll container or the popup a datepicker opens on focus. The test's `walk.json` attachment lists it with every stop of both walks, it never fails, and the reverse check leaves it out. Consecutive presses on the same element count as one stop, so the fields of a native date input don't look like a trap.

The indicator check stays at WCAG 2.4.7, something visibly changes; the ring's contrast is `focus.spec.js`'s job. The walk compares the outline, box-shadow, border, background and color of the stop, of its three nearest ancestors and of their `::before` and `::after`, focused against unfocused, so a `:focus-within` wrapper counts. A stop where nothing changes gets a second look once the walk is over: a screenshot of a padded clip, focused against unfocused, since the OTP input draws its ring on a sibling slot. The report also warns (`focus-order`) when focus goes back up the page by more than a row and toward the inline start between two consecutive stops, left in LTR and right in RTL. That never fails the test: a column break reads fine, and the ones on `pages/checkout.html`, `screens/cards.html` and `screens/playground.html` are for a person to judge. Entries in `known-issues.js` use the five rules above, with `target` matched against the stop's selector and `dirs` to limit one to `ltr` or `rtl`. Each page's findings and warnings go to `reports/a11y/default/<theme>/tab/<page>.json`, or `tab-rtl/` in RTL:

```sh
npm run test:a11y -- -g "tab light-default /kitchen-sink/forms-datepicker.html rtl"
```

Firefox keeps focus on the last element at the end of the document instead of leaving it, so the walk runs in Chromium only, like the rest of the scan. On pull requests, `A11Y_SCOPE` limits it to the changed pages, and a shared change walks everything.

axe reads the DOM at one size, so it can't tell whether a page survives a narrow viewport, a user's text spacing or larger text. [`reflow.spec.js`](../tests/a11y/reflow.spec.js) runs three checks on every page, with the default config in light (layout doesn't depend on the color mode), one test per page. *Reflow* (WCAG 1.4.10) loads the page at 320×256 and fails when it scrolls sideways: each outermost element whose box passes the viewport's edge is a `reflow` violation, named after the nearest `id` (a kitchen sink section's heading), its tag and first classes, like `#with-icons svg.bi.flex-shrink-0`, with how far it sticks out. What's inside a scroll container or a fixed element doesn't count, except an absolutely positioned element that escapes a scroll container that isn't positioned itself. *Text spacing* (1.4.12) loads the page at 1280×720, injects the four declarations a user style sheet would (line height 1.5, paragraph spacing 2em, letter spacing .12em, word spacing .16em, all `!important`), checks they took (a layered `!important` beats an unlayered one), and fails on what the injection adds: an element with `overflow: hidden` that now cuts its text, or two texts that now overlap. Truncation by design (`.text-truncate`, a combobox value) counts, as WCAG failure F104 says. *Resize text* (1.4.4) injects `html { font-size: 200% }` on the same 1280px page and runs the reflow check again, plus the clipping half of the text spacing check, which finds the layouts that keep their desktop breakpoint while their text doubles: Bootstrap's breakpoints are in `px`, so a larger default font size never switches a page to its narrow layout. Its entries in `known-issues.js` take `rule: 'reflow'`, `'text-spacing'` or `'resize-text'` and match the name with `target`; two-dimensional content (tables), docs examples built for a desktop width and screens laid out for one get a `reason`, and the report goes to `reports/a11y/default/light/reflow/<page>.json`:

```sh
npm run test:a11y -- -g reflow
npm run test:a11y -- -g "reflow light-default /kitchen-sink/components-alert"
```

The playground's own UI can mislead a tester too: a toolbar that fails contrast or a switcher without names looks like Bootstrap's doing. [`playground-ui.spec.js`](../tests/a11y/playground-ui.spec.js) runs axe on the home, compare, matrix and sizes pages, whole but for the pages they frame, and on the compare page again with *Diff tokens* on. Then it loads a kitchen sink page with the toolbar and scans the toolbar alone: its pill, its first-visit hint, its settings panel open, the tab order overlay, the token inspector's panel, and the page switcher open. It runs with the default config, in light and dark, as `playground ui <theme> › …`. axe reads open shadow roots, where the toolbar, the switcher and the overlay render. Every violation there is the playground's to fix: none goes in `known-issues.js`. Where a Bootstrap bug shows in the playground's own pages, like the light mode link color, the fix is a workaround listed in [Known workarounds](known-workarounds.md):

```sh
npm run test:a11y -- -g "playground ui"
```

With every config, the scan loads about 6,000 pages in each direction. On pull requests, [`.github/workflows/a11y.yml`](../.github/workflows/a11y.yml) scans what [`npm run test-scope`](#console-crawl) finds, with the same rules as the console crawl: the default config on every page, the changed configs on every page and the changed pages with every config, or everything after a shared change like a `tests/a11y/` edit. Everything runs every night, on demand and on the canary's pull request, split across sixteen parallel jobs of about 9 to 14 minutes each. Each job uploads its `reports/a11y/` as an artifact, and a summary job writes the `a11y-summary` table to the run's summary, then fails when a job failed or didn't finish, since a job that hits its 30-minute timeout counts as cancelled rather than failed. Locally, limit a run the same way:

```sh
A11Y_CONFIGS=all A11Y_SCOPE='{"full":false,"configs":["pill"],"urls":[]}' npm run test:a11y
```

## Reproduction specs

A reproduction in `issues/` can say what "fixed" looks like, either in an `assert.js` that runs in the page or, when the bug needs the keyboard or a forced pseudo-class, in a `repro.spec.js` on the `repro` fixture of [`tests/issues/fixtures.js`](../tests/issues/fixtures.js). Both record a verdict: false while the bug is there, which is the expected state, true once the fix landed. The specs are the `issues` Playwright project, Chromium only, run on a build like the other suites:

```sh
npm run test:issues
npx playwright test issues/pg-138/repro.spec.js --project issues
```

A spec whose verdict is true fails with the step to take: the fix landed upstream, so the tracking issue moves to `upstream-fixed` and the reproduction is deleted (step 3 of [Upstream issue tracking](../CLAUDE.md#upstream-issue-tracking)). The Chromium job of [`smoke.yml`](../.github/workflows/smoke.yml) runs the project on every pull request and every night, and `npm run check-issues` runs every reproduction's spec or assertion against the dev server, with each tracking issue's label and the commands of step 3. See [Assertions](pages.md#assertions).

## Unit tests of the scripts

`npm test` runs the unit tests of the scripts with Node's built-in test runner, no browser and no dependency: [`scripts/__tests__/`](../scripts/__tests__/). `kitchen-sink.test.mjs` covers the MDX parser behind `sync-kitchen-sink` (`readExpression`, `parseAttributes`, `cleanHtml`, `extractExamples`) with the samples in [`scripts/__fixtures__/mdx/`](../scripts/__fixtures__/mdx/). `configs.test.mjs` covers the helpers of [`scripts/lib/configs.mjs`](../scripts/lib/configs.mjs), and `scripts.test.mjs` runs `new-issue`, `save-config` and `use-config` as the CLIs they are, in a temporary copy of the minimum tree: `PLAYGROUND_ROOT` points the scripts at it, so they never touch the real `configs/`, `issues/` or `src/styles/`. `compose-config.test.mjs` does the same with a copy of every config, and compiles two combinations. `mentions.test.mjs` covers how the [status sweep](bootstrap.md#weekly-status-sweep) reads a twbs/bootstrap pull request's mention of a tracking issue ([`scripts/lib/mentions.mjs`](../scripts/lib/mentions.mjs)): a closing keyword fixes it, *Addresses the Range portions of …#n* doesn't.

`npm run check` runs `check-configs`, `check-dist`, `audit-tokens`, `lint:html`, `lint` and `npm test` one after the other, keeps going after a failure and sums them up. `npm run check:full` adds `test:smoke`, `test:console` and `test:a11y`. CI runs the same steps in the Configs workflow.

## Browser engines

v6 leans on features whose support differs between engines at the floors of Bootstrap's `.browserslistrc` (Chrome 130, Firefox 132, Safari 18): `light-dark()`, `color-mix()`, `oklch()`, `:has()`, `@layer`, `<dialog>`. Every suite but the [accessibility scan](#accessibility-scan) runs in each of Playwright's engines, as one project per engine: `visual`, `visual-firefox`, `visual-webkit`, `console`, `console-firefox` and so on. The unsuffixed projects are Chromium, and `npm run test:visual`, `test:console` and `test:smoke` run only those, for speed:

```sh
npx playwright install firefox webkit   # once
npm run test:smoke:engines              # the smoke tests in all three
npm run test:console:engines            # the console crawl in all three
npm run test:visual:engines             # the visual suite in all three
npx playwright test --project smoke-webkit -g dialog
```

Failures are reported per project, so an engine-only failure stands out. It's usually a browser difference that Bootstrap doesn't handle, like WebKit leaving focus behind a drawer that opens ([#158](https://github.com/julien-deramond/bootstrap-test-playground/issues/158)). It gets a tracking issue like any other bug, and its entry in `known-issues.js` takes `engines: ['webkit']` so it only applies there.

Visual baselines are per engine, since fonts and native controls render differently: Chromium's in `tests/visual/screenshots/<platform>/`, the others' in `tests/visual/screenshots/<platform>/visual-firefox/` and `visual-webkit/`. The `update-baselines` label records all three, Firefox and WebKit only on the pages a pull request changes, and `update-all-baselines` on every page (see [In CI](#in-ci)).

In CI, pull requests run the smoke tests in all three engines, scoped to what they change in Chromium and on the working copy and dist in Firefox and WebKit ([`smoke.yml`](../.github/workflows/smoke.yml)). They run the visual suite ([`visual.yml`](../.github/workflows/visual.yml)) and the console crawl, scoped to what they change ([`console.yml`](../.github/workflows/console.yml)), in Chromium. `smoke.yml` also runs every variant in all three engines every night, and `console.yml` crawls everything in Chromium. [`engines.yml`](../.github/workflows/engines.yml) runs the console crawl and the visual suite in Firefox and WebKit every night, and on demand from the *Actions* tab.

A baseline records whatever an engine renders, bugs included, so it's worth comparing engines before trusting one. Comparing every kitchen sink example across the three, with text hidden, found one engine-only difference that isn't font metrics or native controls: WebKit leaves a `<legend>` in a `fieldset.row` above the row ([#169](https://github.com/julien-deramond/bootstrap-test-playground/issues/169)).

To add a device preset, such as a phone viewport with touch, add it to `ENGINES` in [`playwright.config.js`](../playwright.config.js), like `iphone: devices['iPhone 15']`. Every console and smoke scenario then also runs as `console-iphone` and `smoke-iphone`.

## Running two suites at once

Every suite serves its build on port 4179 and stops with "http://localhost:4179 is already used" when another run holds it. To run suites in two worktrees at the same time, give each its own port with `PLAYWRIGHT_PORT`:

```sh
PLAYWRIGHT_PORT=4180 npm run test:a11y
```

Without it the port stays 4179, which is what CI uses. `PLAYWRIGHT_BASE_URL` still wins when set: the suite then uses that server and starts none.
