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
