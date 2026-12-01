# CrestMatch

**Tinder for crested gecko breeding pairs.** Pick your gecko and set hard genetic filters (the MorphMarket part). Then swipe through eligible partners, each card showing the odds for your babies (the Tinder part). A right swipe sends the owner a pairing request. Accepted requests land on a shortlist, where you rank them and choose one partner.

**Live demo:** https://jplepeckibr.github.io/crestmatch/ (works on phones and computers, nothing to install)

![Discover](media/discover.png)

**Demo video (69 s, phone format):** [media/demo.mp4](media/demo.mp4)

> Clickable prototype, labelled **Demo** in the app. Listings, breeders, health records and pedigrees are fictional, and owner replies are simulated.
> The photos are real captive crested geckos, Creative Commons licensed from iNaturalist (see [CREDITS.md](CREDITS.md)).

## What it does

| | |
|---|---|
| **First run** | A 30-second "who are we finding a partner for?" setup, or skip to explore with the demo geckos. |
| **Why this match** | Every card opens with one line, e.g. *25% Frappuccino · Health cleared · Proven · 47 mi*. |
| **MorphMarket's vocabulary** | Het / 66% Het, Frappuccino (Cappuccino + Lilly White), Melanistic (Super Cappuccino), and listing titles in MorphMarket's order. |
| **Diet** | Main diet, live insects, how often and last meal. No meal for 14+ days flags the animal as *Needs check*. |
| **Genetic hard filters** | Lilly White, Cappuccino/Sable, Axanthic, Phantom and Soft Scale, each as any / visual / het only / not. Traits like Tricolor or Harlequin are chips: tap once to require, twice to exclude. |
| **Lethal-pair blocking** | Pairing for a Lilly White hides every Lilly White partner, because Lilly × Lilly loses 25% of eggs to the lethal super form. The app says who it hid and why. |
| **Offspring odds** | Every card shows the babies with *your* gecko, per laid egg. This uses the engine from [crested_gecko_planner](https://github.com/JplepeckiBR/crested_gecko_planner). Set a breeding goal and the deck is ranked by the share of eggs that hit it. |
| **Requests, not matches** | A right swipe proposes your terms (pick of clutch or a breeding loan). Owners accept or decline, with a reason. |
| **Health screening** | Every animal is *Health cleared*, *Needs check* or *Health risk*. Risks are hidden by default. Choosing a partner needs a pre-contact checklist. |
| **Family tree** | Parents, grandparents and great-grandparents, plus past offspring, with real CC-licensed photos matched to each ancestor's look. Branching tree on desktop, stacked generations on phones. You can add ancestors and photos for your own geckos. |
| **Photo galleries** | 2–5 photos per animal, full-body shot first, tap the edges to flip. You can upload photos of your own geckos. |

| Profile | Lineage | Health |
|---|---|---|
| ![](media/profile.png) | ![](media/lineage.png) | ![](media/health.png) |

## Fits every screen

It's built mobile-first and tested at 320, 375, 390, 430, 768 and 1366 px wide. On every view, `tests/e2e/fit.py` checks three things:
- the page is never wider than the screen
- every input uses 16 px or larger text, because iPhone Safari zooms into smaller ones and stays zoomed
- the swipe buttons stay on screen

On short phones the card drops secondary details instead of pushing the buttons off-screen. Pinch-zoom stays enabled for accessibility.

## Health: what "cleared" means

- Two negative fecal tests run by a vet, at least 14 days apart, the latest within 45 days. Parasites shed on and off, so one clean test can miss an infection.
- A vet exam in the last 12 months.
- No new animals in the collection for 60 days. A new arrival resets the clock.
- Weight stable or rising.

A positive fecal in the last 6 months, a positive case elsewhere in the collection, or weight loss marks the animal as a **risk**.

## Genetics rules

- Only five genes are calculated: Lilly White, Cappuccino/Sable (one gene), Axanthic, Phantom and Soft Scale. Everything else is polygenic: it can be filtered on, but it's never predicted.
- Odds are per laid egg. Super Lilly eggs count as losses.
- Generated pedigrees always make genetic sense: every parent pair can produce its child, with no Lilly × Lilly pairs and no Super Cappuccino ancestors.

## Run it

Open `index.html` in a browser. It loads `photos/` by relative path. All your state (swipes, requests, your geckos and their photos) is kept in the browser's localStorage.

```
python build.py               # inline src/* into index.html
node tests/test_match.js      # filters, lethal blocking, goal odds, health status
node tests/test_lineage.js    # every generated parent pair can produce its child
python tests/e2e/flow.py      # click-through at desktop + phone width -> /tmp/shots
python tests/e2e/fit.py       # screen fit at 320px to desktop: no sideways scroll, no iOS input zoom
```

## Layout

```
src/engine.js    genetics engine (from crested_gecko_planner)
src/data.js      demo listings, your geckos, health records
src/photos.json  photo sets + credits per listing
src/match.js     filters, lethal blocking, goal odds, health status
src/lineage.js   pedigree + offspring generator
src/gecko.js     illustration fallback (ancestors, offspring)
src/profile.js   galleries, family tree, health tab
src/app.js       swipe deck, browse grid, requests, shortlist
docs/            cycle doc (the five gates)
```

## Sharing

- **Anyone, any device:** send the GitHub Pages link above.
- **Inside Claude:** the Claude artifact version can be shared from its page on claude.ai.

## Credits

The photos are from iNaturalist observers, licensed CC BY-NC or CC BY. Every photo shows its credit in the app, and the full list is in [CREDITS.md](CREDITS.md). Because of the NC (no-commercial-use) licenses, a commercial version must use breeders' own photos.
