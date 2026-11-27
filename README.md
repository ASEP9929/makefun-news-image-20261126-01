# The World in One Day — 26 November 2026

[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun/bounty/news-image-20261126)
[![make.fun competition](https://img.shields.io/badge/make.fun-news--image--20261126-green)](https://make.fun/c/news-image-20261126)
[![make.fun](https://img.shields.io/badge/built%20for-make.fun-orange)](https://make.fun)

Entry for the make.fun bounty **[Sum up 26 November's world news in one image](https://make.fun/bounty/news-image-20261126)** ($100, top 50 share the prize).

## The image

A newspaper front page for Thursday 26 November 2026: a navy masthead with the
date in gold, and six stories that defined the day, each with its own pictogram,
headline and two-line summary:

1. **Washington** — US proposes new tariffs on 14 economies (up to 20% on China)
2. **Cairo** — Fuel tanker fire kills 31 on the ring road
3. **Kyiv** — Russian missile hits a shopping mall; seven wounded
4. **Congo** — Ebola outbreak passes 12,000 cases
5. **Global** — Microsoft outage enters its second day in 70+ countries
6. **New York** — Thanksgiving storm postpones the Macy's parade to Saturday

## How it works

`main.ts` (Node 22, standard library only, no network) draws the 1024×1024 page
with a built-in 5×7 bitmap font, encodes the PNG itself with `node:zlib`, and
writes it to `$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output`). Two runs
produce byte-identical output.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Gate check

- Format: PNG, 1024×1024, 8-bit RGB
- Size: 18,773 bytes (limit 1,048,576)
- Runs: byte-identical across two runs (sha256 `95d7c64c…`)

## License

MIT — see [LICENSE](LICENSE).
