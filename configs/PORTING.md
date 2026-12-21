# Porting a design system to a config

A port writes another design system's tokens as Bootstrap configuration, then lists what the tokens couldn't carry. [`shadcn/`](shadcn/) is the worked example. Each port stresses different tokens, so the gaps it finds go in the [cross-system table](README.md#gaps-across-design-systems).

[Adding a config](../docs/adding-a-config.md#port-a-design-system) has the short version. This page is the full method, in the order the shadcn port followed it.

## 1. Pick the source of truth

Take the system's own token file and its component classes, not screenshots. For shadcn that is `apps/v4/styles/globals.css`. Write down the commit or version you copied from, and check the license of the sources before you copy anything but values.

## 2. Write the mapping table

Open `main.scss` with a comment block, one line per source variable: `source variable → Bootstrap token`.

```scss
//   --ring    → every theme's "focus-ring" (at 50%, like ring-ring/50)
//   --radius  → $radius (--radius-5)
```

Copy values exactly. Don't approximate a color because it looks close.

## 3. Decide where each value goes

| File | What goes in it |
| --- | --- |
| `main.scss` | Everything Bootstrap can configure, in the `@use "bootstrap/scss/bootstrap" with (…)` block: `$radius`, `$gray`, `$theme-colors`, `$theme-bgs`, `$theme-fgs`, `$theme-borders`, `$root-tokens` and the component `$*-tokens` maps |
| `_custom.scss` | Only what tokens can't express, inside `@layer custom`. Each rule has a comment saying what the source does and which token you wished existed |
| `tokens.css` | Values that only exist at runtime, such as self-hosted `@font-face` rules (fonts in `public/fonts/`, `font-display: block`, license noted) |

Put what Sass derives from in `main.scss` so utilities follow. A theme listed in a `$theme-*` map replaces Bootstrap's whole sub-map, so list every key you need. [Sass or tokens.css](README.md#sass-or-tokenscss) says which values `tokens.css` can't reach.

## 4. Record the gaps

Every rule in `_custom.scss` is a gap. For each one:

1. List it in the config README's *Known gaps*.
2. Add a row, or a system in an existing row, in the [cross-system table](README.md#gaps-across-design-systems).
3. When the cause is a Bootstrap bug (shadcn's hard-coded checkbox radius, [#4](https://github.com/julien-deramond/bootstrap-test-playground/issues/4)), file a tracking issue first and link it from both places.
4. Allowlist an a11y or token-audit finding that comes from the source system's own values, with a `reason` that names the system (see the `shadcn` entries in `tests/a11y/known-issues.js`).

## 5. Compare with the original

Port a few real screens into `screens/`: shadcn has a dashboard, tasks, cards, a playground and authentication. Each screen keeps:

- the license file (`screens/LICENSE-shadcn-ui.md`),
- an `<!-- Adapted from … -->` comment,
- a `playground-source` meta tag with the name, a URL pinned to a commit and the license, which the toolbar credits.

Then open the original next to the port at the same size, in light and dark. Only a permissive license allows copying screens. Otherwise compare against the live documentation and say so in the config README.

## 6. Wire it up

```sh
npm run save-config <name> -- "<description>" --category themes
npm run configs-table
npm run check-configs
npm run audit-tokens
A11Y_CONFIGS=<name> npm run test:a11y
```

`save-config` starts the README from [the template](../scripts/templates/config/README.md).

## Candidates

Each system has its own issue once someone picks it up. The order follows how different it is from shadcn.

| System | What it stresses | License of its sources |
| --- | --- | --- |
| GitHub Primer ([#41](https://github.com/julien-deramond/bootstrap-test-playground/issues/41)) | Functional color roles (`fgColor`, `bgColor`, `borderColor`), many neutral steps, compact 32px controls | MIT (`primer/primitives`, `primer/css`). GitHub's own pages are proprietary: don't copy them |
| Material 3 ([#42](https://github.com/julien-deramond/bootstrap-test-playground/issues/42)) | Tonal palettes, state layers (hover, focus and pressed overlays), large corner radii, elevation tint | Apache 2.0 (`material-web`, `material-color-utilities`). Check the m3.material.io terms before copying text or screens |
| Fluent 2 | Translucent surfaces, 4px radii, a stroke width per state | MIT |
| GOV.UK | Flat controls, a thick yellow focus ring, large type and touch targets, no radius | MIT |
| Atlassian, Radix Themes, Ant Design, Tailwind UI defaults | To be rated when picked up | Check each |
