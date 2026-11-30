# cycle-02-ux-batch

| | |
|---|---|
| **Cycle** | C02 |
| **Dates** | 2026-11-30 (same-day batch, before the X post) |
| **Type** | user |
| **Status** | gates passed (G2 still open from C01) |

> No code exists until all five gates below say `GATE: passed`.

---

## The Funnel

### G1 - Pain
- **Who:** JP, about to post the demo on X and send it to 5 keepers.
- **The words he used (2026-11-30, voice):** "How can we make it as intuitive as possible for reptile owners?" He also asked for eating patterns on the profile: "something I would deem as important."
- **What blocks the demo today:**
  - A new visitor lands in a deck built for *my* gecko, not theirs.
  - The cards make you read odds bars to see why a match is good.
  - Nothing says the listings are fictional.
  - The gene labels don't use the words MorphMarket users use.
  - Diet is missing, even though a breeding loan sends the animal into a stranger's care.

`GATE: passed`

### G2 - Problem
Inherited from C01 and still open: whether keepers want pairing matches at all. This batch exists to make that test (5 keepers) fair. If the demo is confusing, a "no" tells us nothing.

`GATE: passed for this batch` (C01's G2 stays open)

### G3 - Approaches
1. **Laziest:** a text banner explaining the demo, with no new UI. Worthless, because the people who need it skip banners.
2. **A full onboarding tour with tooltips.** Worthless, because it's slow and tours get skipped.
3. **Small changes:**
   - a 30-second "add your gecko" first run, with "skip, use demo geckos" one tap away
   - a "why this match" line on every card
   - MorphMarket's own vocabulary
   - a Diet section with a not-eating warning
   - a demo tag

**Chosen: 3.**

### G4 - Project
- **In:**
  - Demo tag in the header.
  - MorphMarket labels: Het / 66% Het / Pos Het, Frappuccino (Cappuccino + Lilly White), Melanistic (Super Cappuccino), and their trait names.
  - Diet: main diet, insects, frequency, last meal. Not eating for 14+ days is a health gap.
  - First-run setup.
  - "Why this match" line.
- **Done-test:** a keeper who has never seen it adds their own gecko and swipes, and can say why the top card is a good match, without help, on a phone.
- **Deliberately deferred** (all of these need a backend and real users):
  - saved-search alerts
  - swipe-up gesture
  - collapsing the filters behind "More"
  - plain-English warning layer
  - vivarium live data

`GATE: passed`

### G5 - Steps and number
- **Steps (5):** gates doc → vocabulary + demo tag → diet → first run + why line → tests, fit check, push.
- **The one number:** of the 5 keepers sent the link, how many finish the first-run setup and send a request without asking a question.
- **Failure:** fewer than 3 of 5.
- **First task:** this doc, 10 min.

`GATE: passed`

---

## Notes
- Correction made during research: Frappuccino is Cappuccino × Lilly White, not Super Cappuccino. The super form is Melanistic (MorphMarket Morphpedia / gene updates).
- Not eating for a few days is normal for crested geckos, especially in cooler months or around breeding. The warning fires at 14+ days and reads as "check", not "risk".
