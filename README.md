# CrestMatch: Tinder for crested gecko breeding pairs

A clickable prototype. You list your gecko, set hard genetic filters (the MorphMarket part), then swipe through
eligible partners (the Tinder part). A right swipe sends a pairing request. Accepted requests land on a
shortlist, which you rank, and then you choose one partner.

Open `index.html` in a browser (it loads `photos/` by relative path). Everything else is in `src/`, and `python build.py` inlines it.

## Gates
1. **Pain:** finding a specific high-end partner (e.g. Lilly White tricolor, not phantom) means buying an adult or weeks of messaging breeders.
2. **Problem:** no platform matches *existing* animals for pairing. MorphMarket only sells them.
3. **Approaches:** a MorphMarket clone with a "for breeding" filter / a forum board / swipe-matching with hard genetic filters first and taste second.
4. **Project:** swipe-matching. Genes are binary hard filters, and taste (polygenic look) is the swipe.
5. **Steps (5):** data model + seeds → filters → swipe deck + requests → offspring preview → shortlist + choose.

## Profiles
- **Photos:** every profile has a gallery. Tap the card edges or press space to flip through it. You can add real photos to your own geckos and to every ancestor and offspring in their tree. They're resized in the browser and kept in localStorage.
- **Lineage:** a family tree back to great-grandparents, plus past offspring. Demo pedigrees are generated so that every parent pair can genetically produce its child (`tests/test_lineage.js`), with no Lilly × Lilly pairs and no Super Cappuccino ancestors.
- **Health:** fecal tests, vet exam, a closed-collection date and weight trend give one of three statuses: *Health cleared*, *Needs check* or *Health risk*. Risks are hidden by default. Owners are more likely to decline when *your* gecko isn't cleared, and choosing a partner requires a pre-contact checklist.

## What's real vs. fake
- **Real:** the genetics. The engine comes from `crested_gecko_planner` (Lilly White, Cappuccino/Sable, Axanthic,
  Phantom, Soft Scale). Odds are per laid egg. Lilly × Lilly pairings are auto-blocked because the super form is lethal.
- **Real photos:** the 30 listings use 99 Creative Commons photos of real captive crested geckos from iNaturalist, 2–5 per animal, all of the same animal, credited on every photo (see `CREDITS.md`). Each listing's traits were rewritten to match its photos.
- **Fake:** listing names, genes, breeders, pedigrees and health records. Ancestors and offspring are drawn as illustrations, plus owner responses, which are simulated in a few seconds at about a 70% accept rate.
  State lives in localStorage.

## Tests
    node tests/test_match.js
    node tests/test_lineage.js
    python build.py && python tests/e2e/flow.py   # screenshots -> /tmp/shots
