# primer

GitHub's Primer look, light and dark: functional colors, 32px controls, 6px radii and an outline drawn inside the border on focus. Primer names its colors by role (`fgColor-*`, `bgColor-*`, `borderColor-*`), which maps almost one to one onto v6's `fg`, `bg` and `border` tokens. Use it with `screens/settings.html` to see how close v6 tokens get.

Category: themes

Everything that tokens can express is Bootstrap configuration in `main.scss`, with Primer's token names in the comments. The values come from [`@primer/primitives`](https://github.com/primer/primitives) 11.10.1 (MIT): the light and dark functional colors, the base color scales, and the size, radius, border and typography tokens. `_custom.scss` holds the rest, and each of its rules is a gap below. The font is the system stack of Primer's `--fontStack-sansSerif` without Mona Sans, which isn't published with the tokens, so `tokens.css` is empty.

## Mapping

| Primer token | Bootstrap token |
| --- | --- |
| `--bgColor-default`, `--fgColor-default` | `--bg-body`, `--fg-body` |
| `--bgColor-muted` | `--bg-1` |
| `--control-bgColor-hover`, `--control-bgColor-active` | `--bg-2`, `--bg-3` |
| `--control-fgColor-rest` | `--fg-1` |
| `--fgColor-muted`, `--fgColor-disabled` | `--fg-3`, `--fg-4` |
| `--borderColor-default` | `--border-color`, `--border-body` |
| `--borderColor-muted`, `--borderColor-emphasis` | `--border-muted`, `--border-emphasized` |
| `--borderColor-translucent` | `--border-color-translucent` |
| accent (blue) | theme `primary`, `--link-color`, `--control-checked-bg` |
| success, danger, attention | themes `success`, `danger`, `warning` |
| done (purple) | theme `accent` |
| `--control-bgColor-rest`, neutral | theme `secondary`, the default button |
| `--bgColor-inverse`, `--fgColor-onInverse` | theme `inverse` |
| `--bgColor-*-emphasis`, `--bgColor-*-muted`, `--borderColor-*-muted`, `--fgColor-*` | a theme's `bg`, `bg-subtle`, `border`, `fg` |
| `--focus-outlineColor`, `--focus-outline-width`, `--focus-outline-offset` | every theme's `focus-ring`, `--focus-ring-width`, `--focus-ring-offset` |
| `--borderRadius-small`, `-medium`, `-large` (3, 6, 12px) | `$radius: .375rem`, so `--radius-3`, `--radius-5`, `--radius-9` |
| `--control-xsmall-size` to `--control-large-size` (24 to 40px) | `--btn-input-xs-min-height` to `--btn-input-lg-min-height` |
| `--text-body-size-medium` (14px) | `--body-font-size`, `--btn-input-font-size` |
| `--fontStack-monospace` | `--font-mono` |

A theme's `fg-emphasis` and `bg-muted` have no functional token in Primer: they take a step of its base color scale. `info` has no Primer role and keeps Bootstrap's.

## What it stresses

- Primer's functional colors in `$theme-bgs`, `$theme-fgs`, `$theme-borders` and six of the eight themes, with translucent `bg-subtle` and `border` values in dark mode.
- The primary theme is Primer's blue accent, which links, checked controls and focus use, so Primer's green primary button is `.btn-solid.theme-success`. The default button is `.btn-solid.theme-secondary`, and the danger button `.btn-outline.theme-danger`.
- Compact controls: 32px buttons and text fields at 14px, 24px, 28px and 40px for the sizes.
- A 2px focus outline drawn 2px inside the border, which on a filled button needs an inner ring in its text color to stay visible.
- Overlays (menus, popovers, dialogs) on Primer's 12px radius and floating shadows, and no blur behind dialogs.

## Pages to check

- [Settings](../../screens/settings.html), adapted from Primer React's [`SettingsPage` story](https://github.com/primer/react/blob/4dca8fd23d53c4b5686ac9302d999750942f2590/packages/react/src/SplitPageLayout/SplitPageLayout.features.stories.tsx) and two `FormControl` stories. Compare it with the same story in [Primer's Storybook](https://primer.style/react/storybook/?path=/story/components-splitpagelayout-features--settings-page) and with your own account settings on GitHub, at the same width, in light and dark. GitHub's pages are proprietary, so none is copied.
- [Buttons](../../kitchen-sink/components-button.html): the default, primary, danger and invisible buttons, and their focus outline
- [Form control](../../kitchen-sink/forms-form-control.html), [Checkbox](../../kitchen-sink/forms-checkbox.html) and [Radio](../../kitchen-sink/forms-radio.html)
- [Navs](../../kitchen-sink/components-nav.html): the underline nav's coral bar
- [Badge](../../kitchen-sink/components-badge.html), [Menu](../../kitchen-sink/components-menu.html) and [Dialog](../../kitchen-sink/components-dialog.html)
- [Contrast](../../pages/contrast.html), for Primer's muted and disabled text

## Known gaps

- Buttons and nav links set `--focus-ring-offset: 1px` on themselves, so the root token that puts the outline inside the border doesn't reach them. `_custom.scss` sets it again on every button variant ([#609](https://github.com/julien-deramond/bootstrap-test-playground/issues/609)).
- No token for an inner ring on focus: Primer adds `inset 0 0 0 3px` in the text color to filled buttons, so the blue outline stays visible on a blue button.
- A solid button's border always follows the theme's `bg`. Primer's filled buttons have a border of their own, translucent on the primary button and gray on the default one.
- No token for a theme's hover and active colors: Bootstrap darkens `bg` with `oklch()`, where Primer gives exact values, which are lighter than the rest color in dark mode.
- Primer's danger button rests on the default button's gray with red text, and turns red only on hover. Bootstrap's outline button has no background, and its border follows the theme.
- No token for a disabled button's colors: Primer gives each one its own background, text and border, where Bootstrap fades the whole button with one opacity. `--btn-disabled-opacity` is 1 and `_custom.scss` sets the colors.
- The underline nav draws its bar in `currentcolor`. Primer's selected tab keeps the default text color under a coral bar, and its hover bar is gray.
- `light-dark()` only takes colors, so a shadow can only change color between modes. Primer's dark dialog shadow is shorter (24px and 48px) than the light one (40px and 80px); here it keeps the light offsets.
- Primer's radio button turns into a thick blue ring around a white dot when checked; Bootstrap's fills it. The NavList's current item also has a blue bar on its side that `.nav-link.active` can't draw.
