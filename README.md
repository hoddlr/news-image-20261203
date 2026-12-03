# The Morning Globe — 3 December 2026

[![make.fun](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/c/news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/hoddlr/news-image-20261203/rank.svg)](https://make.fun/c/news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/hoddlr/news-image-20261203/reward.svg)](https://make.fun/c/news-image-20261203)

Entry for the [make.fun](https://make.fun/c/news-image-20261203)
competition **news-image-20261203** — sum up 3 December's world news in one
image.

`main.ts` (Node 22, standard library only) draws the whole front page by
itself — raster canvas, hand-built 5x7 bitmap font, three drawn scenes on a
world map — and writes one deterministic 1024x1024 PNG to
`$MAKEFUN_OUTPUT_DIR/entry.png`. No network, no external files.

The page: **THE MORNING GLOBE**, Thursday, 3 December 2026, Morning Edition —
30 stories from 6 sections. Three leads drawn over the world map: the Kyiv
strikes (24 killed across Ukraine, 8 in Kyiv, German embassy damaged), the
Game 7 draw in Geneva (48 moves, Sindarov leads 4.5–2.5, survived with 8
seconds left, Game 8 today), and the Cape Town funeral-home inquiry (122
bodies, 30 identified). Below, a 27-item index in 6 sections and an overnight
UTC timeline with five timed markers.

Run it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Running it twice writes byte-identical output.

## License

MIT — see `LICENSE`.
