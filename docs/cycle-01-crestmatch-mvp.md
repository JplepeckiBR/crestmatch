# cycle-01-crestmatch-mvp

| | |
|---|---|
| **Cycle** | C01 |
| **Dates** | 2026-11-30 (one-day side build) |
| **Type** | prototype / vibe build, outside the three-week loop |
| **Status** | shipped; G2 not verified |

> This build was a deliberate side project done in one morning, not a lab-loop project. The gates were written before the
> first line of code (in chat, then filled in here), except G2, which still needs real research.

---

## The Funnel

### G1 - Pain
*Something is blocked, right now, for someone real.*

- **Who:** JP, crested gecko keeper with a Charcoal male, a yellow female and a Sable Lilly White female arriving 2026-12-01, aiming for high-end morphs.
- **The words he used (2026-11-30):** "It's really expensive to get really high-end reptiles, and sometimes you're looking for something really specific to mate with your current reptile... it might be really expensive, really hard, time consuming."
- **What it costs:** to pair toward a target look you either buy an adult (the expensive route) or message breeders one by one.
- **Blocked artifact:** `crested_gecko_planner` can say *which* partner genetics you need, but not *where* such an animal is available for a pairing.

`GATE: passed`

### G2 - Problem
*One person's pain, generalized - or discarded.*

- **Assumption, not yet checked:** other keepers want to pair *existing* animals (stud fee, pick of clutch, breeding loan) and today do it through Facebook groups, Discord servers and direct messages to breeders.
- **To check before this becomes a real loop:** do breeding loans and pick-of-clutch deals actually happen often enough? How do people handle them now? Does MorphMarket or any other marketplace already support "available for breeding" listings?

`GATE: open` - the prototype exists to make this conversation concrete (show it to breeders, ask the questions above).

### G3 - Approaches
*Plural, on purpose.*

1. **Laziest: a MorphMarket-style grid with an "open to pairing" filter.** Worthless if browsing 300 tiles is the very pain we're removing.
2. **A forum / Discord board for pairing requests.** Worthless because nothing checks genetics or health, so you scroll past lethal and risky pairs.
3. **Swipe matching: binary genetics as hard filters, taste as the swipe, requests to owners, a shortlist, then choose one.** Worthless if the hard filters leave nothing to swipe.

**Chosen: 3**, with MorphMarket's look for browsing (Browse tab) and Tinder's for deciding (Discover tab).

### G4 - Project
*The slice, and what is explicitly not in it.*

- **In:**
  - Gene filters (Lilly White, Cappuccino/Sable, Axanthic, Phantom, Soft Scale), each with any / visual / het / not.
  - Polygenic trait chips: require or exclude.
  - Lilly × Lilly auto-blocked (25% of eggs die).
  - Offspring odds on every card, using the planner's engine.
  - Breeding-goal ranking.
  - Like = pairing request; the owner accepts or declines (simulated).
  - Shortlist ranking, then choose one partner.
  - Photo galleries.
  - 3-generation family tree plus past offspring.
  - Health screening.
- **Done-test:** a friend opens the link on a phone, sets "Tricolor, not Phantom", swipes, gets an accepted request and chooses a partner without help.
- **Deliberately deferred:** accounts and real users, a backend, messaging, real listings, payments and contracts, other species.

`GATE: passed`

### G5 - Steps and number

- **Steps (5):** data model + seeds → filters → swipe deck + requests → offspring preview → shortlist + choose. Then, on feedback: real photos, lineage, health.
- **The one number:** of 5 keepers or breeders shown the link, how many say they would list an animal for pairing.
- **Value that would count as failure:** fewer than 2 out of 5.
- **First task + time estimate:** post the X thread with the screen recording and send the link to 5 keepers, 30 min.

`GATE: passed`

---

## Notes

- **Health screening is the trust layer.** One positive fecal or one new arrival in a collection is enough to put a stranger's animal at risk. "Cleared" means:
  - two negative fecals run by a vet, at least 14 days apart, the latest within 45 days
  - a vet exam within 12 months
  - no new animals in the collection for 60 days
  - stable weight

  Owners are less likely to accept requests from animals that aren't cleared.
- **The photos are real; the animals' records are not.** The photos are of real captive cresties, Creative Commons licensed via iNaturalist (`CREDITS.md`). Names, genes, health records and pedigrees are fictional. Visible traits were matched to the photos; hidden genes (hets) can't be seen in any photo.
- **Generated pedigrees are tested.** `tests/test_lineage.js` checks that every parent pair can produce its child, with no Lilly × Lilly pairs and no Super Cappuccino ancestors.
