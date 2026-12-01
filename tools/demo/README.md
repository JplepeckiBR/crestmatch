# Demo video

`media/demo.mp4` is a 59 s, 1080×1920 (9:16) phone-sized recording of a real run:
1. onboarding, with photos
2. the Lilly × Lilly block
3. swiping, with the swipe section sped up 1.8×
4. profile, lineage, health and diet
5. requests, then choosing a partner with the checklist

To re-record after UI changes:

    python tools/demo/cards.py     # intro + outro cards -> cards/
    python tools/demo/record.py    # drives the app at 432x696 CSS px, CDP screencast at 2.5x -> frames/, timeline.json
    python tools/demo/render.py    # captions band + time warp + cards -> crestmatch_demo.mp4

Paths at the top of `record.py` point at the repo and at the demo gecko's photos: emilyhul on iNaturalist, CC BY-NC, credited on the end card. Run the scripts from a scratch folder.
`--force-device-scale-factor=2.5` is what makes headless Chromium capture full-resolution frames.
