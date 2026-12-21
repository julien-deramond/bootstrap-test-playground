# Fonts

Web fonts for the configs and the toolbar's Font switch, served from the playground itself so pages never load a font from another origin: they render the same offline, and screenshots don't depend on the network. Configs declare them with `@font-face` in their `tokens.css`, with root-relative URLs (`/fonts/…`), which Vite prefixes with the base path in builds. The Font switch's fonts are declared once in `fonts.css`, which `public/playground-prefs.js` links when a font is picked, so a page that picks none downloads none of them.

Each font is a variable font, copied from its [Fontsource](https://fontsource.org/) package, Latin and Latin Extended subsets only (plus what the script needs, below), normal style only (browsers synthesize italics). Every folder keeps the font's license as `OFL.txt`.

| Folder | Font | Axes | Used by | Source | License |
| --- | --- | --- | --- | --- | --- |
| `geist/` | Geist | wght 100–900 | `shadcn` | `@fontsource-variable/geist` 5.3.0 | SIL OFL 1.1 |
| `geist-mono/` | Geist Mono | wght 100–900 | `shadcn` | `@fontsource-variable/geist-mono` 5.3.0 | SIL OFL 1.1 |
| `inter/` | Inter | wght 100–900, opsz 14–32 | `web-font` | `@fontsource-variable/inter` 5.3.0 | SIL OFL 1.1 |
| `jetbrains-mono/` | JetBrains Mono | wght 100–800 | `web-font` | `@fontsource-variable/jetbrains-mono` 5.3.0 | SIL OFL 1.1 |
| `noto-serif/` | Noto Serif | wght 100–900 | Font switch | `@fontsource-variable/noto-serif` 5.3.0 | SIL OFL 1.1 |
| `roboto/` | Roboto | wght 100–900 | `material` | `@fontsource-variable/roboto` 5.3.1 | SIL OFL 1.1 |
| `roboto-condensed/` | Roboto Condensed | wght 100–900 | Font switch | `@fontsource-variable/roboto-condensed` 5.3.0 | SIL OFL 1.1 |
| `noto-sans-arabic/` | Noto Sans Arabic | wght 100–900 | Font switch | `@fontsource-variable/noto-sans-arabic` 5.3.0 | SIL OFL 1.1 |
| `noto-sans-jp/` | Noto Sans JP | wght 100–900 | Font switch | `@fontsource-variable/noto-sans-jp` 5.3.0 | SIL OFL 1.1 |

The Font switch also uses `inter/`. Noto Sans Arabic ships its `arabic` and `latin` subsets. Noto Sans JP is trimmed: Fontsource cuts it into 124 slices of about 5.6 MB in all, and only slices 113, 117, 118 and 119 are here, 124 KB with the kana and a few hundred of the most common kanji. A character outside them falls back to the system font. To add more, copy more slices and their `unicode-range` into `fonts.css`.

To add a font, copy its `files/<name>-latin-*-normal.woff2` and `LICENSE` (as `OFL.txt`) from `npm pack @fontsource-variable/<name>`, and take each subset's `unicode-range` from the package's CSS. Only fonts whose license allows redistribution belong here.
