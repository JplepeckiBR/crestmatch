# crestmatch: working rules

## Workflow (JP's rules)

1. **Gates before code.** A new feature starts as a cycle doc in `docs/` (same format as `docs/cycle-01-crestmatch-mvp.md`).
2. **Commit and push after every major change**, one commit per logical step, to `origin main`.
3. **Never delete the repository**, or anything else that can't be undone, without asking.
4. The local copy lives at `C:\Users\joaol\code\crestmatch`.

## Before committing

    node tests/test_match.js
    node tests/test_lineage.js
    python build.py
    python tests/e2e/flow.py      # then look at /tmp/shots at desktop and phone width
    python tests/e2e/fit.py       # must PASS: fits 320px phones to desktop

## Rules that must not regress

- **Fits every screen** (JP's standing rule for all his apps). No page wider than the screen. Inputs at 16px+ on phones so iOS never zooms in. Swipe buttons on screen at 375×667. Form controls readable in dark mode (explicit colours, `color-scheme:light`). `tests/e2e/fit.py` enforces all of it.

- Lilly × Lilly is never shown in the deck, and never appears in a generated pedigree.
- Only the five calculated genes are predicted. Polygenic traits are filters only.
- Health "risk" animals are hidden by default.
- Every listing photo shows its credit and license. Don't add photos without a Creative Commons license and a credit, and never commit real personal photos.

## Deploy

- GitHub Pages serves `index.html` + `photos/` from `main` (root).
- The Claude artifact (slug `98cd0164-3f17-4d09-ae3b-810439eafa78`) is republished from the same files.
