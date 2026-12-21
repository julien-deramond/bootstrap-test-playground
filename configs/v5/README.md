# v5

Bootstrap 5.3's default look on Bootstrap v6's tokens: the blue `#0d6efd`, the `#212529` text, `.375rem` corners, the 38px controls, `system-ui` type and the flat, unshadowed components, in light and dark. Use it to see how far v6's tokens carry the look v5 users know, and to compare a v6 change with what v5 did.

Category: themes

Everything that tokens can express is Bootstrap configuration in `main.scss`, with v5's custom property or Sass variable next to each value, and `_custom.scss` holds the rest. Bootstrap 5's CSS can't style v6 markup (`btn-solid theme-primary` is `btn btn-primary`), so the two never share a page. `npm run check-v5` compares them instead: it loads the pinned `bootstrap5` dev dependency (`bootstrap@5.3.9`) and this config each in its own page, in light and dark, and compares the computed values of 83 root custom properties and 40 components (buttons, form controls, cards, badges, alerts, list groups, pagination, progress bars, checkboxes and tables). See [Comparing with Bootstrap 5](../../docs/audits.md#comparing-with-bootstrap-5).

## What it stresses

- Palette: v5's ten hues in `$blue` to `$cyan`, its grays through `$color-tokens`, and every theme color as a whole sub-map, with `light` and `dark` added to v6's `primary`, `secondary`, `success`, `info`, `warning` and `danger`. v6's `accent` and `inverse` have no v5 theme and keep their roles on v5's indigo and grays.
- Surfaces and text: `--bg-body`, `--bg-1` and `--bg-2` are v5's body, tertiary and secondary backgrounds, `--fg-body` is its body color, and `--fg-1` to `--fg-3` are its secondary text color, `--fg-4` its tertiary one.
- The `$radii` scale as it is: v5's `.25rem`, `.375rem`, `.5rem` and `1rem` corners are `--radius-3`, `-4`, `-5` and `-9`, which the component tokens point to.
- Fixed shadows: `$shadows` holds v5's `$box-shadow`, `-sm`, `-lg` and `-inset` instead of v6's layered, color-mixed ones.
- Control sizes: buttons and inputs at 38px (31px small, 48px large) out of the `--btn-input-*` tokens they share.
- Component tokens for the card, badge, alert, list group, progress bar, checkbox and table, and `$button-variants` to draw an outline button's border in the theme color.

## Pages to check

- [Buttons](../../kitchen-sink/components-button.html): solid, outline and the three sizes
- [Form control](../../kitchen-sink/forms-form-control.html), [Checkbox](../../kitchen-sink/forms-checkbox.html) and [Radio](../../kitchen-sink/forms-radio.html)
- [Card](../../kitchen-sink/components-card.html), [Badge](../../kitchen-sink/components-badge.html) and [Alert](../../kitchen-sink/components-alert.html)
- [List group](../../kitchen-sink/components-list-group.html), [Pagination](../../kitchen-sink/components-pagination.html) and [Progress](../../kitchen-sink/components-progress.html)
- [Contrast](../../pages/contrast.html), for v5's colors on their subtle and muted surfaces

## Known gaps

No tracking issue yet: each gap below is a token Bootstrap v6 doesn't have, and the upstream requests are filed by hand.

- Dark mode, outline buttons: v5 keeps the theme color (`#0d6efd` on `#212529`, 3.4:1); the config uses v5's lighter text-emphasis color there, because v6 reads one `fg` for outline buttons, subtle badges, text buttons and links, and v5's own pairs fail WCAG AA. `check-v5` lists the seven buttons in `scripts/known-v5.mjs`. The same colors fail the accessibility scan on the subtle surfaces: see `tests/a11y/known-issues.js`.
- Muted text: v5 has two muted levels where v6 has four. `--fg-1` to `--fg-3` all take v5's secondary color, so v6's three-step hierarchy flattens, and `--fg-4` takes the tertiary one, which is 2.9:1 on white.
- Heading sizes: v5's grow with the viewport up to a fixed size, and v6's come from the `--font-size-*` scale that components share, so `_custom.scss` sets them. `h5` and `h6` are `1.25rem` and `1rem`, where v6's are `1rem` and `.875rem`.
- Alerts: v5 writes the text in the theme's emphasis color and adds a `1rem` bottom margin. v6 reads `fg` and has no margin token, so `_custom.scss` sets both.
- Colors of the scales: v6 mixes `--blue-100` to `--blue-900` from the hue, where v5's `$blue-100` to `$blue-900` are fixed. Only the grays are exact.
- No emphasis color: v5's `--bs-emphasis-color` (`#000`, `#fff` in dark mode) has no v6 token. The table takes it through `--table-color`; `.text-body-emphasis` has no equivalent. v5's `2rem` `--bs-border-radius-xxl` has none either.
- Hover, active and disabled states aren't compared: v5 darkens a button by fixed shades (`#0b5ed7`), and v6 mixes the theme color in oklch.
- Focus ring: v5 draws a `.25rem` box shadow and turns the border `#86b7fe`; v6 draws an outline from `--focus-ring-*` and leaves the border.
- Not compared: components whose markup differs more than their class names (navbar, dropdown and menu, modal and dialog, accordion, toasts, tooltips and popovers, carousel).
