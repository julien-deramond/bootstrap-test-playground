# Checks and audits

Static checks that compile Bootstrap and read its output. They need no browser, except for the `--render` variants. `npm run update-bootstrap` and the *Configs* workflow run them, and the [nightly canary](bootstrap.md#nightly-canary) runs them all.

## Checking configs

A config only compiles when a page uses it, so a Bootstrap update that renames a Sass variable or a token map can break one without anyone noticing. `npm run check-configs` compiles `main.scss` of the working copy, of every folder in `configs/` and of every reproduction in `issues/`. It uses Sass, then `postcss.config.js`, the way Vite does, and runs `tokens.css` through PostCSS too:

```
Bootstrap: twbs/bootstrap#main @ 624c7b98c

✓ src/styles
✓ configs/default
! configs/shadcn: 1 warning
    Deprecation [color-functions]: darken() is deprecated. …
      at configs/shadcn/_custom.scss:15:13
✗ issues/42928: This variable was not declared with !default in the @used module.
    at issues/42928/main.scss:10:39
```

It exits with an error when a folder fails to compile, and with `-- --strict` when there is any warning, `@warn` and Sass deprecations included. It honors `BOOTSTRAP_PATH`, like the dev server. `npm run update-bootstrap` runs it against the newly installed commit. [`.github/workflows/configs.yml`](../.github/workflows/configs.yml) runs it on every pull request and every push to `main`, and shows each warning as an annotation.

## Linting the code

The playground follows Bootstrap's conventions (two spaces, no semicolons, logical properties), so that a reproduction or a config can be pasted upstream unchanged. `npm run lint` checks three things:

- `npm run lint:js` runs [ESLint](https://eslint.org/) with [`eslint.config.js`](../eslint.config.js) on the scripts, the tests, the reproductions and the playground's own JavaScript. The config is Bootstrap's (`eslint-config-xo` and the unicorn and import plugins), with a few style rules off that the one-off scripts and test steps would trip over.
- `npm run lint:css` runs [Stylelint](https://stylelint.io/) with [`stylelint-config-twbs-bootstrap`](https://github.com/twbs/stylelint-config-twbs-bootstrap) and [`stylelint.config.mjs`](../stylelint.config.mjs) on every `.css` and `.scss` file, configs and reproductions included. Generated files are skipped (see [`.stylelintignore`](../.stylelintignore)). Stylelint stays on version 16, which that config supports.
- `npm run lint:format` runs [Prettier](https://prettier.io/) in check mode on the HTML of `pages/` and `screens/`. `kitchen-sink/` is generated, so it is left alone.

`npm run lint:fix` fixes what can be fixed on its own. Code that comes from an upstream report is still linted: when a finding is the report's own code, silence it where it happens with a `/* stylelint-disable-next-line <rule> */` or an `// eslint-disable-next-line <rule>` comment, so the reproduction stays as reported. The *Lint* workflow ([`.github/workflows/lint.yml`](../.github/workflows/lint.yml)) runs the three on every pull request and every push to `main`.

## Validating HTML

Invalid markup can hide or fake a Bootstrap bug: a `<div>` inside a `<button>`, a duplicate id, an unknown element. `npm run lint:html` validates every page, the home page, `compare.html` and the reproduction template with [html-validate](https://html-validate.org/), the validator Bootstrap uses for its docs. It uses the `html-validate:standard` preset, which checks validity (content models, duplicate ids, attributes) rather than style. Bootstrap's own docs config only checks duplicate ids.

It lists errors by file, so duplicate ids read per page. The kitchen sink has none: each example's ids are the docs' own, and the generator suffixes repeated section headings (`-2`, `-3`). An error in `kitchen-sink/` is an upstream docs bug, since those pages are generated. It gets a tracking issue and an entry in [`scripts/known-html.mjs`](../scripts/known-html.mjs); fix errors in the playground's own pages instead. The lint fails on a new error and on an entry that no longer matches. The *Configs* workflow runs it.

## Checking the dist

Findings here only carry over upstream if the playground compiles Bootstrap the way Bootstrap does. `npm run check-dist` compiles `configs/default/` the way Vite does and compares the result with `dist/css/bootstrap.css` as Bootstrap's own build makes it from the same commit (see [Dist files built from source](bootstrap.md#dist-files-built-from-source)), rule by rule. It ignores comments, the banner, the source map and formatting:

```
✗ playground vs Bootstrap’s build: 1 changed, 1 only in playground
    changed: @layer components > .badge
    only in playground: @layer components > .badge-dot
    full diff: reports/dist/pipeline.diff
```

It doesn't compare with the `dist/` committed upstream: Bootstrap only rebuilds it for releases, so between two it lags behind the source, and the check would fail on every change to the Sass, as in [#354](https://github.com/julien-deramond/bootstrap-test-playground/issues/354). Since both sides compile the same source, a difference means the playground's pipeline moved away from Bootstrap's build: update `postcss.config.js` (or `scripts/lib/compile.mjs`) to match Bootstrap's `build/postcss.config.mjs`. With `BOOTSTRAP_PATH`, both sides use that checkout, so it also checks a branch you're working on.

The normalized CSS and the full diff go to `reports/dist/`. `npm run update-bootstrap` runs the check after each update, and so does the *Configs* workflow on every pull request, which uploads `reports/dist/` as the *dist-drift* artifact when it fails.

## Auditing tokens

A token that is read but never defined silently drops its declaration. A token that is defined but never read does nothing when you override it. Both are easy to miss and easy to detect. `npm run audit-tokens` compiles every config, reads its `--bs-*` custom properties and reports four kinds of findings, each with the Sass file and line:

| Kind | Meaning |
| --- | --- |
| `undefined` | Read without a fallback and never defined. Usually a bug, like a renamed token |
| `hook` | Read with a fallback and never defined: a customization hook, listed so a new one stands out |
| `unused` | Defined and never read: a scale meant for users, or a dead token |
| `foreign` | Defined only on one component and read on an unrelated selector, which is usually intended composition, like `.combobox-toggle.form-control` |

[`scripts/known-tokens.mjs`](../scripts/known-tokens.mjs) lists the known findings, each with its tracking issue or the reason it is intended. By default the report only shows the others, so it stays empty until something changes:

```
✓ configs/default: 0 new, 276 known
✗ configs/rounded: 1 new, 276 known
  Read without a fallback, never defined (undefined): 1
    --probe-color
      .probe  configs/rounded/_custom.scss:14
```

An entry can be limited to some configs with `configs: ['no-shadows']`. It then also applies to the reproductions copied from them. `npm run new-issue pg-173 -- --config no-shadows` records the config in the page as `<meta name="playground-config" content="no-shadows">`, and the audit reads it. So the tokens `$enable-shadows: false` leaves unread are known in `issues/pg-173/` too, with no entry that names it. A [composed config](customizing.md#combining-configs) gets the entries of the configs on its README's `Composed from:` line the same way.

`-- --all` lists the known findings too. `-- issues/pg-173` audits only the folders given, which is quicker on a new reproduction, but can't tell which known entries no longer match anywhere: run the whole audit before you push. The audit fails on a new finding, and on a known entry that no longer matches anything, so a fix upstream gets noticed. `npm run update-bootstrap` runs it after each update, and the *Configs* workflow on every pull request. Record a new bug as an upstream issue (see [Upstream issues](../CLAUDE.md#upstream-issue-tracking)) and add it to `known-tokens.mjs` with the issue number.

To browse the same analysis token by token, with each token's declarations, readers and live values in every color mode, open the [token reference](pages.md#token-reference), `pages/tokens.html`. It shares the analysis with the audit through [`scripts/lib/token-audit.mjs`](../scripts/lib/token-audit.mjs), so its flags match the report for the config the toolbar loads.

The static audit can't see a token that is read but shadowed, like a hard-coded value that wins over it on the same element (the checkbox radius next to `--check-border-radius`, until twbs/bootstrap#43422). `npm run audit-tokens -- --render` checks the rendering instead. It starts a dev server, and for each of the ~630 component tokens of `configs/default`:

1. It finds an element that defines the token and contains one that reads it, on the kitchen sink pages first, then the other pages.
2. It overrides the token there with a series of test values (a color, a length, a keyword, `none`…).
3. It compares computed styles, including the `::before`, `::after`, `::backdrop`… that read it, then screenshots.

It takes about four minutes and writes one line per token to `reports/tokens/render.md`: *effective*, *no visible effect*, *not read*, or why it couldn't tell (no example on any page, or a hover or focus state the pages don't show). A token with no visible effect on a page may be masked there by a utility or the page's own CSS, so check the page before filing it upstream.

## Sizes

A config that adds a theme color or turns on every utility has a size cost, and a jump in output size is an early sign of a Sass loop gone wrong. `npm run check-size` measures, minified, gzipped and brotli-compressed:

- `css/<config>`: each saved config's CSS, compiled like the playground and minified with Lightning CSS at Bootstrap's browser floors, like `vite build`. The working copy isn't measured.
- `dist/…`: Bootstrap's `bootstrap.min.css`, `bootstrap.min.js` and `bootstrap.bundle.min.js`, as users download them, [built from the commit's source](bootstrap.md#dist-files-built-from-source) rather than the committed ones, which only follow releases.
- `src/bootstrap.bundle.js`: `js/src` and its dependencies bundled and minified with Rolldown's defaults, without Bootstrap's build settings.

```
File                          Minified  Gzip     Brotli   Brotli change
css/default                   370.1 KB  49.8 KB  35.4 KB  ±0
dist/bootstrap.bundle.min.js  211.4 KB  57.8 KB  49.3 KB  ±0
src/bootstrap.bundle.js       186.1 KB  53.5 KB  46.5 KB  ±0
```

It compares the brotli size with the last entry of [`sizes/history.json`](../sizes/history.json) and flags a change of more than 2%, without failing. Brotli, because it matches byte for byte on every platform, while Node's gzip output varies by up to 0.3% between macOS and the Linux runners on identical files. Gzip is still listed, as a server would send it. `-- --record` adds the current Bootstrap commit to the history (or replaces its entry). `npm run update-bootstrap` records after each update, and so does the [nightly canary](bootstrap.md#nightly-canary), whose report has the table with each file's change. [`/sizes.html`](../sizes.html) shows the latest sizes, their change and each file's history. A config edited between two updates shows up in the next change too.

## Option combinations

`scss/_config.scss` has a dozen `$enable-*` flags, plus `$color-mode-type`, and they interact: shadows and gradients, grid and CSS grid, transitions and reduced motion. `npm run compile-matrix` compiles Bootstrap under about 80 combinations in a few seconds: the defaults, every flag on, every flag off, each option toggled alone and each pair of options toggled together. It fails when:

- a combination doesn't compile, and it names the combination;
- toggling an option leaves the CSS byte-identical, meaning the option does nothing;
- toggling one option changes nothing once another is toggled, although it does on its own, meaning the first masks it.

```
Combination            Status  Size      Δ default  Rules  Warnings  Notes
default                ok      481.4 KB  ±0         4419   0
all-off                ok      418.7 KB  −62.6 KB   3794   0
rounded=false          ok      469.2 KB  −12.1 KB   4366   0
color-mode-type=data   ok      481.4 KB  ±0         4419   0         identical to default
✓ color-mode-type: toggling it leaves the CSS byte-identical (known: only changes the output of the color-mode() mixin, …)
```

Options known to do nothing are listed in [`scripts/known-options.mjs`](../scripts/known-options.mjs), with their tracking issue or the reason. The full table is in `reports/matrix/summary.md`, and each combination's CSS is next to it, ready to diff. `npm run update-bootstrap` runs the matrix after each update, and so does the *Configs* workflow.

## Auditing RTL

Bootstrap v6 has no RTL stylesheet. It relies on logical properties (`margin-inline-start`, `inset-inline-end`), so every declaration that still uses the physical left or right either renders the same in both directions by design or is an RTL bug. `npm run audit-rtl` compiles `configs/default` and lists them, each with its Sass file and line:

- physical properties: `left`, `margin-right`, `border-top-left-radius`…
- directional values: `left`/`right` keywords (`background-position: right …`, `to right` gradients), an x offset (`translateX()`, a non-centered `transform-origin`), a rotation, a mirror (`scaleX(-1)`) or a slanted gradient, including in custom properties
- shorthands whose left and right sides differ, and shadows with an x offset

It leaves out what renders the same in both directions: `left: 0` with `right: 0` in the same rule, `left: 50%` with `translateX(-50%)`, and declarations that a `:dir(rtl)` or `[dir=rtl]` rule overrides for the same selector. Known findings are listed in [`scripts/known-rtl.mjs`](../scripts/known-rtl.mjs), with their tracking issue or the reason. The audit fails on a new finding and on an entry that no longer matches. `npm run update-bootstrap` runs it, and so does the *Configs* workflow.

The static list can't tell a bug from a deliberate choice. `npm run audit-rtl -- --render` looks at the result instead. It starts a dev server, screenshots each of the ~480 kitchen sink examples in LTR and in RTL, mirrors the RTL screenshot and compares it with the LTR one. A docs example should be its own mirror image, so what differs is a lead: a divider on the outer edge, a chevron on the wrong side. Text is made transparent first, since glyphs don't mirror. Some images are meant not to mirror either, like a check mark or a logo.

```
482 kitchen sink examples compared, 54 differ from their mirror image:
     8289 px  /kitchen-sink/forms-range.html#value-bubble
     5643 px  /kitchen-sink/components-avatar.html#stack-with-sizes
     1317 px  /kitchen-sink/components-badge.html#positioned
       36 px  /kitchen-sink/components-button-group.html#dividers
```

It takes under a minute and writes `reports/rtl/render.md`, with one image per example: the LTR screenshot, the mirrored RTL one and their difference in magenta. `--page=range` limits it to matching pages, and `--min-pixels=<n>` sets how many pixels must differ for an example to be listed (10 by default).

## Auditing motion

`$enable-reduced-motion` and `$enable-transitions` promise that motion can be removed, for the reader or for everyone. `npm run audit-motion` checks every transition, animation and smooth scroll of `configs/default`, each with its Sass file and line. Each one is:

- **guarded**: only declared under `@media (prefers-reduced-motion: no-preference)`;
- **stopped**: a `prefers-reduced-motion: reduce` rule sets it to `none`;
- **slowed**: a `reduce` rule only changes a custom property it reads, like a spinner's speed;
- **uncovered**: it moves whatever the reader's setting.

Then it compiles the two motion configs. [`configs/no-transitions`](../configs/no-transitions/) (`$enable-transitions: false`) must have no transition left, and [`configs/no-reduced-motion`](../configs/no-reduced-motion/) (`$enable-reduced-motion: false`) no `prefers-reduced-motion` query. Known findings are listed in [`scripts/known-motion.mjs`](../scripts/known-motion.mjs), with their tracking issue or the reason. The audit fails on a new finding and on an entry that no longer matches.

`npm run audit-motion -- --render` watches the browser instead, so it also sees motion started by Bootstrap's JavaScript. It opens every kitchen sink page twice: with `prefers-reduced-motion: reduce` emulated, where nothing may move, and with `configs/no-transitions`, where nothing may transition. On each page it records what runs once loaded, then clicks every toggle and focuses every field, and records what `document.getAnimations()` returns after each step. It takes about a minute and a half and writes `reports/motion/render.md`. The `runtime` patterns in `known-motion.mjs` match what it sees.

`npm run update-bootstrap` and the *Configs* workflow run the static audit. The *Console crawl* workflow runs `--render`.

## Auditing cascade layers

Bootstrap declares `@layer colors, config, root, reboot, layout, content, forms, components, custom, helpers, utilities`, and the [customization rules](customizing.md) rely on it: global tokens stay unlayered, component overrides go in `@layer custom`, helpers and utilities win. `npm run audit-layers` maps every rule of `configs/default` to its layer and reports:

- **unlayered** rules, other than the global tokens on `:root`, `:host` and `[data-bs-theme]`. An unlayered rule beats every layer, so neither a utility nor `@layer custom` can override it.
- **undeclared** layers: an `@layer` block missing from the statement is ordered after `utilities`.
- **split** files: a Bootstrap source file whose rules land in more than one layer.
- every **`!important`**, grouped by rule. Across layers `!important` reverses the order: one in `reboot` beats one in `utilities`, and beats an unlayered one too.
- with a `BOOTSTRAP_PATH` checkout, a layer list in Bootstrap's `AGENTS.md` that differs from the statement (npm doesn't ship that file).

Known findings are listed in [`scripts/known-layers.mjs`](../scripts/known-layers.mjs), with their tracking issue or the reason. The audit fails on a new finding and on an entry that no longer matches.

[`issues/pg-27/`](../issues/pg-27/) checks the rules themselves in the browser. Each check uses an override in that reproduction's own `tokens.css` or `_custom.scss`, the files the rules are about, with a `:where()` selector so only layer order can make it win, and shows a pass or fail marker. `npm run audit-layers -- --render` reads the markers. A check that fails with a `data-issue` is a known upstream bug; one that passes with it may be fixed. `npm run update-bootstrap` and the *Configs* workflow run the static audit, and the *Console crawl* workflow runs `--render`.

## Auditing partial imports

The Sass docs offer two ways in: all of Bootstrap, or "Option B", `root` first and then only the partials a site needs. [`configs/partial/`](../configs/partial/) is Option B as the docs write it. `npm run audit-partials` compiles every partial alone after `root` (`alert`, `forms`, `forms/check`…), leaving out the mixins, the vendored code, the entry points and, in a `BOOTSTRAP_PATH` checkout, Bootstrap's Sass unit tests (`scss/tests/`), and reports:

- **error:** a partial that doesn't compile that way
- **needs:** a partial that reads, without a fallback, tokens that only another partial defines, so leaving that one out drops the declaration. Tokens no partial defines are [`audit-tokens`](#auditing-tokens)' findings.
- **with:** a `@use … with (…)` that doesn't reach its entry point: `config` and `theme` before `root`, `root` with `$root-tokens`, a component with its token map, a folder index with a file's map, `utilities` before `utilities/api`

Its output is the dependency map. Known findings are listed in [`scripts/known-partials.mjs`](../scripts/known-partials.mjs), with their tracking issue or the reason. The audit fails on a new finding and on an entry that no longer matches. `npm run update-bootstrap`, the *Configs* workflow and the canary run it.

A grep can't say whether a component looks themed. [`pages/theme-matrix.html`](../pages/theme-matrix.html) shows the same list next to what each component does in the browser, measured under every theme color (see [Theme matrix](pages.md#theme-matrix)).

## Auditing themeable components

The `.theme-*` classes set generic `--theme-*` tokens, and a themeable component reads them with a fallback to its own default (`var(--theme-bg, var(--primary-base))`). The theme docs say "not every component does" without listing which. `npm run audit-themes` reads the Sass partials of `bootstrap/scss/` (or `BOOTSTRAP_PATH`) and reports each one that contains no `var(--theme-`. It leaves out the files that define things rather than style a component: the entry points and folder indexes, `_config`, `_colors`, `_theme`, `_root`, `_functions`, `mixins/`, `layout/` and `utilities/_api`.

[`scripts/known-themes.mjs`](../scripts/known-themes.mjs) lists every such partial, with the `reason` it is intended (a neutral surface, `currentcolor`, a fixed semantic color) or the tracking `issue` when it should react and doesn't. The audit fails on a partial that isn't listed, and on an entry that no longer matches, because the partial reads a theme token now. `npm run update-bootstrap`, the *Configs* workflow and the canary run it.

## Sass and tokens.css equivalence

Bootstrap's Sass docs offer two ways to change a token: at compile time through `@use "bootstrap/scss/bootstrap" with (…)`, and at runtime with a CSS custom property, which is what a config's `tokens.css` does. They diverge when Sass consumes a value at compile time: a scale folded from `$spacer`, a utility that writes a map's value instead of reading its token, a `$root-tokens` key a loop overwrites, a `null` key that removes a declaration. That's exactly what someone hits when moving a config from one path to the other.

`npm run check-equivalence` makes the same customization both ways. The pairs are in [`scripts/equivalence-pairs.mjs`](../scripts/equivalence-pairs.mjs): a radius step, the spacer and a spacer step, the button and control paddings, the alert paddings, a theme color sub-key and the border width, through their Sass variable or map and, where the docs suggest it, through `$root-tokens`. For each pair:

1. **Static**: it compiles the Sass side and compares the CSS with Bootstrap's defaults. Each change is either one tokens.css makes too, or one only Sass makes, computed or consumed at compile time. It also lists the tokens the Sass side never changes, and the rules that declare a layered token again, like size modifiers, which a `@layer custom` override replaces and Sass doesn't.
2. **Render**: it starts a dev server, opens every kitchen sink page with Bootstrap's defaults, with the Sass side and with the tokens side, screenshots each example in light mode and compares the two sides pixel by pixel. For the first examples that differ, it lists the computed styles that do.

```
✓ alert-padding: equivalent: 0 of 7 examples differ (Sass changes 6, tokens.css 6)
! radius-root-tokens: diverges: 147 of 481 examples differ (Sass changes 0, tokens.css 106)  (#334)
    The Sass side never changes --bs-radius-5: it keeps its default value everywhere.
! spacers: diverges: 94 of 481 examples differ (Sass changes 110, tokens.css 16)  (#332)
    Only the Sass side changes 126 declarations, computed or consumed at compile time:
      - margin-block-end on .mb-3, :where(.space-y-3 > :not(:last-child)) and 10 more (utilities): .5rem → .75rem, 12 declarations
```

*Sass changes* and *tokens.css* count the examples each side changes from the defaults, so a pair that changes nothing on either side shows *no visible effect* rather than a false *equivalent*. All three use the 10 pixel threshold of the other renders, so anti-aliasing doesn't count as a change. The run takes about six minutes and writes `reports/equivalence/report.md`, with an image per example that differs: Sass, tokens.css and their difference in magenta. `--pair=spacer,radius` and `--page=button` narrow it, and `--static` skips the browser and only compares the CSS, in seconds. A page that gives no result within two minutes, as happens when a headless tab stalls on a busy machine, is tried once more in fresh tabs, then skipped and listed in the report.

[`scripts/known-equivalence.mjs`](../scripts/known-equivalence.mjs) lists the pairs known to diverge, with their tracking issue or the reason it's intended, and [`configs/README.md`](../configs/README.md#sass-or-tokenscss) sums them up for whoever writes a config. The check fails on a pair that diverges without an entry, and on an entry whose pair no longer diverges (not with `--page` or a skipped page, which may leave its examples out). Record a new divergence as an upstream issue (see [Upstream issues](../CLAUDE.md#upstream-issue-tracking)) before adding it. To check another customization, add a pair: `sass` is the body of `with (…)`, `tokens` a tokens.css, and `pages` an optional filter on the kitchen sink pages.

## Comparing with Bootstrap 5

`configs/v5/` rebuilds Bootstrap 5's default look on Bootstrap v6's tokens, and `npm run check-v5` tells how close it is. Bootstrap 5's CSS can't style v6 markup (the class names differ), so the two never share a page. The check loads each side alone in headless Chromium: the pinned `bootstrap5` dev dependency (`bootstrap@5.3.x`, its `dist/css/bootstrap.css`) with v5 markup, and `configs/v5/main.scss` compiled like every config with v6 markup. It reads the same values from both, in light and dark.

[`scripts/lib/v5-reference.mjs`](../scripts/lib/v5-reference.mjs) holds what is measured: each root custom property of v5 with the v6 token that carries it (colors, grays, the theme colors' emphasis, subtle and border steps, text and surface colors, radii, shadows, fonts, the border width, the focus ring), and a set of components written twice, `.btn-primary` and `.btn-solid.theme-primary`, then outline buttons, sizes, form controls, cards, badges, alerts, list groups, pagination, progress bars, checkboxes and tables. Each probe lists the computed properties that make its look: colors, padding, border width and radius, height, font size and weight, line height. Colors compare within one step of 8-bit rounding, lengths within a quarter of a pixel.

A difference that isn't in [`scripts/known-v5.mjs`](../scripts/known-v5.mjs) fails the check, and so does a listed one that no longer differs. Update `bootstrap5` by hand when Bootstrap 5.3 releases a patch: the check then shows what moved. `npm run check-v5 -- --all` also prints the known differences.
