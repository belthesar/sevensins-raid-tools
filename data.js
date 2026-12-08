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
const CLASSES = {
  bard: { name: 'Bard', code: 'BRD', color: 'forestgreen', bgcolor: 'white' },
  blackMage: { name: 'Black Mage', code: 'BLM', color: 'DodgerBlue', bgcolor: 'indigo'},
  chemist: { name: 'Chemist', code: 'CHE', color: 'darkgreen', bgcolor: 'goldenrod' },
  ninja: { name: 'Ninja', code: 'NIN', color: 'gray', bgcolor: 'black' },
  samurai: { name: 'Samurai', code: 'SAM', color: 'black', bgcolor: 'red' },
  dragoon: { name: 'Dragoon', code: 'DRG', color: 'DarkTurquoise', bgcolor: 'darkblue' },
  whiteMage: { name: 'White Mage', code: 'WHM', color: 'indianred', bgcolor: 'white' },
  ranger: { name: 'Ranger', code: 'RNG', color: 'gold', bgcolor: 'darkgreen' },
  knight: { name: 'Knight', code: 'KNI', color: 'silver', bgcolor: 'darkred' },
  freelancer: { name: 'Freelancer', code: 'FRL', color: 'black', bgcolor: 'white' },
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
