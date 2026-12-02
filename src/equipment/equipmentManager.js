import { EQUIPMENT, EQUIPMENT_DEFAULTS } from "../data/equipmentData.js";

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createDefaultEquipment() {
  return clone(EQUIPMENT_DEFAULTS);
}

export function normalizeEquipment(input = {}) {
  const defaults = createDefaultEquipment();
  const owned = input.owned ?? {};
  const equipped = input.equipped ?? {};
  const stock = input.baitStock ?? {};
  for (const category of ["rods", "lines", "hooks", "floats"]) {
    const valid = new Set(EQUIPMENT[category].map((item) => item.id));
    const values = Array.isArray(owned[category]) ? owned[category].filter((id) => valid.has(id)) : [];
    defaults.owned[category] = [...new Set([...defaults.owned[category], ...values])];
  }
  for (const [slot, category] of Object.entries({ rod: "rods", line: "lines", hook: "hooks", float: "floats" })) {
    const id = equipped[slot];
    if (EQUIPMENT[category].some((item) => item.id === id) && defaults.owned[category].includes(id)) {
      defaults.equipped[slot] = id;
    }
  }
  const validBaits = new Set(EQUIPMENT.baits.map((item) => item.id));
  if (validBaits.has(equipped.bait)) defaults.equipped.bait = equipped.bait;
  for (const bait of EQUIPMENT.baits) {
    const amount = Number(stock[bait.id]);
    defaults.baitStock[bait.id] = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : defaults.baitStock[bait.id];
  }
  const depth = Number(input.floatDepth);
  if (Number.isFinite(depth)) defaults.floatDepth = Math.min(10, Math.max(0.2, depth));
  return defaults;
}

const LEGACY_INDEX = {
  rods: ["rod_1", "rod_2", "rod_3", "rod_4"],
  lines: ["line_1", "line_2", "line_3", "line_4"],
  hooks: ["hook_1", "hook_2", "hook_3", "hook_4"],
  floats: ["float_1", "float_2", "float_3", "float_4"],
};
const LEGACY_BAIT = ["giun", "cam", "bo", "ca_nho"];

export function migrateLegacyEquipment(legacyGear = {}) {
  const equipment = createDefaultEquipment();
  const oldOwned = legacyGear.owned ?? {};
  const oldEquipped = legacyGear.equipped ?? {};
  for (const category of ["rods", "lines"]) {
    for (const index of oldOwned[category] ?? []) {
      const id = LEGACY_INDEX[category][Number(index)];
      if (id && !equipment.owned[category].includes(id)) equipment.owned[category].push(id);
    }
  }
  // Old reel upgrades become equivalent line progression; hook/float remain starter items.
  for (const index of oldOwned.reels ?? []) {
    const id = LEGACY_INDEX.lines[Number(index)];
    if (id && !equipment.owned.lines.includes(id)) equipment.owned.lines.push(id);
  }
  const rod = LEGACY_INDEX.rods[Number(oldEquipped.rods)];
  const line = LEGACY_INDEX.lines[Number(oldEquipped.lines)] ?? LEGACY_INDEX.lines[Number(oldEquipped.reels)];
  if (rod && equipment.owned.rods.includes(rod)) equipment.equipped.rod = rod;
  if (line && equipment.owned.lines.includes(line)) equipment.equipped.line = line;
  const bait = LEGACY_BAIT[Number(oldEquipped.baits)];
  if (bait) equipment.equipped.bait = bait;
  for (const index of oldOwned.baits ?? []) {
    const id = LEGACY_BAIT[Number(index)];
    if (id && id !== "giun") equipment.baitStock[id] = Math.max(0, equipment.baitStock[id]);
  }
  return equipment;
}
