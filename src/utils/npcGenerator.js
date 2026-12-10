// Random NPC generator. Jobs determine stats flavor and — for vendors —
// the wares they stock (and can share with players as a shop).

const FIRST_NAMES = [
  'Mira', 'Borin', 'Sera', 'Thaddeus', 'Odessa', 'Gareth', 'Lysa', 'Corbin',
  'Petra', 'Alvin', 'Maren', 'Tobias', 'Ilsa', 'Hendrik', 'Freya', 'Otto',
  'Cassia', 'Roland', 'Wren', 'Edmund', 'Naomi', 'Felix', 'Greta', 'Silas',
  'Harmon', 'Beatrix', 'Colm', 'Astrid', 'Victor', 'Maeve',
];
const LAST_NAMES = [
  'Thornwhistle', 'Ironhand', 'Barlow', 'Merrow', 'Copperfield', 'Halloway',
  'Bramble', 'Stonebrook', 'Fenn', 'Gildersleeve', 'Hart', 'Millbrook',
  'Ashworth', 'Tumblewick', 'Rooker', 'Winterbourne', 'Paddock', 'Marsh',
];
const EPITHETS = [
  'the Bold', 'One-Eye', 'the Younger', 'Silver-Tongue', 'the Quiet', 'Granite-Jaw',
  'the Lucky', 'Three-Fingers', 'the Patient', 'Ashpaw', 'the Widow-Maker (retired)',
];
const RACES = ['Human', 'Human', 'Human', 'Elf', 'Half-Elf', 'Dwarf', 'Halfling', 'Tiefling', 'Dragonborn', 'Gnome', 'Half-Orc'];
const PERSONALITIES = [
  'Friendly and chatty — talks to everyone',
  'Gruff and suspicious of strangers',
  'Cheerful to the point of annoyance',
  'Quiet, thoughtful, and watches everything',
  'Boastful storyteller with (mostly) true tales',
  'Nervous — glances at exits constantly',
  'Dry humor; impossible to fluster',
  'Stern but fair; values honesty',
  'Curious about the party and asks too many questions',
  'World-weary; has seen too much',
  'Overly polite, always bowing slightly',
  'Blunt and to the point',
];
const APPEARANCES = [
  'missing a front tooth',
  'always smells faintly of lavender',
  'has a scar through one eyebrow',
  'wears gloves at all times',
  'taller than average, stoops to fit through doors',
  'hands permanently stained with dye',
  'speaks in a soft, carrying voice',
  'has mismatched eyes',
  'constantly humming an old tune',
  'missing the tip of one ear',
];

// wares: [item name, price in gold, base stock]
export const NPC_JOBS = {
  Blacksmith: {
    vendor: true, hp: 26, ac: 14,
    wares: [
      ['Longsword', 15, 3], ['Shortsword', 10, 4], ['Dagger', 2, 8], ['Warhammer', 15, 2],
      ['Chain Mail', 75, 1], ['Shield', 10, 3], ['Horseshoes (set)', 4, 6],
      ['Iron Pot', 2, 5], ['Crowbar', 2, 4], ['Smith\'s Tools', 20, 1],
    ],
  },
  Herbalist: {
    vendor: true, hp: 18, ac: 12,
    wares: [
      ['Potion of Healing', 50, 2], ['Antivenom', 40, 1], ['Herb Bundle (assorted)', 5, 8],
      ['Goodberry Pie', 3, 4], ['Salve of Soothing', 10, 3], ['Poultice', 8, 5],
    ],
  },
  Innkeeper: {
    vendor: true, hp: 22, ac: 12,
    wares: [
      ['Ale (tankard)', 1, 30], ['Fine Wine (bottle)', 10, 6], ['Hearty Stew', 1, 12],
      ['Room for the Night', 5, 8], ['Baked Pie', 1, 6], ['Stable & Feed', 2, 10],
    ],
  },
  Alchemist: {
    vendor: true, hp: 20, ac: 13,
    wares: [
      ['Acid Vial', 25, 3], ['Alchemist\'s Fire', 50, 2], ['Potion of Healing', 50, 2],
      ['Tanglefoot Bag', 15, 2], ['Powdered Glass (component)', 10, 4], ['Explosive Beads', 30, 2],
    ],
  },
  'General Merchant': {
    vendor: true, hp: 22, ac: 13,
    wares: [
      ['Hempen Rope (50 ft)', 1, 10], ['Torches (x5)', 1, 8], ['Rations (5 days)', 2, 10],
      ['Waterskin', 1, 6], ['Backpack', 2, 5], ['Bedroll', 1, 5], ['Lantern Oil (flask)', 1, 8],
      ['Candle x10', 1, 12], ['Chalk x10', 1, 10], ['Iron Rations Tin', 3, 4],
    ],
  },
  Stablehand: {
    vendor: true, hp: 20, ac: 12,
    wares: [
      ['Riding Horse', 75, 1], ['Saddle', 15, 2], ['Horse Feed (day)', 1, 12],
      ['Horseshoes (set)', 4, 4], ['Bridle & Reins', 2, 4],
    ],
  },
  Jeweler: {
    vendor: true, hp: 18, ac: 12,
    wares: [
      ['Garnet', 100, 2], ['Moonstone', 50, 3], ['Silver Locket', 25, 2],
      ['Gold Ring (plain)', 30, 4], ['Pearl (5)', 20, 5], ['Signet Ring', 45, 1],
    ],
  },
  'Guard Captain': {
    vendor: false, hp: 45, ac: 16,
    wares: [
      ['Longsword', 15, 2], ['Chain Mail', 75, 1], ['Shield', 10, 2], ['Healing Potion', 50, 1],
    ],
  },
  Priest: {
    vendor: true, hp: 24, ac: 14,
    wares: [
      ['Holy Water (flask)', 25, 3], ['Healing Potion', 50, 1], ['Blessing (one-time rite)', 10, 5],
      ['Silvered Holy Symbol', 25, 2], ['Incense & Oils', 5, 6],
    ],
  },
  Sailor: {
    vendor: false, hp: 20, ac: 12, wares: [],
  },
  Beggar: {
    vendor: false, hp: 10, ac: 11, wares: [],
  },
  Noble: {
    vendor: false, hp: 18, ac: 13, wares: [],
  },
  Farmer: {
    vendor: true, hp: 18, ac: 12,
    wares: [
      ['Fresh Eggs (dozen)', 1, 6], ['Wheel of Cheese', 3, 4], ['Sausage Link', 1, 10],
      ['Apple (each)', 1, 20], ['Milk (bottle)', 1, 6],
    ],
  },
  Hermit: {
    vendor: false, hp: 16, ac: 12, wares: [],
  },
  'Fence (goods broker)': {
    vendor: true, hp: 20, ac: 14,
    wares: [
      ['Thieves\' Tools', 25, 2], ['Chalk & Charcoal', 1, 8], ['Disguise Kit', 25, 1],
      ['Rope (silk, 50 ft)', 10, 2], ['Caltrops (bag)', 5, 3], ['No questions asked', 15, 99],
    ],
  },
};

export const NPC_JOB_NAMES = Object.keys(NPC_JOBS);

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function generateNPC(job) {
  const rng = Math.random;
  const jobName = job && NPC_JOBS[job] ? job : pick(rng, NPC_JOB_NAMES);
  const def = NPC_JOBS[jobName];
  const name = rng() > 0.65
    ? `${pick(rng, FIRST_NAMES)} ${pick(rng, EPITHETS)}`
    : `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`;

  let wares = null;
  if (def.vendor && def.wares && def.wares.length > 0) {
    // Stock a random subset (60–100% of the catalogue), each with jittered qty.
    wares = def.wares
      .filter(() => rng() > 0.25)
      .map(([itemName, price, stock]) => ({
        name: itemName,
        price,
        qty: Math.max(1, Math.round(stock * (0.5 + rng() * 0.8))),
      }));
    if (wares.length === 0) {
      const [itemName, price, stock] = def.wares[0];
      wares = [{ name: itemName, price, qty: stock }];
    }
  }

  return {
    id: (crypto.randomUUID ? crypto.randomUUID() : `npc-${Date.now()}-${Math.floor(rng() * 1e9)}`),
    name,
    race: pick(rng, RACES),
    job: jobName,
    personality: pick(rng, PERSONALITIES),
    appearance: pick(rng, APPEARANCES),
    hp: def.hp,
    maxHp: def.hp,
    ac: def.ac,
    wares,
  };
}
