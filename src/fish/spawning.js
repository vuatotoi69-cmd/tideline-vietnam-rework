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
    hookWindow: CONFIG.bite.hookWindowBase * rarity.hookMult,
    stars: rarity.stars,
  };
}

/** Seconds until the next bite. The detailed Vietnamese wait formula is wired
 * in the next gameplay slice; this retains the current safe timing envelope. */
export function rollBiteWait(ctx) {
  let wait = randRange(CONFIG.bite.waitMin, CONFIG.bite.waitMax);
  wait *= ctx.bait.biteSpeed;
  wait /= ctx.location.biteMult;
  if (ctx.weather === "cloudy") wait /= CONFIG.weather.cloudyBiteMult;
  if (ctx.zone === "deep") wait *= CONFIG.bite.deepWaitMult;
  return clamp(wait, 2, 25);
}
