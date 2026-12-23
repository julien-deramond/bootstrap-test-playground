# Customizing

The styles for the shared pages come from three files in `src/styles/`, the **working copy**. Out of the box they're empty or commented out, so the output is Bootstrap's defaults.

| File | Use it for |
| --- | --- |
| [`main.scss`](../src/styles/main.scss) | **Sass configuration**: swap `@use "bootstrap/scss/bootstrap";` for the commented `with (...)` version (options, `$root-tokens`, `$theme-colors`, component `$*-tokens`) |
| [`_custom.scss`](../src/styles/_custom.scss) | **Custom Sass rules**, in Bootstrap's `custom` cascade layer, with access to Bootstrap's mixins and functions |
| [`tokens.css`](../src/styles/tokens.css) | **Runtime CSS custom properties**, no Sass needed |

In `tokens.css`, write tokens unprefixed like the Sass docs (`--border-radius`) or prefixed like the dist CSS (`--bs-border-radius`). Both end up as `--bs-*`. Where you put an override matters:

- **Global tokens** (`:root`) must stay **unlayered**. Bootstrap outputs its `:root` tokens unlayered, so an override inside `@layer custom { :root { … } }` loses.
- **Component tokens and rules** go in `@layer custom`, after `components` and before `helpers` and `utilities`.

The same override doesn't always do the same in `main.scss` and in `tokens.css`: Sass derives scales and utilities from some variables at compile time. [Sass or tokens.css](../configs/README.md#sass-or-tokenscss) lists where the two differ.

## Third-party CSS

Most CSS you bring along isn't in a cascade layer: a legacy stylesheet, a component library, Tailwind's preflight. A rule outside every layer beats every layered rule, whatever the selectors' specificity, so an unlayered `.card { border: … }` wins over Bootstrap's `.card` and over a `.border-0` utility, and a preflight's `button { background-color: transparent }` wins over `.btn`. [`pages/coexistence.html`](../pages/coexistence.html) shows each case with a pass or fail marker.

- **Wrap the third-party CSS in a layer** and declare that layer before Bootstrap's: Bootstrap's reboot, components and utilities then win. A layer's place in the order is where its name first appears, so put `@layer legacy;` (or `@layer legacy, colors, config, …;`) in a stylesheet or a `<style>` that loads before Bootstrap's CSS.
- **Import a stylesheet into a layer** with `@import url("legacy.css") layer(legacy);`, after declaring the order the same way. The imported file needs no change.
- **A layer declared after Bootstrap's wins**, because its position decides, not its name. Keep the third-party layers first and your own overrides in `@layer custom`, as above.
- **Don't fix a loss with `!important`.** Across layers it reverses the order, which is hard to follow (see [Auditing layers](audits.md#auditing-cascade-layers)).

## Configs

Once the working copy holds a good test case, save it as a **config**, a folder in [`configs/`](../configs/) with the same three files:

```sh
npm run save-config rounded-dark -- "Large radii and a dark-first palette"
```

Its `README.md` starts from [the template](../scripts/templates/config/README.md). The first paragraph describes the config, and the toolbar and the home page show it. A `Category:` line then files it under *Shape*, *Color*, *Typography*, *Layout and density*, *Options*, *Sass API and build*, *Themes* or *Combinations* (see [`configs/README.md`](../configs/README.md#saved-configs)). Then come *What it stresses*, *Pages to check*, and *Known gaps*, which links the tracking issues. [`configs/README.md`](../configs/README.md#saved-configs) has a table of every config, generated from those READMEs by `npm run configs-table`. `save-config` updates it, and the *Configs* workflow fails when it's stale.

Then:

- **Preview it on any example page** with the toolbar's *Config* list, the *Configs* section at the bottom of the home page (which saves the choice for the example pages, and keeps its own default styles), or `?config=rounded-dark` in the URL. The shared stylesheets are swapped live, and the page doesn't need a reload.
- **Stack tokens-only configs on top of it** with `?config=square+dark-first`: the first name is the base, which brings its `main.scss` and `tokens.css`, and each name after it adds only its `tokens.css`, in order, so a later one wins. Only a *tokens only* config can come after the first name, and a base that changes the prefix (`prefix-x`, `prefix-none`) takes none: a part that can't apply is left out with a console warning. The toolbar's *Layer* checkbox, the home page's *Layer* button and the compare view's *Layers* field build the same value, and `matrix.html?configs=square,square+dark-first` shows a composition next to its parts.
- **Start a reproduction from it**: `npm run new-issue 42928 -- --config rounded-dark`
- **Make it the working copy**: `npm run use-config rounded-dark`. This refuses to run if `src/styles/` has uncommitted changes, unless you pass `-- --force`.

`configs/default/` holds Bootstrap's defaults. Keep it pristine; `npm run use-config default` resets the working copy. `configs/shadcn/` recreates shadcn/ui's default theme (see [Real screens](pages.md#real-screens)), and `configs/material/` Material Design 3's baseline theme. Every `$enable-*` option that changes the CSS has a config that flips it, like `configs/no-rounded/` or `configs/grid-css-only/`. `configs/square/`, `configs/pill/`, `configs/compact/` and `configs/spacious/` push the radius, spacing and control size tokens to their extremes. `configs/gray-warm/`, `configs/gray-cool/`, `configs/hue-shift/`, `configs/mono/`, `configs/brand/` and `configs/dark-first/` do the same with the palette, the theme colors and the color scheme. `configs/web-font/`, `configs/serif/`, `configs/large-type/`, `configs/root-62-5/` and `configs/weights/` do it with fonts, text sizes and weights. `configs/breakpoints-custom/`, `configs/containers-fluid/`, `configs/grid-16/` and `configs/spacers-extended/` change the breakpoints, the containers, the grid and the spacing scale. `configs/utilities-custom/` uses every option of the utility API, and [`pages/utility-api.html`](../pages/utility-api.html) checks each of its utilities. `configs/prefix-x/` and `configs/prefix-none/` compile the custom properties with the `x-` prefix and with none, and [`pages/custom-property-prefix.html`](../pages/custom-property-prefix.html) checks what Bootstrap's JavaScript reads and writes under each. `postcss.config.js` applies `bs-` everywhere, so a stylesheet picks another prefix with a `/*! playground-prefix: "x-" */` comment, which Sass keeps. `configs/color-mode-data/` sets `$color-mode-type: "data"` and uses the `color-mode()` mixin, and `configs/color-modes-custom/` adds three custom color modes, `blue` (the docs' example), `sepia` and `dim`. A config's own `[data-bs-theme="…"]` modes show up in the toolbar's *Color mode* control. [`pages/color-modes.html`](../pages/color-modes.html) checks the mixin with both types, and each mode's `color-scheme` and overlays. `configs/high-contrast/` pushes the tokens toward WCAG AAA and lists what it can't reach. `configs/mixins/` uses every documented Sass mixin and function and checks what the functions return, and [`pages/sass-api.html`](../pages/sass-api.html) shows what it builds. `configs/partial/` is the Sass docs' Option B, root and a few partials, so most pages show unstyled components on purpose (see [Auditing partial imports](audits.md#auditing-partial-imports)). `configs/grid-only/`, `configs/reboot-only/` and `configs/utilities-only/` compile the standalone entry points behind `bootstrap-grid.css`, `bootstrap-reboot.css` and `bootstrap-utilities.css`, each with a `with (…)` override, and [`pages/grid-only.html`](../pages/grid-only.html), [`pages/reboot-only.html`](../pages/reboot-only.html) and [`pages/utilities-only.html`](../pages/utilities-only.html) check what each one covers and leaves out. `configs/no-transitions/` and `configs/no-reduced-motion/` are also used by [Auditing motion](audits.md#auditing-motion). [`configs/README.md`](../configs/README.md#saved-configs) lists them all.

### Combining configs

`?config=a+b` only stacks `tokens.css` files. To combine configs that set Sass options, write the combination as a config of its own:

```sh
npm run compose-config square compact -- --as square-compact
```

This creates `configs/square-compact/`, filed under *Combinations*, and updates the table in `configs/README.md`. The new config then works like any other, in the toolbar, `check-configs`, `A11Y_CONFIGS` or the matrix. It takes two configs or more. `--force` overwrites an existing folder, its `README.md` included: to refresh a combination after one of its configs changes, run the command again with the names on its README's `Composed from:` line.

- `main.scss` gets the options of every config in one `with (…)`. When several set the same map, like `$root-tokens`, Sass merges them with `map.deep-merge()`. For any other option, the last config's value is kept.
- `_custom.scss` and `tokens.css` get each config's part, in order. A config that leaves one as in `default` adds nothing to it.

**The order is the precedence.** `compact large-type` and `large-type compact` give different body text sizes. The command prints each Sass value that a later config replaces:

```
$ npm run compose-config compact large-type -- --as compact-large-type
Composed configs/compact-large-type/ from compact, large-type

Maps merged with map.deep-merge(): $root-tokens (compact, large-type)

Overrides, the last value wins:
  $root-tokens › --body-font-size: .875rem (compact) → 1.125rem (large-type)
```

Some results can surprise:

- `tokens.css` loads after Bootstrap, so a token it sets wins over the same token in a later config's `main.scss`. In `serif shadcn`, the text stays in `serif`'s font. The command doesn't report those.
- `null` only removes the keys it names, and a later config can bring one back. `brand high-contrast` has `high-contrast`'s `info` and `secondary` theme colors, and `high-contrast brand` has neither. `containers-fluid` removes Bootstrap's five container widths, so with `breakpoints-custom`, the `tablet` and `3xl` widths stay.
- When two configs set the same theme color, they merge key by key. In a single config, a color passed through `with (…)` replaces Bootstrap's whole one.
- A variable declared before `@use` only serves its own config's values. In `compact spacers-extended`, Bootstrap's `$spacer` is `.75rem`, but the extra spacers are computed from `spacers-extended`'s own `$spacer: 1rem`.

A config can be combined when its `main.scss` only declares variables, loads `bootstrap/scss/bootstrap` once, with or without `with (…)`, then loads `custom`. That leaves out `mixins` and `utilities-custom`, which change `$utilities` between two `@use` rules, and `partial`, `grid-only`, `reboot-only` and `utilities-only`, which load other entry points. A combination with merged maps can't be combined again: name its own configs instead. The command also refuses two different prefixes, and two configs that declare the same variable with different values. It writes nothing when it refuses.
