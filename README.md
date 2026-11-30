# CrestMatch: Tinder for crested gecko breeding pairs

A clickable prototype. You list your gecko, set hard genetic filters (the MorphMarket part), then swipe through
eligible partners (the Tinder part). A right swipe sends a pairing request. Accepted requests land on a
shortlist, which you rank, and then you choose one partner.

Open `index.html` in a browser. Everything else is in `src/`, and `python build.py` inlines it.

## Gates
1. **Pain:** finding a specific high-end partner (e.g. Lilly White tricolor, not phantom) means buying an adult or weeks of messaging breeders.
2. **Problem:** no platform matches *existing* animals for pairing. MorphMarket only sells them.
3. **Approaches:** a MorphMarket clone with a "for breeding" filter / a forum board / swipe-matching with hard genetic filters first and taste second.
4. **Project:** swipe-matching. Genes are binary hard filters, and taste (polygenic look) is the swipe.
5. **Steps (5):** data model + seeds → filters → swipe deck + requests → offspring preview → shortlist + choose.

## What's real vs. fake
- **Real:** the genetics. The engine comes from `crested_gecko_planner` (Lilly White, Cappuccino/Sable, Axanthic,
  Phantom, Soft Scale). Odds are per laid egg. Lilly × Lilly pairings are auto-blocked because the super form is lethal.
- **Fake:** listings, breeders and photos (procedural SVG), plus owner responses, which are simulated in a few seconds at about a 70% accept rate.
  State lives in localStorage.

## Tests
    node tests/test_match.js
    python build.py && python tests/e2e/flow.py   # screenshots -> /tmp/shots
