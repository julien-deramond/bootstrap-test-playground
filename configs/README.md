# Configs

Each folder here is a saved **config**: a snapshot of the three style files that shape Bootstrap in this playground.

| File | Role |
| --- | --- |
| `main.scss` | Compiles Bootstrap, optionally with a Sass `with (...)` configuration |
| `_custom.scss` | Custom Sass rules, in Bootstrap's `custom` cascade layer |
| `tokens.css` | Runtime CSS custom properties |
| `README.md` | What the config is for, from [the template](../scripts/templates/config/README.md): a first paragraph, which the toolbar, the home page and the table below show, a `Category:` line, then *What it stresses*, *Pages to check* and *Known gaps* |

The working copy in `src/styles/` has the same layout, and so does every reproduction in `issues/`.

## Workflow

```sh
# Snapshot the working copy (src/styles/) once it holds a good test case.
# A new config's README.md starts from scripts/templates/config/README.md.
npm run save-config rounded-dark -- "Large radii and a dark-first palette" --category themes

# Regenerate the table below after editing a README (save-config does it too)
npm run configs-table

# Preview any config live: pick it in the toolbar's "Config" list or the home page's "Configs" section,
# or add ?config=rounded-dark to the URL

# Stack tokens-only configs on a base: square's Sass and tokens, then dark-first's tokens.css
# (the toolbar's "Layer" checkbox does the same): ?config=square+dark-first

# Combine any configs, Sass options included, as a new config: a later one wins over an earlier one
# (see docs/customizing.md, "Combining configs")
npm run compose-config square compact -- --as square-compact

# Start an issue reproduction from a config (default: `default`)
npm run new-issue 42928 -- --config rounded-dark

# Make a config the working copy, replacing src/styles/
npm run use-config rounded-dark

# See what a config changes compared with default, or compare two
npm run diff-config -- rounded-dark
npm run diff-config -- pill square
```

`default` holds Bootstrap's defaults. Keep it pristine.

### Saving from the browser

The toolbar's token editor (<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>, see [Token editor](../docs/pages.md#token-editor)) saves a config too, on the dev server only (`npm run dev`). Its *Save as config* copies the config you're viewing, not `src/styles/`, appends the `tokens.css` of its layers when it's a composition (`square+dark-first`), then your token edits, to its `tokens.css`, and starts its README the way `npm run save-config` does, which runs the same code (`saveConfig()` in `scripts/lib/configs.mjs`). The page then switches to the new config. What's left is by hand: fill in the README, then run `npm run configs-table`, `npm run check-configs` and `npm run audit-tokens`.

The dev server only takes the request from its own pages (a JSON `POST` with the server's own `Origin`), refuses `default` and a name that isn't lowercase letters, digits and dashes, and asks before it overwrites an existing config.

## What a config changes

A config's effect is spread across its `with (…)` block, `_custom.scss` and `tokens.css`. `npm run diff-config -- <a> [<b>]` compiles both the way the dev server does, with `tokens.css` on top, and lists what differs: the tokens first, global ones on `:root` then per selector, then the other declarations, rule by rule. Each side is a config name, `working` for `src/styles/`, or a folder with a `main.scss`, like `issues/pg-27`. With one argument, it compares `default` with it.

```
$ npm run diff-config -- pill
default → pill, Bootstrap from twbs/bootstrap#main @ 6258ed42f

Tokens: 0 added, 0 removed, 29 changed

  Global (:root): 9
    --radius-1: 0.125rem → 0.5rem
    …
Rules: 0 added, 0 removed, 36 changed
```

Names are compared without their prefix, so `prefix-x` and `prefix-none` only show what they change besides it. Declarations are keyed by their at-rules too (`@layer components > @media (width < 576px) > .menu`), and a `tokens.css` override on `:root` counts as a change of the token Bootstrap sets on `:root, :host`. `--tokens-only` leaves out the rules, and `--json` prints everything as `{ a, b, tokens: { added, removed, changed }, rules: { added, removed, changed } }`. It honors `BOOTSTRAP_PATH` and exits 0 whatever the difference.

The toolbar shows the same token list for the current config: *What … changes* in the panel's *Config* section. The dev server computes it when the list opens, and builds write it next to each config as `changes.json`. With the CSS from dist, it lists only what the config's `tokens.css` changes, since its Sass can't apply.

## Sass or tokens.css

A token can change in `main.scss`, through `with (…)`, or in `tokens.css`, at runtime. The docs present the two as equivalent, and mostly they are: `npm run check-equivalence` makes the same customizations both ways and finds the alert paddings, the `--btn-input-*` control paddings, a theme color sub-key passed as a whole `$theme-colors` sub-map and the border width render the same. These don't (see [Sass and tokens.css equivalence](../docs/audits.md#sass-and-tokenscss-equivalence)):

| Customization | Sass `with (…)` | tokens.css | Tracking |
| --- | --- | --- | --- |
| The spacing scale | `$spacer` scales every `--spacer-*` step, utility and gutter | `--spacer` only moves what reads it directly: alert, list group, popover, drawer, tooltip and form field paddings | [#333](https://github.com/julien-deramond/bootstrap-test-playground/issues/333) |
| A spacing or radius step | `$spacers` and `$radii` also change the utilities and gutters | `--spacer-3` or `--radius-5` misses `.p-3`, `.g-3`, `.rounded`… which write the value | [#332](https://github.com/julien-deramond/bootstrap-test-playground/issues/332) |
| A generated root token: radius and spacer steps, theme color sub-keys, font sizes, `--radius-pill`… | `$root-tokens` is silently overwritten: use the map the token comes from (`$radii`, `$theme-colors`…) | Works | [#334](https://github.com/julien-deramond/bootstrap-test-playground/issues/334), [#176](https://github.com/julien-deramond/bootstrap-test-playground/issues/176) |
| A component token that a modifier sets again, like the button paddings and `.btn-sm` | `$button-tokens` changes the default, sizes keep theirs | An override in `@layer custom` on the base classes beats the size modifiers too. To resize every size, change the `--btn-input-*` root tokens instead | Intended: the cascade |

So a *tokens only* config, which also applies on top of the prebuilt dist (`?css=dist`), has to set every step a Sass variable would derive, and its utilities keep their default values. The other way round, `configs/square/` sets `--radius-pill` in `tokens.css` because `$root-tokens` can't.

## Gaps across design systems

A port's *Known gaps* are the tokens Bootstrap would need and doesn't have. This table gathers them, one row per missing token, so the ones needed most often show first. Add a row or a system when a port finds a gap ([how](PORTING.md#4-record-the-gaps)). It sits outside the generated table below, so `npm run configs-table` leaves it alone.

| Token Bootstrap would need | Systems | Workaround | Tracking |
| --- | --- | --- | --- |
| Focus ring placed outside the border | shadcn | `--focus-ring-offset: 0` in `_custom.scss` on buttons, checks, radios and form controls | None yet |
| Button shadow on solid and outline buttons | shadcn | `box-shadow: var(--box-shadow-xs)` in `_custom.scss` | None yet |
| Hover that lightens instead of darkening | shadcn, primer (dark mode) | `--btn-hover-bg` set again with `color-mix()` in `_custom.scss` | None yet |
| Focus ring offset that buttons and nav links read from the root | primer | `--focus-ring-offset: -2px` again on every button variant in `_custom.scss` | [#609](https://github.com/julien-deramond/bootstrap-test-playground/issues/609) |
| Inner focus ring on filled buttons | primer | `box-shadow: inset 0 0 0 3px var(--theme-contrast)` in `_custom.scss` | None yet |
| Solid button border apart from its background | primer | `--btn-border-color` set again on `.btn-solid` in `_custom.scss` | None yet |
| Exact hover and active colors per theme | primer | `--btn-hover-bg` and `--btn-active-bg` set again per theme in `_custom.scss` | None yet |
| Disabled button colors instead of one opacity | primer | `--btn-disabled-opacity: 1` in `main.scss`, the colors in `_custom.scss` | None yet |
| Underline nav bar color apart from the text color | primer | `border-block-end-color` on `.nav-underline .nav-link.active` in `_custom.scss` | None yet |
| Checkbox radius | shadcn | No longer a gap: shadcn sets `--check-border-radius` in `main.scss` | [#4](https://github.com/julien-deramond/bootstrap-test-playground/issues/4) |

The candidates to port next are in [`PORTING.md`](PORTING.md#candidates).

## Saved configs

Configs are grouped by the `Category:` line of their README, one of the ids in `CATEGORIES` in [`scripts/lib/configs.mjs`](../scripts/lib/configs.mjs): `baseline`, `shape`, `color`, `typography`, `layout`, `options`, `sass`, `themes`, or `combos` for what `compose-config` writes. A config without one lands in *Other*, and an unknown id fails `npm run configs-table`. `save-config` asks for the category of a new config, or takes `--category <id>`, which also changes an existing config's. The toolbar and the home page group the configs the same way.

*Known gaps* lists the tracking issues linked from each README's section of that name. A *tokens only* config leaves `main.scss` and `_custom.scss` as in `default`, comments aside: it only changes `tokens.css`, so it also applies on top of the prebuilt dist (`?css=dist`), and on top of another config as a layer (`?config=square+dark-first`). The *Configs* workflow fails when this table is stale.

<!-- configs-table:start (generated by npm run configs-table) -->

### Baseline

Bootstrap's defaults, the reference for every other config.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`default`](default/) | Bootstrap's defaults: nothing configured, only commented examples. New issue reproductions start from this config, and `npm run use-config default` resets `src/styles/`. | – | Yes |

### Shape

Radii, from square corners to pills.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`no-rounded`](no-rounded/) | `$enable-rounded: false`: components and form controls lose their `border-radius` declarations, so everything should be square. Use it to find what hard-codes a radius or skips the `border-radius()` mixin. | – | No |
| [`pill`](pill/) | `$radius: 2rem`: controls turn into pills and the radius scale runs from .5rem to 4rem. Use it to check nested and joined corners, which small radii hide. | – | No |
| [`square`](square/) | `$radius: 0` and `--radius-pill: 0`: every radius token is 0, so everything should be square. Unlike `no-rounded`, components keep their `border-radius` declarations, so use it to find radii that don't read the tokens. | [#176](https://github.com/julien-deramond/bootstrap-test-playground/issues/176), [#177](https://github.com/julien-deramond/bootstrap-test-playground/issues/177) | No |

### Color

Palettes, theme colors and color modes.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`brand`](brand/) | Two theme colors added, `brand` (teal) and `tertiary` (pink), and two removed with `null`, `info` and `secondary`. Use it to check that Bootstrap generates everything for a new theme and that nothing still points to a removed one. | [#182](https://github.com/julien-deramond/bootstrap-test-playground/issues/182) | No |
| [`color-mode-data`](color-mode-data/) | `$color-mode-type: "data"`, with a `color-mode(dark)` rule in `_custom.scss` that dims images and placeholders in dark mode. The option only changes what the `color-mode()` mixin emits, `[data-bs-theme="dark"] img` instead of a `prefers-color-scheme` query: Bootstrap never calls the mixin, so its own CSS is byte for byte the default's. [`pages/color-modes.html`](../../pages/color-modes.html) checks the mixin with both types. | [#201](https://github.com/julien-deramond/bootstrap-test-playground/issues/201) | No |
| [`color-modes-custom`](color-modes-custom/) | Three custom color modes in `tokens.css`, next to light and dark: `blue`, the docs' example copied as is (main@6258ed4), `sepia`, a light mode on warm paper, and `dim`, a low-contrast dark mode. The toolbar offers them next to *Auto*, *Light* and *Dark* while this config is on, and `?theme=sepia` works on any page. [`pages/color-modes.html`](../../pages/color-modes.html) checks that each one sets `color-scheme` and reaches every overlay. | [#180](https://github.com/julien-deramond/bootstrap-test-playground/issues/180) | Yes |
| [`dark-first`](dark-first/) | Dark by default: without `data-bs-theme`, the page is `color-scheme: dark` whatever the OS prefers, and `data-bs-theme="light"` is the way back to light. Use it with the OS in light mode to find what follows the OS or the `data-bs-theme` attribute instead of the page's color scheme. | [#180](https://github.com/julien-deramond/bootstrap-test-playground/issues/180) | Yes |
| [`gray-cool`](gray-cool/) | `$gray: oklch(55% .03 250)`: a darker and more saturated blue-gray than the default (`oklch(60% .02 245)`). Next to `gray-warm`, it shows which neutrals follow `$gray` and which don't. | – | No |
| [`gray-warm`](gray-warm/) | `$gray: oklch(55% .03 60)`: a warm, brownish gray instead of the default blue-gray. Every neutral surface, text and border should turn warm; what stays blue-gray doesn't read the gray scale. | – | No |
| [`hue-shift`](hue-shift/) | Every hue of `$colors` rotated 180°, lightness and chroma kept: blue turns orange, green magenta, yellow blue-violet. What keeps its original hue doesn't read the color scale. | – | No |
| [`no-gradients`](no-gradients/) | `$enable-gradients: false`: range thumbs and active nav pills lose the `var(--gradient)` overlay they get by default. Use it to check that the option removes every gradient it controls, and nothing else. | – | No |

### Typography

Font families, the type scale, weights and the root font size.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`large-type`](large-type/) | 18px body text and a type scale one step larger, as for a large-type accessibility preference, with every other size left as it is. Use it to find what clips, overflows or misaligns because it was sized for 16px text. | [#188](https://github.com/julien-deramond/bootstrap-test-playground/issues/188), [#262](https://github.com/julien-deramond/bootstrap-test-playground/issues/262) | No |
| [`mono`](mono/) | One color, `--mono-base` in `tokens.css`, drives the whole palette at runtime: every hue of `$colors` is that color, and the grays are it with almost no chroma. Use it to see how far Bootstrap's `color-mix()` derivations carry, and change `--bs-mono-base` in the browser's devtools to repaint everything without recompiling. | – | No |
| [`root-62-5`](root-62-5/) | `html { font-size: 62.5% }`, the classic 1rem = 10px trick, with every global `rem` value Bootstrap exposes scaled by 1.6 to get its default look back. What's still 62.5% too small sizes itself with its own `rem` value, and a site using the trick has to override it component by component. | – | No |
| [`serif`](serif/) | A serif body stack (`ui-serif, Georgia, Cambria, "Times New Roman", Times, serif`): taller ascenders, a smaller x-height and another baseline than the sans-serif default. Use it to find what's aligned by eye for one font rather than by the line box. | – | Yes |
| [`web-font`](web-font/) | Inter for text and JetBrains Mono for code, both variable fonts self-hosted in `public/fonts/`, with tabular numbers on the whole page. Use it to find what depends on the system font's metrics: line heights, control heights, icon and text alignment. | – | Yes |
| [`weights`](weights/) | A custom `$font-weights` map: `semibold` removed with `null`, `black` (900) added, and `medium` at 550, a weight only variable fonts have. Use it to find components that hard-code a weight, and what breaks when a weight they read is removed. | [#186](https://github.com/julien-deramond/bootstrap-test-playground/issues/186), [#187](https://github.com/julien-deramond/bootstrap-test-playground/issues/187) | No |

### Layout and density

Breakpoints, containers, grids, spacing and control sizes.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`breakpoints-custom`](breakpoints-custom/) | Breakpoints `xs`, `sm`, `tablet`, `lg`, `xl` and `3xl`: `md` renamed to `tablet`, `2xl` removed and `3xl: 1920px` added. Use it to see what follows `$breakpoints` and what hard-codes the default names. Every `md:` and `2xl:` class in the pages stops responding, which is expected. | [#190](https://github.com/julien-deramond/bootstrap-test-playground/issues/190), [#191](https://github.com/julien-deramond/bootstrap-test-playground/issues/191), [#262](https://github.com/julien-deramond/bootstrap-test-playground/issues/262) | No |
| [`compact`](compact/) | A dense UI: `$spacer: .75rem`, .875rem body text and 30px controls (26px small, 36px large). Use it to find heights, paddings and icon sizes that ignore `$spacer` and the `--btn-input-*` tokens. | – | No |
| [`containers-fluid`](containers-fluid/) | No `$container-max-widths`: `.container` is as wide as the viewport at every size, like `.container-fluid`, and the responsive `sm:container` to `2xl:container` classes aren't generated. Unlike `no-containers`, containers keep their padding and centering. | – | No |
| [`grid-16`](grid-16/) | A 16-column grid with 2rem gutters: `$grid-columns: 16` and `$grid-gutter-x: 2rem`. Markup written for 12 columns keeps working but changes its proportions: `.col-6` is 37.5% wide instead of half, and a row of `.col-4`s leaves a quarter empty. That's expected. | – | No |
| [`grid-css-only`](grid-css-only/) | `$enable-grid-classes: false`: no flexbox grid (`.row`, `.col-*`, `.offset-*`, gutters), only the CSS grid. Pages built on `.row` stack their columns; that's expected, not a bug. | – | No |
| [`grid-flex-only`](grid-flex-only/) | `$enable-cssgrid: false`: no CSS grid (`.grid`, `.g-col-*`, `.g-start-*`), only the flexbox grid. Pages built on `.grid` fall back to stacked blocks; that's expected, not a bug. | – | No |
| [`no-containers`](no-containers/) | `$enable-container-classes: false`: no `.container`, `.container-fluid` or responsive containers. Almost every page here wraps its content in `.container`, so content runs edge to edge; that's expected, not a bug. | – | No |
| [`spacers-extended`](spacers-extended/) | Spacers up to 20 (8rem) and negative spacers down to -12 (-3rem), merged over the defaults. Use it to check that new keys reach every utility and token built from the scale. | – | No |
| [`spacious`](spacious/) | A roomy UI: `$spacer: 1.5rem`, 1.125rem body text, 3rem grid gutters and 48px controls (40px small, 56px large). Use it to find heights, paddings and icon sizes that ignore `$spacer` and the `--btn-input-*` tokens. | [#262](https://github.com/julien-deramond/bootstrap-test-playground/issues/262) | No |

### Options

The `$enable-*` flags for shadows, motion, pointers and scrolling.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`no-button-pointers`](no-button-pointers/) | `$enable-button-pointers: false`: buttons keep the default arrow cursor instead of `cursor: pointer`. Nothing changes in screenshots; hover buttons to check it. | – | No |
| [`no-reduced-motion`](no-reduced-motion/) | `$enable-reduced-motion: false`: transitions and animations ignore `prefers-reduced-motion`. Use it to check that the option removes every reduced-motion query (`npm run audit-motion`), and to see all motion even with the OS setting on. | [#146](https://github.com/julien-deramond/bootstrap-test-playground/issues/146) | No |
| [`no-shadows`](no-shadows/) | `$enable-shadows: false`: components lose their `box-shadow` declarations, so nothing should cast a shadow but focus rings and opt-in utilities. Use it to find shadows that skip the `box-shadow()` mixin. | [#173](https://github.com/julien-deramond/bootstrap-test-playground/issues/173) | No |
| [`no-transitions`](no-transitions/) | `$enable-transitions: false`: no transitions, no progress bar stripes or carousel progress indicator; spinners and placeholders still animate. Use it to check that turning transitions off removes every one of them (`npm run audit-motion`), and that components still open and close without them. | – | No |
| [`smooth-scroll`](smooth-scroll/) | `$enable-smooth-scroll: true`: `:root` gets `scroll-behavior: smooth` unless the reader prefers reduced motion. Use it to check in-page navigation and scrollspy with smooth scrolling on. | – | No |

### Sass API and build

The custom property prefix, the utility API, mixins and functions, and partial imports.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`grid-only`](grid-only/) | `scss/bootstrap-grid.scss` alone, the entry point behind `dist/css/bootstrap-grid.css`: containers, the grid and the layout utilities, with no root tokens and no reboot. `$grid-gutter-x: 2rem` is set on `config`, and `with ($utilities: …)` removes the padding utilities. Most pages look unstyled with it; that's expected. `pages/grid-only.html` always uses this config. | [#238](https://github.com/julien-deramond/bootstrap-test-playground/issues/238), [#236](https://github.com/julien-deramond/bootstrap-test-playground/issues/236) | No |
| [`mixins`](mixins/) | Every documented Sass mixin and function, used from `_custom.scss` the way the docs show: a custom `.callout` component, the docs' grid, row-cols and breakpoint examples as written, container queries, and three utilities built with the map functions in `main.scss`. `_custom.scss` also checks what each function returns and fails the build when it changes, so a rename or a changed result upstream fails `npm run check-configs`. [`pages/sass-api.html`](../../pages/sass-api.html) always uses this config. | [#218](https://github.com/julien-deramond/bootstrap-test-playground/issues/218), [#219](https://github.com/julien-deramond/bootstrap-test-playground/issues/219) | No |
| [`partial`](partial/) | The Sass docs' "Option B: Include parts of Bootstrap", as written, plus the menu: `root`, then `content`, `layout`, `forms`, `buttons`, `alert`, `card`, `menu`, `helpers` and `utilities/api`. Every other component is left out, so most pages show it unstyled. That's expected. `npm run audit-partials` compiles every partial alone after `root` and maps what each one needs from the others. | [#216](https://github.com/julien-deramond/bootstrap-test-playground/issues/216) | No |
| [`prefix-none`](prefix-none/) | Unprefixed custom properties, `--border-radius` rather than `--bs-border-radius`. That's what the docs' [npm](https://getbootstrap.com/docs/6.0/guides/npm/) and [webpack](https://getbootstrap.com/docs/6.0/guides/webpack/) guides compile, since their PostCSS setup runs Autoprefixer only. The CSS works on its own, but Bootstrap's JavaScript hard-codes four `--bs-*` names, so the form range, the carousel and nav overflow lose what they read or write. [`pages/custom-property-prefix.html`](../../pages/custom-property-prefix.html) checks each of them. | [#196](https://github.com/julien-deramond/bootstrap-test-playground/issues/196) | No |
| [`prefix-x`](prefix-x/) | Custom properties prefixed with `x-` instead of `bs-`, the way the [CSS variables docs](https://getbootstrap.com/docs/6.0/getting-started/css-variables/) say to change it: the `prefix` option of `postcss-prefix-custom-properties`. The CSS works on its own, but Bootstrap's JavaScript hard-codes four `--bs-*` names, so the form range, the carousel and nav overflow lose what they read or write. [`pages/custom-property-prefix.html`](../../pages/custom-property-prefix.html) checks each of them. | [#196](https://github.com/julien-deramond/bootstrap-test-playground/issues/196) | No |
| [`reboot-only`](reboot-only/) | `scss/bootstrap-reboot.scss` alone, the entry point behind `dist/css/bootstrap-reboot.css`: root (every global token, the color modes and the layer order) and the reboot, with no layout, components, helpers or utilities. `with (…)` passes `$root-tokens` and `$reboot-mark-tokens`. Most pages look unstyled with it; that's expected. `pages/reboot-only.html` always uses this config. | – | No |
| [`utilities-custom`](utilities-custom/) | Every option of the utility API: new utilities with `state`, `child-selector`, `variables` and a property map, default ones made `responsive`, `print` and `dark:`, `float` disabled with `enabled: false` and `object-fit` removed with `null`. Changing a default utility means reading its definition, so `main.scss` merges into `$utilities` before it loads Bootstrap instead of passing it through `with (...)`. [`pages/utility-api.html`](../../pages/utility-api.html) always uses this config and checks each utility. | [#193](https://github.com/julien-deramond/bootstrap-test-playground/issues/193), [#194](https://github.com/julien-deramond/bootstrap-test-playground/issues/194) | No |
| [`utilities-only`](utilities-only/) | `scss/bootstrap-utilities.scss` alone, the entry point behind `dist/css/bootstrap-utilities.css`: root (every global token, the color modes and the layer order), the helpers and the utilities, with no reboot, layout or components. `with (…)` passes `$root-tokens` and a new `cursor` utility. Most pages look unstyled with it; that's expected. `pages/utilities-only.html` always uses this config. | – | No |

### Themes

Complete looks that combine all of the above.

| Config | Description | Known gaps | Tokens only |
| --- | --- | --- | --- |
| [`high-contrast`](high-contrast/) | Toward WCAG AAA, as accessibility teams customize Bootstrap: black and white body text, every text token at 7:1 or more, 2px borders at 3:1, a 4px focus ring in the text color with a 2px offset, darker theme fills, solid disabled controls and no translucent borders. All 152 token pairings it sets reach AAA in both modes, against 75 below AAA with the defaults. What still falls short is hard-coded in Bootstrap. | [#208](https://github.com/julien-deramond/bootstrap-test-playground/issues/208), [#210](https://github.com/julien-deramond/bootstrap-test-playground/issues/210), [#183](https://github.com/julien-deramond/bootstrap-test-playground/issues/183) | No |
| [`material`](material/) | Material Design 3's baseline look (seed `#6750A4`), light and dark. It has tonal roles for primary, secondary, tertiary and error, and surfaces that step up in tone instead of casting shadows. Roboto, pill buttons, 56px text fields, 4px to 28px corners and state layers complete it. Use it to see how far v6 tokens carry a design system that isn't built like Bootstrap. | – | No |
| [`primer`](primer/) | GitHub's Primer look, light and dark: functional colors, 32px controls, 6px radii and an outline drawn inside the border on focus. Primer names its colors by role (`fgColor-*`, `bgColor-*`, `borderColor-*`), which maps almost one to one onto v6's `fg`, `bg` and `border` tokens. Use it with `screens/settings.html` to see how close v6 tokens get. | [#609](https://github.com/julien-deramond/bootstrap-test-playground/issues/609) | No |
| [`shadcn`](shadcn/) | shadcn/ui's default look (new-york style, neutral base color): near-black primary, neutral grays, .625rem radius, Geist, 36px controls, flat buttons and outer focus rings. Use it with the screens ported from shadcn/ui to compare them with the originals. | – | No |
| [`v5`](v5/) | Bootstrap 5.3's default look on Bootstrap v6's tokens: the blue `#0d6efd`, the `#212529` text, `.375rem` corners, the 38px controls, `system-ui` type and the flat, unshadowed components, in light and dark. Use it to see how far v6's tokens carry the look v5 users know, and to compare a v6 change with what v5 did. | – | No |

<!-- configs-table:end -->
