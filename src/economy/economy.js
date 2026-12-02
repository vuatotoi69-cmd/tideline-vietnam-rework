// Money, XP/levels, inventory, journal records, gear purchases and location
// unlocks. Operates on the central state S and emits UI events.

import { CONFIG } from "../data/config.js";
import { S, events } from "../state/gameState.js";
import { GEAR } from "../data/gearData.js";
import { EQUIPMENT } from "../data/equipmentData.js";
import { normalizeEquipment } from "../equipment/equipmentManager.js";
import { LOCATIONS } from "../data/locationData.js";
import { saveGame } from "../state/saveLoad.js";

export const xpToNext = (level) => Math.round(CONFIG.economy.xpBase * Math.pow(level, CONFIG.economy.xpPow));

export function getEquipped() {
  return {
    rod: GEAR.rods[S.gear.equipped.rods],
    reel: GEAR.reels[S.gear.equipped.reels],
    line: GEAR.lines[S.gear.equipped.lines],
    bait: GEAR.baits[S.gear.equipped.baits],
  };
}

/** Flattened gameplay modifiers from the currently equipped gear. */
export function getStats() {
  const eq = getEquipmentStats();
  const legacy = getEquipped();
  return {
    castMult: eq.castMult,
    control: eq.rodFlex,
    reelSpeed: eq.rodPower,
    lineStrength: eq.lineStrength,
    biteSpeed: 1,
    bait: { id: S.equipment.equipped.bait, attraction: eq.baitAttraction, biteSpeed: 1 },
    ...eq,
  };
}

function emitMoney(delta) {
  events.emit("money", { money: S.profile.money, delta });
}

function emitXp(gained = 0) {
  events.emit("xp", {
    xp: S.profile.xp,
    level: S.profile.level,
    next: xpToNext(S.profile.level),
    gained,
  });
}

/** Adds XP, processes any level-ups and announces newly available unlocks. */
export function addXp(amount) {
  S.profile.xp += amount;
  let levels = 0;
  while (S.profile.xp >= xpToNext(S.profile.level)) {
    S.profile.xp -= xpToNext(S.profile.level);
    S.profile.level += 1;
    levels += 1;

    const unlocks = [];
    for (const [cat, items] of Object.entries(GEAR)) {
      for (const item of items) {
        if (item.level === S.profile.level && item.price > 0) {
          unlocks.push(`${item.name} available in the shop`);
        }
      }
      void cat;
    }
    for (const loc of LOCATIONS) {
      if (loc.unlock.level === S.profile.level && !S.world.unlocked.includes(loc.id)) {
        unlocks.push(`${loc.name} can now be unlocked on the Map`);
      }
    }
    events.emit("levelup", { level: S.profile.level, unlocks });
  }
  emitXp(amount);
  return levels;
}

/** Registers a landed fish: inventory, journal, records, XP. */
export function registerCatch(fish) {
  S.inventory.push({
    speciesId: fish.speciesId,
    sizeCm: fish.sizeCm,
    weightKg: fish.weightKg,
    value: fish.value,
  });

  const entry = S.journal[fish.speciesId];
  const isNew = !entry;
  let isRecord = false;
  if (isNew) {
    S.journal[fish.speciesId] = {
      count: 1,
      bestSize: fish.sizeCm,
      bestWeight: fish.weightKg,
      first: Date.now(),
    };
    events.emit("journal:new", { speciesId: fish.speciesId });
  } else {
    entry.count += 1;
    if (fish.sizeCm > entry.bestSize) {
      entry.bestSize = fish.sizeCm;
      entry.bestWeight = Math.max(entry.bestWeight, fish.weightKg);
      isRecord = true;
    }
  }

  S.stats.catches += 1;
  if (fish.sizeCm > S.stats.bestSize) {
    S.stats.bestSize = fish.sizeCm;
    S.stats.bestSpecies = fish.speciesId;
  }

  const xpGained = Math.round(fish.xp * (isNew ? CONFIG.economy.newSpeciesXpMult : 1));
  const levels = addXp(xpGained);

  events.emit("inventory");
  saveGame();
  return { isNew, isRecord, xpGained, levels };
}

export const inventoryValue = () => S.inventory.reduce((sum, f) => sum + f.value, 0);

export function sellFishAt(index) {
  const fish = S.inventory[index];
  if (!fish) return 0;
  S.inventory.splice(index, 1);
  S.profile.money += fish.value;
  S.stats.earned += fish.value;
  emitMoney(fish.value);
  events.emit("inventory");
  saveGame();
  return fish.value;
}

export function sellAll() {
  const total = inventoryValue();
  if (total <= 0) return 0;
  S.inventory.length = 0;
  S.profile.money += total;
  S.stats.earned += total;
  emitMoney(total);
  events.emit("inventory");
  saveGame();
  return total;
}

export function buyGear(catKey, index) {
  const item = GEAR[catKey]?.[index];
  if (!item) return { ok: false, reason: "Unknown item" };
  if (S.gear.owned[catKey].includes(index)) return { ok: false, reason: "Already owned" };
  if (S.profile.level < item.level) return { ok: false, reason: `Requires level ${item.level}` };
  if (S.profile.money < item.price) return { ok: false, reason: "Not enough money" };
  S.profile.money -= item.price;
  S.gear.owned[catKey].push(index);
  S.gear.equipped[catKey] = index; // auto-equip new purchases
  emitMoney(-item.price);
  events.emit("gear");
  saveGame();
  return { ok: true, item };
}

export function equipGear(catKey, index) {
  if (!S.gear.owned[catKey]?.includes(index)) return false;
  S.gear.equipped[catKey] = index;
  events.emit("gear");
  saveGame();
  return true;
}

export function canUnlockLocation(loc) {
  if (S.world.unlocked.includes(loc.id)) return { ok: false, reason: "Already unlocked" };
  if (S.profile.level < loc.unlock.level) return { ok: false, reason: `Requires level ${loc.unlock.level}` };
  if (S.profile.money < loc.unlock.cost) return { ok: false, reason: "Not enough money" };
  return { ok: true };
}

export function unlockLocation(loc) {
  const check = canUnlockLocation(loc);
  if (!check.ok) return check;
  S.profile.money -= loc.unlock.cost;
  S.world.unlocked.push(loc.id);
  emitMoney(-loc.unlock.cost);
  events.emit("toast", { msg: `${loc.name} unlocked!`, kind: "gold" });
  saveGame();
  return { ok: true };
}


/**
 * New Vietnamese equipment system. The legacy gear API above remains active
 * until the shop and fishing loop are migrated, so existing saves/UI keep
 * working while new screens can use these ID-based helpers.
 */
export function getEquipmentEquipped() {
  const equipment = normalizeEquipment(S.equipment);
  S.equipment = equipment;
  const { equipped } = equipment;
  return {
    rod: EQUIPMENT.rods.find((item) => item.id === equipped.rod),
    line: EQUIPMENT.lines.find((item) => item.id === equipped.line),
    hook: EQUIPMENT.hooks.find((item) => item.id === equipped.hook),
    float: EQUIPMENT.floats.find((item) => item.id === equipped.float),
    bait: EQUIPMENT.baits.find((item) => item.id === equipped.bait),
  };
}

export function getEquipmentStats() {
  const eq = getEquipmentEquipped();
  return {
    castMult: eq.rod.castMult,
    rodPower: eq.rod.power,
    rodFlex: eq.rod.flex,
    rodSensitivity: eq.rod.sensitivity,
    lineStrength: eq.line.strength,
    hookHold: eq.hook.hold,
    hookPower: eq.hook.hookPower,
    floatSensitivity: eq.float.sensitivity,
    floatDepth: S.equipment.floatDepth,
    baitAttraction: eq.bait.attraction,
    baitStock: S.equipment.baitStock[eq.bait.id] ?? 0,
  };
}

export function equipEquipment(slot, itemId) {
  const category = { rod: "rods", line: "lines", hook: "hooks", float: "floats" }[slot];
  if (slot === "bait") {
    const bait = EQUIPMENT.baits.find((item) => item.id === itemId);
    if (!bait || (S.equipment.baitStock[itemId] ?? 0) <= 0) return false;
    S.equipment.equipped.bait = itemId;
  } else {
    if (!category || !EQUIPMENT[category].some((item) => item.id === itemId)) return false;
    if (!S.equipment.owned[category].includes(itemId)) return false;
    S.equipment.equipped[slot] = itemId;
  }
  events.emit("equipment");
  saveGame();
  return true;
}

export function buyEquipment(category, itemId) {
  if (!["rods", "lines", "hooks", "floats"].includes(category)) {
    return { ok: false, reason: "Unknown equipment category" };
  }
  const item = EQUIPMENT[category].find((entry) => entry.id === itemId);
  if (!item) return { ok: false, reason: "Unknown item" };
  if (S.equipment.owned[category].includes(itemId)) return { ok: false, reason: "Already owned" };
  if (S.profile.money < item.price) return { ok: false, reason: "Not enough money" };

  S.profile.money -= item.price;
  S.equipment.owned[category].push(itemId);
  const slot = { rods: "rod", lines: "line", hooks: "hook", floats: "float" }[category];
  S.equipment.equipped[slot] = itemId;
  emitMoney(-item.price);
  events.emit("equipment");
  saveGame();
  return { ok: true, item };
}

export function buyBait(baitId, quantity = 1) {
  const bait = EQUIPMENT.baits.find((item) => item.id === baitId);
  const count = Math.floor(Number(quantity));
  if (!bait || !Number.isFinite(count) || count < 1 || count > 999) {
    return { ok: false, reason: "Invalid bait or quantity" };
  }
  const total = bait.price * count;
  if (S.profile.money < total) return { ok: false, reason: "Not enough money" };
  S.profile.money -= total;
  S.equipment.baitStock[baitId] = (S.equipment.baitStock[baitId] ?? 0) + count;
  emitMoney(-total);
  events.emit("equipment");
  saveGame();
  return { ok: true, item: bait, quantity: count, total };
}

export function refundEquippedBait() {
  const baitId = S.equipment.equipped.bait;
  S.equipment.baitStock[baitId] = (S.equipment.baitStock[baitId] ?? 0) + 1;
  events.emit("equipment");
  saveGame();
  return true;
}

export function consumeEquippedBait() {
  const baitId = S.equipment.equipped.bait;
  const stock = S.equipment.baitStock[baitId] ?? 0;
  if (stock <= 0) return false;
  S.equipment.baitStock[baitId] = stock - 1;
  events.emit("equipment");
  saveGame();
  return true;
}

export function setFloatDepth(depth) {
  const value = Number(depth);
  if (!Number.isFinite(value)) return false;
  S.equipment.floatDepth = Math.min(10, Math.max(0.2, value));
  events.emit("equipment");
  saveGame();
  return true;
}
