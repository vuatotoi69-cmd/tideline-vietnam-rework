# Claude Prototype Review — Tideline Vietnam Rework

## Decision

Use a hybrid migration. Keep the original Tideline modular Three.js runtime and port the Vietnamese prototype's gameplay rules and content into the existing modules. Do not replace the repository with the prototype's single-file HTML.

## What the Claude prototype actually contains

The uploaded `index (9).html` is a standalone Three.js game with:
- Three Vietnamese fishing locations: Ao Sen, Hồ Lau, Đầm Sương.
- Eight species: rô đồng, chép vàng, mè trắng, trắm cỏ, lóc đồng, trê vàng, tra đầm, chấm đỏ.
- Four equipment slots (rod, line, hook, float) plus consumable bait stock.
- A float-depth setting, fish activity hours, weather modifiers, and a wait-time calculation.
- A bite reaction window, fish stamina, line tension, snap/slip failure, and a landing phase.
- Inventory/basket, selling, keepwell upgrades, journal/records, daily quests, day/night, weather, localStorage save.
- Procedural Three.js scenery, fish meshes, bobber, line, rain, ripples, sound and mobile touch controls.

Important exact prototype rules:
- Wait time: `90 × M × W × H × D ÷ L × R`, clamped to 12–240 seconds.
- Hook window: `0.60 + 0.28 × float sensitivity`.
- Fish fight cycle: 7 seconds, with a 1.6-second active jerk period and a 0.8-second warning.
- Tension rises while reeling and falls while released; fish strength and line strength affect the jerk load; rod flex reduces it.
- Snap: tension above 100 for 0.45 seconds.
- Slip: accumulated slack below 10 reaches 2.5 seconds (the prototype weights slack during active jerks more heavily).
- Fish stamina falls while reeling in the safe tension band (25–78); zero stamina starts a 2.5-second landing window.
- Bait is deducted at cast start; canceling while waiting refunds it.

## Existing Tideline architecture to preserve

The current repository already has separate modules for:
- Scene, camera, water, sky, environment, effects, audio and time.
- Casting, bobber and bite state.
- Reel fight, fish spawning and procedural fish meshes.
- Central state, save/load, economy, shop, HUD, journal, map and catch card.

The existing fishing state machine is wired through events in `src/main.js`. The existing bite module rolls fish at bite time and the existing reel fight uses tension plus catch progress, surge telegraphs, fish fatigue and a landing arc. Those systems should be adapted rather than replaced by the prototype's DOM/FSM implementation.

## Porting map

| Prototype concept | Existing Tideline destination |
|---|---|
| Vietnamese fish table and fish-specific stats | `src/data/fishData.js` and fish spawning |
| Three ponds and fish distribution | `src/data/locationData.js` and location unlock/map logic |
| Wait-time factors and bite selection | `src/fish/spawning.js`, `src/gameplay/biteSystem.js` |
| Hook-window calculation | `src/fish/spawning.js` and `src/gameplay/biteSystem.js` |
| Stamina/tension fight | `src/gameplay/reelMinigame.js` |
| Rod/line/hook/float/bait | `src/data/equipmentData.js`, `src/equipment/equipmentManager.js`, `src/economy/economy.js` |
| Basket, sale values and capacity | `src/economy/economy.js`, inventory/shop UI |
| Daily quests and fish journal | central state, economy and journal UI |
| Visual bobber, fish, water, weather | retain Tideline world/gameplay rendering; adapt presentation and content |

## Integration constraints and known mismatches

1. The existing fish schema uses `speciesId`, `sizeCm`, rarity tiers, location zones and a `fight` object. The prototype uses different IDs, kilogram ranges, bait compatibility, active-hour ranges and a numeric fish strength. A deliberate schema conversion is required; do not copy either table over the other blindly.
2. Existing `BiteSystem` obtains bait from an environment callback and rolls the fish at bite time. The prototype chooses the fish when casting, then calculates wait time from that fish. We must decide and implement a consistent flow so bait, fish eligibility and wait calculation all refer to the same fish.
3. Existing `ReelFight` emits `fight:update`, `fight:snap`, `fight:escape` and `fight:landed`. Any stamina/tension replacement must preserve these event contracts or update all listeners in `src/main.js` in the same change.
4. The current repository has a legacy gear system alongside the new Vietnamese equipment model. The migration is intentionally partial: the new shop/HUD/casting read some equipment fields, while the existing fish spawning and fight still use legacy stats. Finish the transition as a coordinated slice; do not leave mixed stats active.
5. The prototype's weather and pond modifiers do not directly match Tideline's weather/location schema. Map them explicitly rather than silently renaming weather values.
6. The prototype uses game money in “k” and prices in thousands; the repository's economy uses its existing currency scale. Convert values once at the data boundary and document the unit.
7. The prototype uses a single localStorage save key. Keep Tideline's save/load mechanism and add safe migration; never overwrite or discard existing saves.
8. The prototype's catch data uses fish ID + weight; Tideline's inventory stores species ID, size, weight and value. Preserve Tideline's inventory contract unless the inventory UI is migrated in the same slice.

## Recommended implementation order

1. Complete the fish/location/equipment data mapping and settle the currency/unit conversion.
2. Migrate bite selection and wait-time rules, including bait stock consumption only after a successful cast and safe cancellation behavior.
3. Replace the progress-based reel fight with stamina/tension while preserving existing event contracts and visual fish/landing effects.
4. Connect the landing result to Tideline inventory, journal, XP, money and basket capacity.
5. Port daily quests and the Vietnamese journal/shop presentation.
6. Run static checks and a browser smoke test for each complete slice before calling it playable.

## Validation status

This document is based on reading the uploaded HTML source and the current `development` branch modules. No browser runtime test has been performed yet. The prototype's formulas and economy values are design inputs, not confirmed balance.
