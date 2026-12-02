// Vietnamese freshwater species. The extra weight/bait/depth fields preserve
// the source prototype's fishing data while the current renderer still uses
// sizeCm, look and fight for its procedural fish meshes.
export const RARITIES = {
  common: { id: "common", label: "Thường", color: "#aebdca", xp: 12, order: 0, stars: 1, hookMult: 1.15 },
  uncommon: { id: "uncommon", label: "Khá hiếm", color: "#62d98b", xp: 22, order: 1, stars: 2, hookMult: 1.05 },
  rare: { id: "rare", label: "Hiếm", color: "#58a6ff", xp: 40, order: 2, stars: 3, hookMult: 0.95 },
  epic: { id: "epic", label: "Quý", color: "#c08bff", xp: 72, order: 3, stars: 4, hookMult: 0.85 },
  legendary: { id: "legendary", label: "Đặc biệt", color: "#ffb13d", xp: 130, order: 4, stars: 5, hookMult: 0.78 },
};

export const TIME_SEGMENTS = ["dawn", "day", "dusk", "night"];
export function getTimeSegment(hours) {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

// Weight range, price/kg, compatible bait, active hours and preferred depth
// are carried over from the Claude prototype. Size ranges are renderer units.
export const FISH_SPECIES = [
  {
    id: "ro_dong", name: "Cá rô đồng", rarity: "common",
    locations: ["lake", "river"], zones: ["shallow", "mid"], time: ["dawn", "day", "dusk"],
    sizeCm: [12, 28], weightKg: [0.2, 0.8], weightMidKg: 0.5, pricePerKgK: 25,
    baseValue: 13, baits: ["giun", "cam"], activeHours: [5, 18], optimalDepthM: 0.8,
    fight: { strength: 0.7, surgeEvery: [5, 7], heft: 0.75, stamina: 9 },
    look: { shape: "standard", colorA: 0x8b7952, colorB: 0xd5b66d, finColor: 0x665334 },
    desc: "Loài cá đồng quen thuộc, nhanh nhẹn và háu mồi.",
  },
  {
    id: "chep_vang", name: "Cá chép vàng", rarity: "uncommon",
    locations: ["lake", "river"], zones: ["shallow", "mid"], time: ["dawn", "day", "dusk", "night"],
    sizeCm: [22, 65], weightKg: [0.5, 3], weightMidKg: 1.75, pricePerKgK: 40,
    baseValue: 70, baits: ["cam", "khoai"], activeHours: [5, 22], optimalDepthM: 1.5,
    fight: { strength: 1.0, surgeEvery: [4.5, 6.5], heft: 1.15, stamina: 12 },
    look: { shape: "standard", colorA: 0xb58b36, colorB: 0xe8c56a, finColor: 0x8d6427 },
    desc: "Cá chép thân dày, khỏe và thường kéo dây dai sức.",
  },
  {
    id: "me_trang", name: "Cá mè trắng", rarity: "uncommon",
    locations: ["river"], zones: ["mid", "deep"], time: ["dawn", "day", "dusk"],
    sizeCm: [35, 78], weightKg: [1, 5], weightMidKg: 3, pricePerKgK: 30,
    baseValue: 90, baits: ["cam", "bo"], activeHours: [6, 17], optimalDepthM: 2,
    fight: { strength: 1.0, surgeEvery: [4.5, 6.5], heft: 1.25, stamina: 12 },
    look: { shape: "standard", colorA: 0x9da6a0, colorB: 0xd4d8c8, finColor: 0x747f7a },
    desc: "Cá mè sống theo đàn, thường kiếm ăn ở tầng nước giữa.",
  },
  {
    id: "tram_co", name: "Cá trắm cỏ", rarity: "rare",
    locations: ["river", "pier"], zones: ["mid", "deep"], time: ["dawn", "day"],
    sizeCm: [45, 105], weightKg: [2, 10], weightMidKg: 6, pricePerKgK: 55,
    baseValue: 330, baits: ["co", "khoai"], activeHours: [5, 10], optimalDepthM: 2.5,
    fight: { strength: 1.45, surgeEvery: [3.8, 5.8], heft: 1.7, stamina: 15 },
    look: { shape: "slim", colorA: 0x687e4a, colorB: 0xb5bd79, finColor: 0x53683b },
    desc: "Cá trắm lớn, khỏe và có những cú kéo rất mạnh.",
  },
  {
    id: "loc_dong", name: "Cá lóc đồng", rarity: "rare",
    locations: ["lake", "pier"], zones: ["shallow", "mid"], time: ["dusk", "night"],
    sizeCm: [30, 82], weightKg: [0.8, 4], weightMidKg: 2.4, pricePerKgK: 65,
    baseValue: 156, baits: ["giun", "ca_nho"], activeHours: [18, 24], optimalDepthM: 1.2,
    fight: { strength: 1.45, surgeEvery: [3.2, 5], heft: 1.25, stamina: 13 },
    look: { shape: "long", colorA: 0x536b45, colorB: 0x9a9a62, finColor: 0x394d34 },
    desc: "Kẻ săn mồi phục kích, thường hoạt động lúc chiều tối.",
  },
  {
    id: "tre_vang", name: "Cá trê vàng", rarity: "uncommon",
    locations: ["lake", "river"], zones: ["mid", "deep"], time: ["dusk", "night"],
    sizeCm: [22, 65], weightKg: [0.5, 3], weightMidKg: 1.75, pricePerKgK: 45,
    baseValue: 79, baits: ["giun", "ca_nho"], activeHours: [18, 24], optimalDepthM: 1.8,
    fight: { strength: 1.05, surgeEvery: [3.8, 5.8], heft: 1.1, stamina: 12 },
    look: { shape: "standard", colorA: 0x9c8248, colorB: 0xd0b36a, finColor: 0x70572e, whiskers: true },
    desc: "Cá trê râu dài, kiếm ăn mạnh vào ban đêm.",
  },
  {
    id: "tra_dam", name: "Cá tra đầm", rarity: "epic",
    locations: ["pier"], zones: ["mid", "deep"], time: ["dawn", "day", "dusk", "night"],
    sizeCm: [55, 120], weightKg: [3, 15], weightMidKg: 9, pricePerKgK: 70,
    baseValue: 630, baits: ["bo", "cam"], activeHours: [6, 22], optimalDepthM: 3,
    fight: { strength: 1.8, surgeEvery: [3.2, 5], heft: 2.0, stamina: 17 },
    look: { shape: "standard", colorA: 0x657c83, colorB: 0xb2bfc0, finColor: 0x465d66 },
    desc: "Cá tra thân lớn, sức bền cao và khó đưa vào bờ.",
  },
  {
    id: "cham_do", name: "Cá chấm đỏ", rarity: "legendary",
    locations: ["pier"], zones: ["deep"], time: ["night"],
    sizeCm: [35, 95], weightKg: [1, 8], weightMidKg: 4.5, pricePerKgK: 120,
    baseValue: 540, baits: ["ca_nho", "bo"], activeHours: [20, 24], optimalDepthM: 2.8,
    fight: { strength: 2.0, surgeEvery: [2.8, 4.5], heft: 1.65, stamina: 19 },
    look: { shape: "standard", colorA: 0x9c3e35, colorB: 0xd97759, finColor: 0x71302c, glow: true },
    desc: "Loài cá hiếm chỉ xuất hiện vào những giờ đêm muộn.",
  },
];

export const FISH_BY_ID = Object.fromEntries(FISH_SPECIES.map((f) => [f.id, f]));
export const sizeMid = (sp) => (sp.sizeCm[0] + sp.sizeCm[1]) / 2;
