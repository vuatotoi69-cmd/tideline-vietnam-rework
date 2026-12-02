# Implementation Log

## Vietnamese fish and pond data — 2026-12-02

Branch: `development`

### Changes committed

- `src/data/fishData.js`
  - Replaced the original non-Vietnamese species list with the eight prototype fish: rô đồng, chép vàng, mè trắng, trắm cỏ, lóc đồng, trê vàng, tra đầm and chấm đỏ.
  - Preserved the existing renderer-facing schema (`id`, `name`, `rarity`, `locations`, `zones`, `time`, `sizeCm`, `fight`, `look`, `desc`).
  - Added prototype fields for weight range, price per kilogram, bait compatibility, active hours and preferred depth.
- `src/data/locationData.js`
  - Replaced the four original fishing spots with Ao Sen, Hồ Lau and Đầm Sương.
  - Kept the legacy location IDs and environment builder IDs (`lake`, `river`, `pier`) so existing scene loading and saved location references remain valid.
  - Updated fish tables to use only the eight Vietnamese species.
- `src/fish/spawning.js`
  - Fish instances now roll weight from the prototype's weight range and calculate sale value from weight × price/kg.
  - Species weighting now considers prototype active hours and compatible bait IDs when available.
  - Existing zone/time/rarity weighting and event-facing fish instance fields are preserved.

### Commits

- Fish catalog: `0a51af304c57cdd682444ca3d3de54c8f9ad94ea`
- Vietnamese ponds: `f09d5c8b90ec64c82deba8a8a5af19eed6f0d820`
- Weight and market value integration: `efbe4b4c8eda5759b8a9370103f80079e28c2bef`

### Checks performed

- Confirmed all eight expected fish IDs are present.
- Confirmed all three Vietnamese pond names are present.
- Confirmed every fish ID in the pond spawn tables exists in the fish catalog.
- Confirmed map and journal still import the shared location/species catalogs.
- No browser or live gameplay test has been run yet.

### Known incomplete integration

- The exact prototype wait-time formula and the prototype's stamina/tension fight loop are not wired in this slice.
- The current bite system still uses the legacy bait-speed/bias object until the bait and cast-consumption migration is completed.
- The prototype economy uses thousands (`k`) per kilogram. The existing game wallet display and balance still need a deliberate unit conversion/balance pass before final economy tuning.


## Gameplay integration pass — 2026-12-02

### Changes committed

- Bite timing now uses the prototype formula:
  `90 × bait modifier × weather modifier × activity modifier × depth modifier ÷ pond density × random factor`, clamped to 12–240 seconds.
- Bite chance now uses the selected bait ID, compatible species, species activity hours and float sensitivity. Hook window is `0.60 + 0.28 × float sensitivity`.
- Equipment stats are now passed into the bite and fight systems. The new rod, line, hook, float and bait system drives gameplay instead of the legacy reel/bait stats.
- One bait is consumed when a cast is released. Retrieving the bobber while still waiting refunds that bait.
- Reel fight now tracks fish stamina (0–100), line tension (0–120), surge periods, a 0.45-second line snap threshold above 100, slack-loss timing and a 2.5-second landing window after stamina reaches zero.
- HUD bars are clamped to their visual ranges.
- README controls and content description updated for the Vietnamese build.

### Static review performed

- Re-fetched the changed files from `development` after commits.
- Confirmed the new bite formula, hook-window calculation, bait consume/refund wiring, fish stamina and snap/slack thresholds are present.
- Confirmed the new fish IDs referenced by all three pond spawn tables exist.
- Browser runtime testing has **not** been performed in this environment. Do not treat this as a verified bug-free release.

### Local test instructions

1. Download the `development` branch ZIP from:
   `https://github.com/vuatotoi69-cmd/tideline-vietnam-rework/archive/refs/heads/development.zip`
2. Extract the ZIP.
3. Open the extracted project folder (the one containing `index.html`).
4. In that folder, open a terminal and run:
   `python -m http.server 8642`
5. Open `http://localhost:8642` in Chrome or Edge.

Do not open `index.html` directly using `file://`; ES modules need a local web server.
