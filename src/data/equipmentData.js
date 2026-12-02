// Vietnamese fishing equipment catalog. IDs are stable save identifiers.
export const EQUIPMENT = {
  rods: [
    { id: "rod_1", name: "Cần trúc", tier: 1, price: 0, power: 1, flex: 1, sensitivity: 1, castMult: 1 },
    { id: "rod_2", name: "Cần composite", tier: 2, price: 180, power: 1.2, flex: 1.15, sensitivity: 1.1, castMult: 1.15 },
    { id: "rod_3", name: "Cần carbon", tier: 3, price: 950, power: 1.5, flex: 1.3, sensitivity: 1.25, castMult: 1.3 },
    { id: "rod_4", name: "Cần chuyên nghiệp", tier: 4, price: 4200, power: 1.9, flex: 1.5, sensitivity: 1.4, castMult: 1.5 },
  ],
  lines: [
    { id: "line_1", name: "Dây cước thường", tier: 1, price: 0, strength: 1 },
    { id: "line_2", name: "Dây cước tốt", tier: 2, price: 120, strength: 1.3 },
    { id: "line_3", name: "Dây dù", tier: 3, price: 700, strength: 1.65 },
    { id: "line_4", name: "Dây chịu lực", tier: 4, price: 3200, strength: 2.1 },
  ],
  hooks: [
    { id: "hook_1", name: "Lưỡi đơn", tier: 1, price: 0, hold: 1, hookPower: 1 },
    { id: "hook_2", name: "Lưỡi thép", tier: 2, price: 150, hold: 1.15, hookPower: 1.1 },
    { id: "hook_3", name: "Lưỡi cường lực", tier: 3, price: 800, hold: 1.35, hookPower: 1.25 },
    { id: "hook_4", name: "Lưỡi cao cấp", tier: 4, price: 3600, hold: 1.6, hookPower: 1.45 },
  ],
  floats: [
    { id: "float_1", name: "Phao xốp", tier: 1, price: 0, sensitivity: 1, depth: 1 },
    { id: "float_2", name: "Phao gỗ", tier: 2, price: 140, sensitivity: 1.15, depth: 1.5 },
    { id: "float_3", name: "Phao điện tử", tier: 3, price: 750, sensitivity: 1.35, depth: 2 },
    { id: "float_4", name: "Phao chuyên dụng", tier: 4, price: 3300, sensitivity: 1.6, depth: 2.5 },
  ],
  baits: [
    { id: "giun", name: "Giun", price: 0, attraction: 1, stockOnStart: 20 },
    { id: "cam", name: "Cám", price: 15, attraction: 2 },
    { id: "khoai", name: "Khoai", price: 18, attraction: 2 },
    { id: "co", name: "Cỏ", price: 12, attraction: 1 },
    { id: "bo", name: "Bo", price: 25, attraction: 3 },
    { id: "ca_nho", name: "Cá nhỏ", price: 35, attraction: 3 },
  ],
};

export const EQUIPMENT_DEFAULTS = {
  owned: {
    rods: ["rod_1"], lines: ["line_1"], hooks: ["hook_1"], floats: ["float_1"],
  },
  equipped: { rod: "rod_1", line: "line_1", hook: "hook_1", float: "float_1", bait: "giun" },
  baitStock: { giun: 20, cam: 0, khoai: 0, co: 0, bo: 0, ca_nho: 0 },
  floatDepth: 1,
};
