// External links shown in the top nav, right after the tabs.
const SITE_LINKS = [
  { label: 'Raid Guide by TidusZecht', url: 'https://pastebin.com/ci4daCFB' },
];

// Trade Hall channel shown in each copyable section header.
const CATEGORY_CHANNELS = {
  'Weapons': 'trade-weapons',
  'Head Gear': 'trade-headgear',
  'Chest Gear': 'trade-chestgear',
  'Leg Gear': 'trade-leggear',
  'Shields and Misc Items': 'trade-shield-misc',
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
  bard: { name: 'Bard', code: 'BRD', color: 'forestgreen', bgcolor: 'white', statPriority: { WIS: 100, ALL: 90 } },
  blackMage: { name: 'Black Mage', code: 'BLM', color: 'DodgerBlue', bgcolor: 'indigo', statPriority: { INT: 100, ALL: 90 } },
  chemist: { name: 'Chemist', code: 'CHE', color: 'darkgreen', bgcolor: 'goldenrod', statPriority: { WIS: 100, ALL: 90 } },
  ninja: { name: 'Ninja', code: 'NIN', color: 'gray', bgcolor: 'black', statPriority: { STR: 100, ALL: 90 } },
  samurai: { name: 'Samurai', code: 'SAM', color: 'black', bgcolor: 'red', statPriority: { STA: 100, ALL: 90 } },
  dragoon: { name: 'Dragoon', code: 'DRG', color: 'DarkTurquoise', bgcolor: 'darkblue', statPriority: { STA: 100, ALL: 90 } },
  whiteMage: { name: 'White Mage', code: 'WHM', color: 'indianred', bgcolor: 'white', statPriority: { WIS: 100, ALL: 90 } },
  ranger: { name: 'Ranger', code: 'RNG', color: 'gold', bgcolor: 'darkgreen', statPriority: { DEX: 100, ALL: 90 } },
  knight: { name: 'Knight', code: 'KNI', color: 'silver', bgcolor: 'darkred', statPriority: { STA: 100, ALL: 90 } },
  freelancer: { name: 'Freelancer', code: 'FRL', color: 'black', bgcolor: 'white', statPriority: { STR: 100, ALL: 90 } },
  all: { name: 'All Classes', code: 'ALL', color: 'white', bgcolor: 'black' },
};

// Base item types. Key is the base type word in the item name (lowercase).
// jobs: classes that can use any item of this type.
// materials: per-type overlay, material word (lowercase) -> extra classes.
const ITEM_TYPES = {
  // weapons
  rod: {
    jobs: ['blackMage'],
  },
  dagger: {
    jobs: ['blackMage', 'chemist', 'ninja']
  },
  staff: {
    jobs: ['whiteMage'],
  },
  harp: {
    jobs: ['bard'],
  },
  katana: {
    jobs: ['samurai'],
  },
  sword: {
    jobs: ['knight', 'ninja', 'freelancer']
  },
  bow: {
    jobs: ['ranger'],
  },
  spear: {
    jobs: ['dragoon']
  },
  // armor
  shield: {
    jobs: ['knight', 'freelancer'],
    materials: {
      wooden: ['blackMage', 'whiteMage'],
      bronze: ['blackMage', 'chemist', 'whiteMage']
    },
  },
  helm: {
    jobs: ['samurai', 'ranger', 'chemist', 'knight', 'dragoon', 'ninja', 'freelancer'],
  },
  cap: {
    jobs: ['all']
  },
  armor: {
    jobs: ['samurai', 'ranger', 'chemist', 'knight', 'dragoon', 'ninja', 'freelancer'],
  },
  robe: {
    jobs: ['all'],
  },
  leggings: {
    jobs: ['all'],
  },
  greaves: {
    jobs: ['samurai', 'ranger', 'chemist', 'knight', 'dragoon', 'ninja', 'freelancer'],
  },
};

// Item type -> equipment slot shown in gear recommendations.
const GEAR_SLOT_BY_TYPE = {
  rod: 'Main hand',
  dagger: 'Main hand',
  staff: 'Main hand',
  harp: 'Main hand',
  katana: 'Main hand',
  sword: 'Main hand',
  bow: 'Main hand',
  spear: 'Main hand',
  shield: 'Off-hand',
  helm: 'Head',
  cap: 'Head',
  armor: 'Body',
  robe: 'Body',
  leggings: 'Legs',
  greaves: 'Legs',
};

// Weapon handedness by item type (vault Equipment/Weapons.md). 2 = two-handed.
const HANDEDNESS_BY_TYPE = {
  bow: 2, harp: 2, katana: 2, spear: 2, staff: 2,
  dagger: 1, rod: 1, sword: 1,
};

// ---------- Gear Upgrade Recommendations ----------

// Material tier ladders. Keys are lowercase material words from item names.
// Higher tier = stronger base material. Note: silver and mythril appear in
// both the cloth and plate ladders at different tiers; the ladder is chosen
// by item type via MATERIAL_LADDER_BY_TYPE, so no lookup is ambiguous.
const MATERIAL_TIERS = {
  weapon: { wooden: 1, bronze: 2, iron: 3, steel: 4, silver: 5, mythril: 6, orichalcum: 7, adamantite: 8 },
  shield: { wooden: 1, bronze: 2, iron: 3, steel: 4, silver: 5, mythril: 6, orichalcum: 7, adamantite: 8, crystal: 9 },
  cloth: { cotton: 1, silk: 2, silver: 3, mythril: 4, mage: 5, wizard: 6, luminous: 7, sage: 8, lord: 9 },
  plate: { wooden: 1, bronze: 2, iron: 3, steel: 4, silver: 5, mythril: 6, orichalcum: 7, adamantite: 8, crystal: 9 },
};

// Base item type -> material ladder key. Cap/robe/leggings are cloth (worn by
// all classes); helm/armor/greaves are plate (martial classes only).
const MATERIAL_LADDER_BY_TYPE = {
  rod: 'weapon',
  dagger: 'weapon',
  staff: 'weapon',
  harp: 'weapon',
  katana: 'weapon',
  sword: 'weapon',
  bow: 'weapon',
  spear: 'weapon',
  shield: 'shield',
  cap: 'cloth',
  robe: 'cloth',
  leggings: 'cloth',
  helm: 'plate',
  armor: 'plate',
  greaves: 'plate',
};

// Rarity tiers. Stub: every item is normal until epic/legendary detection
// is implemented.
const RARITY_TIERS = { normal: 0 };

// Returns the rarity key for an item name.
// TODO: detect epic/legendary weapons here (vault has no epic/legendary names yet).
function rarityOf(name) {
  return 'normal';
}


