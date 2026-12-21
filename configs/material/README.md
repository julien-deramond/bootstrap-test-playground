# material

Material Design 3's baseline look (seed `#6750A4`), light and dark. It has tonal roles for primary, secondary, tertiary and error, and surfaces that step up in tone instead of casting shadows. Roboto, pill buttons, 56px text fields, 4px to 28px corners and state layers complete it. Use it to see how far v6 tokens carry a design system that isn't built like Bootstrap.

Category: themes

Everything that tokens can express is Bootstrap configuration in `main.scss`, with Material's token names in the comments. The values come from [material-web](https://github.com/material-components/material-web) 2.5.0 (Apache 2.0), `tokens/versions/latest/sass`. `_custom.scss` holds the rest, and each of its rules is a gap below. Roboto is self-hosted in `public/fonts/` and declared in `tokens.css`.

## What it stresses

- Material's roles in `$theme-colors`: primary, secondary, tertiary as `accent` and error as `danger`, each with its `on-*` color as `contrast` and its container and `on-*-container` as `bg-subtle` and `fg-emphasis`; `inverse` is the inverse surface. Success, warning and info have no Material role and keep Bootstrap's.
- Elevation by tone: `$theme-bgs` holds surface and the four surface-container levels, cards, dialogs and form controls cast no shadow, and only menus and popovers keep Material's level 2 shadow.
- `$radius: 1rem`, which puts `--radius-1`, `-3`, `-4`, `-5` and `-8` on Material's 4, 8, 12, 16 and 28px corners, with `--radius-pill` for buttons and badges and 8px for chips.
- Buttons and text fields of different heights (40px and 56px) out of the `--btn-input-*` tokens they share.
- Material's focus indicator on every theme: 3px, 2px outside, in the secondary color.
- Floating labels drawn as Material's filled text field, and switches with a 52 × 32px outlined track.

## Pages to check

- [Buttons](../../kitchen-sink/components-button.html): filled, tonal (subtle), outlined and text buttons, with their hover, focus and pressed state layers
- [Floating labels](../../kitchen-sink/forms-floating-labels.html) and [Form control](../../kitchen-sink/forms-form-control.html): filled and outlined text fields
- [Switch](../../kitchen-sink/forms-switch.html), [Checkbox](../../kitchen-sink/forms-checkbox.html) and [Radio](../../kitchen-sink/forms-radio.html)
- [Card](../../kitchen-sink/components-card.html), [Dialog](../../kitchen-sink/components-dialog.html), [Menu](../../kitchen-sink/components-menu.html) and [Tooltip](../../kitchen-sink/components-tooltip.html)
- [Contrast](../../pages/contrast.html), for the `on-*` colors over their containers

## Known gaps

- No state layer: Material draws hover, focus and pressed as the content color at 8%, 10% and 10% over the container. Bootstrap's buttons darken or lighten the container with `oklch(from …)` and have no opacity token, so `_custom.scss` rewrites every variant's hover and active colors, and paints the focus layer itself.
- Buttons and text fields share their sizes: the `.btn-sm` and `.btn-lg` modifiers read the `--btn-input-*-border-radius` tokens that text fields use too, so `_custom.scss` keeps buttons pill-shaped at every size. The 40px button height only holds at the default size for the same reason.
- No token for a disabled button's colors: Material uses `on-surface` at 12% for the container and 38% for the label, where Bootstrap fades the whole button with one opacity.
- The outlined button's border follows the theme (`"border"`); Material uses the outline role for every theme.
- Text fields: the focused outline turns primary and 2px thick in Material, where Bootstrap draws its focus ring. There is no token for a field with only a bottom border and top corners, Material's filled text field, nor for the floating label's color, which Bootstrap mixes from `--fg-body` with an opacity. The outlined text field's notch, where the label sits on the border, can't be drawn at all.
- `.check` and `.radio` hard-code a 1px border; Material's are 2px.
- The switch's handle grows from 16px to 24px once selected. Its size follows `--switch-padding`, which no checked token sets, and the pressed 28px handle and the icon inside it can't be drawn. The label aligns with the top of the 32px track rather than its middle.
