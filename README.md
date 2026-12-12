# Portfolio

Adrian Aprofirei's personal site: one static page, no framework, no npm, no trackers.
The design comes from a Claude Design file and is reproduced as plain HTML, CSS and JS.
`build.py` (Python 3, standard library only) copies `src/` to `site/` and adds `cv.pdf`.

```
src/index.html        the page: every word is written here, sections #home #about #skills #work #experience #contact
src/styles.css        the design's global CSS, then its inline styles as classes, section by section
src/main.js           typewriter, live terminal, mobile menu, header hide, count-up, videos, spotlight, cursor
src/404.html          not-found page (absolute paths, inline CSS)
src/fonts/            Inter, Sora, JetBrains Mono: woff2, latin + latin-ext
src/media/            WebP images, MP4 videos and their posters
src/icons/            tech logos for the stack marquee (SVG)
src/og.png            social preview, 1200×630, rendered from tools/og.html
build.py              src/ → site/, cv.pdf → site/cv.pdf
tools/check_links.py  checks every local file, #anchor and external URL in site/
tools/og.html         source of src/og.png
cv.pdf                copied to site/cv.pdf by the build
```

## Build and preview

```bash
python3 build.py
python3 -m http.server 8765 --directory site     # http://127.0.0.1:8765
python3 tools/check_links.py
```

## Editing

- **Text**: edit `src/index.html` directly. Numbers marked `data-count` count up from 0 when they come
  into view; the text in the HTML is the final value, so keep it as it should read (`2.2M+`, `218,466`).
- **Hero roles and terminal**: `ROLES` and `SC` (the four terminal scenarios) at the top of the
  typewriter section of `src/main.js`. A terminal scenario has exactly five rows.
- **A project card**: copy an `<article class="glass card">` block inside `#work`. Images get `width`,
  `height`, `loading="lazy"` and `decoding="async"`.
- **Styles**: the classes follow the page order in `src/styles.css`. Rules that differ from the design
  are marked `Not in the design` with the reason.

## Media

- Images: WebP, at most 1600 px wide, quality about 82, for example
  `cwebp -q 82 -resize 1600 0 shot.png -o src/media/shot.webp`.
- Videos: muted MP4 that starts fast:
  `ffmpeg -i in.mov -an -movflags +faststart -c:v libx264 -pix_fmt yuv420p -crf 26 -vf "scale=trunc(iw/2)*2:-2" out.mp4`.
  In the HTML a video has `data-src` (not `src`): `main.js` loads it after the page has loaded, plays it
  only while it is on screen, and never loads it with reduced motion or Save-Data, where the poster shows.
- Posters: the hero video uses a `poster` attribute. Videos further down get their poster as a CSS
  background (`.poster-*` in `styles.css`), so it loads only when its section comes near.

## Fonts

Self-hosted from Google Fonts, `font-display: swap`. The latin files are Google's as they are. The
latin-ext files are cut down to Latin Extended-A plus Ș/Ț (every European Latin alphabet), which took
Inter's from 85 KB to 15 KB. To rebuild one from Google's full latin-ext file:

```bash
pyftsubset inter-latin-ext-full.woff2 --unicodes="U+0100-017F,U+0218-021B" \
  --layout-features='*' --flavor=woff2 --output-file=src/fonts/inter-latin-ext.woff2
```

and keep `unicode-range` in `src/styles.css` (and `tools/og.html`) the same as `--unicodes`.

## Social preview

Serve the repo root (`python3 -m http.server 8766`), open `http://127.0.0.1:8766/tools/og.html` in
Chrome at a 1200×630 viewport and save the screenshot as `src/og.png`.

## Deploy

- **Vercel** (the live site, https://adrian-aprofirei.vercel.app): `vercel.json` runs `python3 build.py`
  and serves `site/`. Every pull request gets a preview deployment.
- **GitHub Pages**: `.github/workflows/pages.yml` runs `python build.py` and publishes `site/`.

All paths in the page are relative, so it works at a domain root and under `/repo/`. The canonical
link, Open Graph URL, image and JSON-LD use `https://adrian-aprofirei.vercel.app/`: change them in the
`<head>` of `src/index.html` if the domain changes.
