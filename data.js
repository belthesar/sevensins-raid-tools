// External links shown in the top nav, right after the tabs.
const SITE_LINKS = [
  { label: "Raid Guide by TidusZecht", url: "https://pastebin.com/ci4daCFB" },
];

// Trade Hall channel shown in each copyable section header.
const CATEGORY_CHANNELS = {
  Weapons: "trade-weapons",
  "Head Gear": "trade-headgear",
  "Chest Gear": "trade-chestgear",
  "Leg Gear": "trade-leggear",
  "Shields and Misc Items": "trade-shield-misc",
};

// Class short codes. Keys are used in ITEM_TYPES jobs and material grants.
// color / bgcolor: CSS color names (case-insensitive), sent as 24-bit RGB.
// bgcolor is optional. Omit for transparent.
// statPriority: stat ranking for gear recommendations. Uppercase stat keys,
// `ALL` for +N ALL. Higher number = ranked earlier. Equal numbers form one
// tier whose value is the sum of its stats. Unlisted stats rank after all
// listed tiers. Main stats from vault Classes/Classes.md. Every class ranks
// +N ALL at 90. The `all` pseudo-class has no statPriority.
const CLASSES = {
  bard: {
    name: "Bard",
    code: "BRD",
    color: "forestgreen",
    bgcolor: "white",
    statPriority: { WIS: 100, ALL: 90 },
  },
  blackMage: {
    name: "Black Mage",
    code: "BLM",
    color: "DodgerBlue",
    bgcolor: "indigo",
    statPriority: { INT: 100, ALL: 90 },
  },
  chemist: {
    name: "Chemist",
    code: "CHE",
    color: "darkgreen",
    bgcolor: "goldenrod",
    statPriority: { WIS: 100, ALL: 90 },
  },
  ninja: {
    name: "Ninja",
    code: "NIN",
    color: "gray",
    bgcolor: "black",
    statPriority: { STR: 100, ALL: 90 },
  },
  samurai: {
    name: "Samurai",
    code: "SAM",
    color: "black",
    bgcolor: "red",
    statPriority: { STA: 100, ALL: 90 },
  },
  dragoon: {
    name: "Dragoon",
    code: "DRG",
    color: "DarkTurquoise",
    bgcolor: "darkblue",
    statPriority: { STA: 100, ALL: 90 },
  },
  whiteMage: {
    name: "White Mage",
    code: "WHM",
    color: "indianred",
    bgcolor: "white",
    statPriority: { WIS: 100, ALL: 90 },
  },
  ranger: {
    name: "Ranger",
    code: "RNG",
    color: "gold",
    bgcolor: "darkgreen",
    statPriority: { DEX: 100, ALL: 90 },
  },
  knight: {
    name: "Knight",
    code: "KNI",
    color: "silver",
    bgcolor: "darkred",
    statPriority: { STA: 100, ALL: 90 },
  },
  freelancer: {
    name: "Freelancer",
    code: "FRL",
    color: "black",
    bgcolor: "white",
    statPriority: { STR: 100, ALL: 90 },
  },
  all: { name: "All Classes", code: "ALL", color: "white", bgcolor: "black" },
};

// Shared martial class list (helm, armor, greaves). Never mutated.
const MARTIAL_JOBS = [
  "samurai",
  "ranger",
  "chemist",
  "knight",
  "dragoon",
  "ninja",
  "freelancer",
];

// Base item types. Key is the base type word in the item name (lowercase).
// slot: gear recommendation slot. Types without a slot are not gear.
// hands: weapon handedness from vault Equipment/Weapons.md; 2 = two-handed. Omit for non-weapons.
// ladder: MATERIAL_TIERS key used to rank this type's material.
// jobs: classes that can use any item of this type.
// materials: per-type overlay, material word (lowercase) -> extra classes.
const ITEM_TYPES = {
  rod: { slot: "Main hand", hands: 1, ladder: "weapon", jobs: ["blackMage"] },
  dagger: {
    slot: "Main hand",
    hands: 1,
    ladder: "weapon",
    jobs: ["blackMage", "chemist", "ninja"],
  },
  staff: { slot: "Main hand", hands: 2, ladder: "weapon", jobs: ["whiteMage"] },
  harp: { slot: "Main hand", hands: 2, ladder: "weapon", jobs: ["bard"] },
  katana: { slot: "Main hand", hands: 2, ladder: "weapon", jobs: ["samurai"] },
  sword: {
    slot: "Main hand",
    hands: 1,
    ladder: "weapon",
    jobs: ["knight", "ninja", "freelancer"],
  },
  bow: { slot: "Main hand", hands: 2, ladder: "weapon", jobs: ["ranger"] },
  spear: { slot: "Main hand", hands: 2, ladder: "weapon", jobs: ["dragoon"] },
  shield: {
    slot: "Off-hand",
    ladder: "shield",
    jobs: ["knight", "freelancer"],
    materials: {
      wooden: ["blackMage", "whiteMage"],
      bronze: ["blackMage", "chemist", "whiteMage"],
    },
  },
  helm: { slot: "Head", ladder: "plate", jobs: MARTIAL_JOBS },
  cap: { slot: "Head", ladder: "cloth", jobs: ["all"] },
  armor: { slot: "Body", ladder: "plate", jobs: MARTIAL_JOBS },
  robe: { slot: "Body", ladder: "cloth", jobs: ["all"] },
  leggings: { slot: "Legs", ladder: "cloth", jobs: ["all"] },
  greaves: { slot: "Legs", ladder: "plate", jobs: MARTIAL_JOBS },
};

// ---------- Gear Upgrade Recommendations ----------

// Material tier ladders. Keys are lowercase material words from item names.
// Higher tier = stronger base material. Note: silver and mythril appear in
// both the cloth and plate ladders at different tiers; the ladder is chosen
// by item type via ITEM_TYPES[type].ladder, so no lookup is ambiguous.
const MATERIAL_TIERS = {
  weapon: {
    wooden: 1,
    bronze: 2,
    iron: 3,
    steel: 4,
    silver: 5,
    mythril: 6,
    orichalcum: 7,
    adamantite: 8,
  },
  shield: {
    wooden: 1,
    bronze: 2,
    iron: 3,
    steel: 4,
    silver: 5,
    mythril: 6,
    orichalcum: 7,
    adamantite: 8,
    crystal: 9,
  },
  cloth: {
    cotton: 1,
    silk: 2,
    silver: 3,
    mythril: 4,
    mage: 5,
    wizard: 6,
    luminous: 7,
    sage: 8,
    lord: 9,
  },
  plate: {
    wooden: 1,
    bronze: 2,
    iron: 3,
    steel: 4,
    silver: 5,
    mythril: 6,
    orichalcum: 7,
    adamantite: 8,
    crystal: 9,
  },
};

// Rarity tiers. Stub: every item is normal until epic/legendary detection
// is implemented.
const RARITY_TIERS = { normal: 0 };

// Returns the rarity key for an item name.
// TODO: detect epic/legendary weapons here (vault has no epic/legendary names yet).
function rarityOf(name) {
  return "normal";
}
