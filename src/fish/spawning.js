// Spawn weighting and fish instance rolls. Vietnamese fish retain the source
// prototype's weight ranges, bait preferences, active hours and price/kg data.
import { CONFIG } from "../data/config.js";
import { FISH_BY_ID, RARITIES, getTimeSegment, sizeMid } from "../data/fishData.js";
import { clamp, lerp, randRange, weightedPick } from "../utils/utils.js";

function isActiveHour(species, hours) {
  if (!species.activeHours) return true;
  const h = ((hours % 24) + 24) % 24;
  const [start, end] = species.activeHours;
  return start <= end ? h >= start && h < end : h >= start || h < end;
}

/** Picks a species for the current cast. ctx: { location, zone, hours, weather, bait }. */
export function rollSpecies(ctx) {
  const segment = getTimeSegment(ctx.hours);
  const cloudy = ctx.weather === "cloudy";
  const baitId = ctx.bait?.id;

  const weightFor = (entry, ignoreZone) => {
    const [id, base] = entry;
    const sp = FISH_BY_ID[id];
    if (!sp) return 0;
    let w = base;
    if (!sp.zones.includes(ctx.zone)) {
      if (!ignoreZone) return 0;
      w *= 0.2;
    }
    if (!sp.time.includes(segment)) w *= 0.32;
    if (sp.activeHours && !isActiveHour(sp, ctx.hours)) w *= 0.35;
    if (baitId && sp.baits?.length) w *= sp.baits.includes(baitId) ? 3 : 1;
    w *= ctx.bait?.bias?.[sp.rarity] ?? 1;
    if (cloudy && RARITIES[sp.rarity].order >= 2) w *= CONFIG.weather.cloudyRareBoost;
    return w;
  };

  let entry = weightedPick(ctx.location.fishTable, (e) => weightFor(e, false));
  if (!entry) entry = weightedPick(ctx.location.fishTable, (e) => weightFor(e, true));
  if (!entry) entry = ctx.location.fishTable[0];
  return FISH_BY_ID[entry[0]];
}

/** Rolls a fish instance using the Vietnamese prototype's weight/value ranges. */
export function rollFish(ctx) {
  const sp = rollSpecies(ctx);
  const [minS, maxS] = sp.sizeCm;
  const sizeRoll = Math.pow(Math.random(), 1.8);
  const sizeCm = Math.round(lerp(minS, maxS, sizeRoll) * 10) / 10;
  const sizeNorm = (sizeCm - minS) / (maxS - minS);

  let weightKg;
  if (sp.weightKg) {
    const [minW, maxW] = sp.weightKg;
    weightKg = minW + (maxW - minW) * Math.pow(Math.random(), 1.8);
  } else {
    const mid = sizeMid(sp);
    weightKg = sp.weightMidKg * Math.pow(sizeCm / mid, 2.9);
  }
  weightKg = Math.max(0.01, Math.round(weightKg * 100) / 100);

  // Prototype prices are expressed in thousands (k) per kilogram.
  const value = sp.pricePerKgK
    ? Math.max(1, Math.round(weightKg * sp.pricePerKgK))
    : Math.round(sp.baseValue * (0.45 + 0.55 * Math.pow(sizeCm / sizeMid(sp), 2.2)));

  const rarity = RARITIES[sp.rarity];
  const xp = Math.round(rarity.xp * (0.75 + 0.5 * (sizeCm / sizeMid(sp))));
  return {
    speciesId: sp.id,
    name: sp.name,
    rarity: sp.rarity,
    sizeCm,
    weightKg,
    value,
    xp,
    sizeNorm,
    fight: {
      strength: sp.fight.strength * (0.85 + 0.35 * sizeNorm),
      surgeEvery: sp.fight.surgeEvery,
      heft: sp.fight.heft,
      stamina: sp.fight.stamina,
    },
    hookWindow: 0.60 + 0.28 * (ctx.equipment?.floatSensitivity ?? 1),
    stars: rarity.stars,
  };
}

/** Prototype wait formula: 90 × bait × weather × activity × depth ÷ density × variance. */
export function rollBiteWait(ctx) {
  const attraction = ctx.equipment?.baitAttraction ?? ctx.bait?.attraction ?? 1;
  const baitM = 1.25 - 0.15 * attraction;
  const weatherM = ({ sunny: 1, clear: 1, cloudy: 0.92, rain: 0.82, thunderstorm: 1.25 })[ctx.weather] ?? 1;
  const hour = ((ctx.hours % 24) + 24) % 24;
  const active = hour >= 5 && hour < 20;
  const activityM = active ? 0.8 : 1.35;
  const targetDepth = ctx.location?.depthM ?? 2;
  const depth = ctx.equipment?.floatDepth ?? 1;
  const depthM = 1 + Math.abs(depth - targetDepth) * 0.12;
  const density = ctx.location?.biteMult ?? 1;
  const randomM = randRange(0.85, 1.15);
  return clamp(90 * baitM * weatherM * activityM * depthM / density * randomM, 12, 240);
}
