export const KEYCHAIN_CATALOG = {
  "kathor-clock": { name: "The Rohtak Clock", price: 69, category: "keychain" },
  pda: { name: "PDA Tree", price: 69, category: "keychain" },
  "submit-mode": { name: "Spiderman", price: 69, category: "keychain" },
  "clock-it": { name: "Clock It", price: 69, category: "keychain" },
  "coke-paglu": { name: "Diet Coke Paglu", price: 69, category: "keychain" },
  cooks: { name: "Cooked", price: 69, category: "keychain" },
  "proxy-pass": { name: "Claudey Proxy Mat Laga", price: 69, category: "keychain" },
  baddie: { name: "The Baddie Club", price: 69, category: "keychain" },
  "kathor-land": { name: "Kathor Land", price: 69, category: "keychain" },
  nonchalant: { name: "Non Chalant", price: 69, category: "keychain" },
  "two-friends": { name: "Couple Design", price: 99, category: "keychain" },
  "campus-cat-nap": { name: "CAT Whore", price: 69, category: "keychain" },
  "clinger-cat-club": { name: "Gingerrrrr", price: 69, category: "keychain" },
  "same-old-day": { name: "CAT checklist", price: 69, category: "keychain" }
};

export const PRE_MADE_PACK_ENTRIES = [
  [
    "stk-pre-made-packs-32-20261214-001630-0000",
    "32_20261214_001630_0000 Pack",
    99
  ],
  [
    "stk-pre-made-packs-33-20261214-001630-0001",
    "33_20261214_001630_0001 Pack",
    99
  ],
  [
    "stk-pre-made-packs-34-20261214-001630-0002",
    "34_20261214_001630_0002 Pack",
    99
  ],
  [
    "stk-pre-made-packs-37-20261214-001630-0005",
    "37_20261214_001630_0005 Pack",
    99
  ],
  [
    "stk-pre-made-packs-38-20261214-001630-0006",
    "38_20261214_001630_0006 Pack",
    99
  ],
  [
    "stk-pre-made-packs-39-20261214-001630-0007",
    "39_20261214_001630_0007 Pack",
    99
  ],
  [
    "stk-pre-made-packs-40-20261214-001630-0008",
    "40_20261214_001630_0008 Pack",
    99
  ],
  [
    "stk-pre-made-packs-41-20261214-001630-0009",
    "41_20261214_001630_0009 Pack",
    99
  ],
  [
    "stk-pre-made-packs-anime",
    "Anime Pack",
    69
  ],
  [
    "stk-pre-made-packs-baddie-pack",
    "Baddie Pack",
    99
  ],
  [
    "stk-pre-made-packs-brands",
    "bRands Pack",
    99
  ],
  [
    "stk-pre-made-packs-cartoon",
    "Cartoon Pack",
    69
  ],
  [
    "stk-pre-made-packs-featured",
    "featured Pack",
    69
  ],
  [
    "stk-pre-made-packs-friends",
    "Friends Pack",
    99
  ],
  [
    "stk-pre-made-packs-girly-pack",
    "Girly Pack",
    99
  ],
  [
    "stk-pre-made-packs-girly-pop",
    "girly pop Pack",
    69
  ],
  [
    "stk-pre-made-packs-sticker-20261214-002333-0000",
    "Sticker_20261214_002333_0000 Pack",
    99
  ],
  [
    "stk-pre-made-packs-superheroes",
    "Superheroes Pack",
    69
  ],
  [
    "stk-pre-made-packs-we-bare-bares",
    "We Bare Bares Pack",
    99
  ]
];

export const PRE_MADE_PACK_CATALOG = Object.fromEntries(
  PRE_MADE_PACK_ENTRIES.map(([id, name, price]) => [id, { name, price, category: "sticker-pack" }])
);

export const STICKER_PRICE_TIERS = [
  { min: 1, max: 4, price: 15 },
  { min: 5, max: 6, price: 14 },
  { min: 7, max: 8, price: 13 },
  { min: 9, max: 10, price: 12 },
  { min: 11, max: 12, price: 11 },
  { min: 13, max: Infinity, price: 10 }
];

export function stickerUnitPrice(count) {
  const qty = Number(count);
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  const tier = STICKER_PRICE_TIERS.find((entry) => qty >= entry.min && qty <= entry.max);
  return tier ? tier.price : STICKER_PRICE_TIERS[STICKER_PRICE_TIERS.length - 1].price;
}

export const STICKER_ENTRIES = [
  [
    "stk-anime-brother",
    "Brother",
    15
  ],
  [
    "stk-anime-daaaaamn",
    "Daaaaamn",
    15
  ],
  [
    "stk-anime-go-die",
    "Go Die",
    15
  ],
  [
    "stk-anime-gojo",
    "GOJO",
    15
  ],
  [
    "stk-anime-kid-goku",
    "Kid Goku",
    15
  ],
  [
    "stk-anime-l",
    "L",
    15
  ],
  [
    "stk-anime-luffy-gear-5",
    "Luffy Gear 5",
    15
  ],
  [
    "stk-anime-naruto",
    "Naruto",
    15
  ],
  [
    "stk-anime-omni-man",
    "Omni-Man",
    15
  ],
  [
    "stk-anime-pochita",
    "Pochita",
    15
  ],
  [
    "stk-anime-saitama-ok",
    "saitama-OK",
    15
  ],
  [
    "stk-brands-aaj-tak",
    "Aaj Tak",
    15
  ],
  [
    "stk-brands-bad-bull",
    "Bad Bull",
    15
  ],
  [
    "stk-brands-dead-inside",
    "Dead Inside",
    15
  ],
  [
    "stk-brands-fart",
    "Fart",
    15
  ],
  [
    "stk-brands-fedup",
    "FedUp",
    15
  ],
  [
    "stk-brands-fuck-u",
    "Fuck u",
    15
  ],
  [
    "stk-brands-github",
    "GitHub",
    15
  ],
  [
    "stk-brands-godgpt",
    "GodGPT",
    15
  ],
  [
    "stk-brands-hotmilfs",
    "HotMilfs",
    15
  ],
  [
    "stk-brands-i-m-fuckin-it",
    "I'm Fuckin It",
    15
  ],
  [
    "stk-brands-just-putitin",
    "Just Putitin",
    15
  ],
  [
    "stk-brands-locked-in",
    "Locked In",
    15
  ],
  [
    "stk-brands-only-gains",
    "Only Gains",
    15
  ],
  [
    "stk-brands-plsstop",
    "PlsStop",
    15
  ],
  [
    "stk-brands-tired",
    "Tired",
    15
  ],
  [
    "stk-cartoons-3-bears",
    "3 Bears",
    15
  ],
  [
    "stk-cartoons-acha",
    "Acha ****?",
    15
  ],
  [
    "stk-cartoons-angrychan",
    "AngryChan",
    15
  ],
  [
    "stk-cartoons-bob-the-bitch",
    "Bob The Bitch",
    15
  ],
  [
    "stk-cartoons-bubbledup",
    "BubbledUp",
    15
  ],
  [
    "stk-cartoons-burger-bear",
    "Burger Bear",
    15
  ],
  [
    "stk-cartoons-burger-buns",
    "Burger Buns?",
    15
  ],
  [
    "stk-cartoons-chari-hazard",
    "Chari-Hazard",
    15
  ],
  [
    "stk-cartoons-crychu",
    "Crychu",
    15
  ],
  [
    "stk-cartoons-dr-j",
    "Dr. J",
    15
  ],
  [
    "stk-cartoons-foodiebear",
    "FoodieBear",
    15
  ],
  [
    "stk-cartoons-freaktu",
    "Freaktu",
    15
  ],
  [
    "stk-cartoons-fuck",
    "Fuck",
    15
  ],
  [
    "stk-cartoons-holdmeback",
    "HoldMeBack",
    15
  ],
  [
    "stk-cartoons-killer-bear",
    "Killer Bear",
    15
  ],
  [
    "stk-cartoons-mawnkay",
    "Mawnkay",
    15
  ],
  [
    "stk-cartoons-misaengry",
    "Misaengry",
    15
  ],
  [
    "stk-cartoons-nangry",
    "Nangry",
    15
  ],
  [
    "stk-cartoons-pat-rick-real",
    "Pat(rick)real",
    15
  ],
  [
    "stk-cartoons-pikacute",
    "PikaCute",
    15
  ],
  [
    "stk-cartoons-puffed-out",
    "Puffed Out",
    15
  ],
  [
    "stk-cartoons-real-rick",
    "Real Rick",
    15
  ],
  [
    "stk-cartoons-saiduck",
    "Saiduck",
    15
  ],
  [
    "stk-cartoons-shychan",
    "ShyChan",
    15
  ],
  [
    "stk-cartoons-sir-shrek",
    "Sir Shrek",
    15
  ],
  [
    "stk-cartoons-sleeping-bear",
    "Sleeping Bear",
    15
  ],
  [
    "stk-cartoons-sleepychan",
    "SleepyChan",
    15
  ],
  [
    "stk-cartoons-squirtle",
    "SQUIRTle",
    15
  ],
  [
    "stk-cartoons-teen-titans-go",
    "Teen Titans Go!",
    15
  ],
  [
    "stk-cartoons-unproducktive",
    "Unproducktive",
    15
  ],
  [
    "stk-cartoons-we-bare-bears",
    "We Bare Bears",
    15
  ],
  [
    "stk-featured-11-11",
    "11:11",
    15
  ],
  [
    "stk-featured-ad-hd",
    "AD HD",
    15
  ],
  [
    "stk-featured-alag-pandey",
    "Alag Pandey",
    15
  ],
  [
    "stk-featured-alexander",
    "Alexander",
    15
  ],
  [
    "stk-featured-aukat",
    "Aukat",
    15
  ],
  [
    "stk-featured-i-need-more-space",
    "I Need More Space",
    15
  ],
  [
    "stk-featured-i-saw-that",
    "I saw that",
    15
  ],
  [
    "stk-featured-it-izz-what-it-izz",
    "It izz what it izz",
    15
  ],
  [
    "stk-featured-mission-passed",
    "Mission Passed",
    15
  ],
  [
    "stk-featured-na-i-m-good",
    "Na I'm Good",
    15
  ],
  [
    "stk-featured-no-internet",
    "No Internet",
    15
  ],
  [
    "stk-featured-protein-sheikh",
    "Protein Sheikh",
    15
  ],
  [
    "stk-featured-see-ef-ay",
    "See Ef Ay",
    15
  ],
  [
    "stk-featured-skulltimate",
    "Skulltimate",
    15
  ],
  [
    "stk-featured-wanted",
    "Wanted",
    15
  ],
  [
    "stk-featured-warning",
    "Warning",
    15
  ],
  [
    "stk-featured-weirdly-free",
    "Weirdly Free",
    15
  ],
  [
    "stk-girlie-pop-bow",
    "Bow",
    15
  ],
  [
    "stk-girlie-pop-butterfly",
    "Butterfly",
    15
  ],
  [
    "stk-girlie-pop-cute-but-psycho",
    "Cute but Psycho",
    15
  ],
  [
    "stk-girlie-pop-diva",
    "Diva",
    15
  ],
  [
    "stk-girlie-pop-fuckterus",
    "Fuckterus",
    15
  ],
  [
    "stk-girlie-pop-girlstar",
    "GirlStar",
    15
  ],
  [
    "stk-girlie-pop-kaleshi-aurat",
    "Kaleshi Aurat",
    15
  ],
  [
    "stk-girlie-pop-main-character",
    "Main Character",
    15
  ],
  [
    "stk-girlie-pop-oooh-la-la",
    "Oooh La La!",
    15
  ],
  [
    "stk-girlie-pop-too-pretty",
    "Too pretty",
    15
  ],
  [
    "stk-music-ac-dc",
    "AC DC",
    15
  ],
  [
    "stk-music-arijit-singh",
    "Arijit Singh",
    15
  ],
  [
    "stk-music-closer",
    "Closer",
    15
  ],
  [
    "stk-music-creep",
    "Creep",
    15
  ],
  [
    "stk-music-eminem",
    "Eminem",
    15
  ],
  [
    "stk-music-husn",
    "Husn",
    15
  ],
  [
    "stk-music-mitski",
    "Mitski",
    15
  ],
  [
    "stk-music-mj",
    "MJ",
    15
  ],
  [
    "stk-music-mr-kavi",
    "Mr. Kavi",
    15
  ],
  [
    "stk-music-night-changes",
    "Night Changes",
    15
  ],
  [
    "stk-music-nirvana",
    "Nirvana",
    15
  ],
  [
    "stk-music-pink-flyod",
    "Pink Flyod",
    15
  ],
  [
    "stk-music-radiohead",
    "Radiohead",
    15
  ],
  [
    "stk-music-seedhe-maut",
    "Seedhe Maut",
    15
  ],
  [
    "stk-music-taylor-swift",
    "Taylor Swift",
    15
  ],
  [
    "stk-music-the-beetles",
    "The Beetles",
    15
  ],
  [
    "stk-music-tupac",
    "Tupac",
    15
  ],
  [
    "stk-music-weeknd",
    "Weeknd",
    15
  ],
  [
    "stk-superheroes-bathman",
    "Bathman",
    15
  ],
  [
    "stk-superheroes-batman",
    "Batman",
    15
  ],
  [
    "stk-superheroes-danger-man",
    "Danger Man",
    15
  ],
  [
    "stk-superheroes-deadpool",
    "Deadpool",
    15
  ],
  [
    "stk-superheroes-dr-doom",
    "Dr. Doom",
    15
  ],
  [
    "stk-superheroes-effer",
    "Effer",
    15
  ],
  [
    "stk-superheroes-glorious-purpose",
    "Glorious Purpose",
    15
  ],
  [
    "stk-superheroes-iron-man",
    "Iron Man",
    15
  ],
  [
    "stk-superheroes-peter-larper",
    "Peter larper",
    15
  ],
  [
    "stk-superheroes-say-cheese",
    "Say Cheese",
    15
  ],
  [
    "stk-superheroes-slider-man",
    "Slider Man",
    15
  ],
  [
    "stk-superheroes-spiderman",
    "Spiderman",
    15
  ],
  [
    "stk-superheroes-spiderman-emblem",
    "Spiderman Emblem",
    15
  ],
  [
    "stk-superheroes-spidey",
    "Spidey",
    15
  ],
  [
    "stk-superheroes-thanos",
    "Thanos",
    15
  ],
  [
    "stk-superheroes-you-him-or-me",
    "You Him or Me",
    15
  ],
  [
    "stk-tv-shows-movies-american-psycho",
    "American Psycho",
    15
  ],
  [
    "stk-tv-shows-movies-central-perk",
    "Central Perk",
    15
  ],
  [
    "stk-tv-shows-movies-feminist",
    "Feminist",
    15
  ],
  [
    "stk-tv-shows-movies-godfather",
    "Godfather",
    15
  ],
  [
    "stk-tv-shows-movies-i-wish-i-could",
    "I wish I could",
    15
  ],
  [
    "stk-tv-shows-movies-i-ll-be-there-for-you",
    "I'll be There for You",
    15
  ],
  [
    "stk-tv-shows-movies-i-m-fine",
    "I'm Fine",
    15
  ],
  [
    "stk-tv-shows-movies-it-s-lupus",
    "It's Lupus",
    15
  ],
  [
    "stk-tv-shows-movies-jay-gatsby",
    "Jay Gatsby",
    15
  ],
  [
    "stk-tv-shows-movies-jon-snow",
    "Jon Snow",
    15
  ],
  [
    "stk-tv-shows-movies-my-eyes",
    "My Eyes",
    15
  ],
  [
    "stk-tv-shows-movies-no-uterus-no-opinion",
    "No Uterus No Opinion",
    15
  ],
  [
    "stk-tv-shows-movies-rachael",
    "Rachael",
    15
  ],
  [
    "stk-tv-shows-movies-real-world-sucks",
    "Real World Sucks",
    15
  ],
  [
    "stk-tv-shows-movies-ross",
    "Ross",
    15
  ],
  [
    "stk-tv-shows-movies-schrodinger-s-sticker",
    "Schrodinger's Sticker",
    15
  ],
  [
    "stk-tv-shows-movies-sissyphus",
    "Sissyphus",
    15
  ],
  [
    "stk-tv-shows-movies-smokin-durden",
    "Smokin' Durden",
    15
  ],
  [
    "stk-tv-shows-movies-the-danger",
    "The Danger",
    15
  ],
  [
    "stk-tv-shows-movies-the-hound",
    "The Hound",
    15
  ],
  [
    "stk-tv-shows-movies-the-joker",
    "The Joker",
    15
  ],
  [
    "stk-tv-shows-movies-tommy-shelby",
    "Tommy Shelby",
    15
  ],
  [
    "stk-tv-shows-movies-valar-morghulis",
    "Valar Morghulis",
    15
  ],
  [
    "stk-tv-shows-movies-wick-ed",
    "Wick-ed",
    15
  ],
  [
    "stk-tv-shows-movies-win-or-die",
    "Win or Die",
    15
  ]
];

export const STICKER_CATALOG = Object.fromEntries(
  STICKER_ENTRIES.map(([id, name, price]) => [id, { name: `${name} Sticker`, price, category: "sticker" }])
);

export const FEATURED_PACK_ENTRIES = [];

export const FEATURED_PACK_DESIGNS = Object.fromEntries(
  FEATURED_PACK_ENTRIES.map(([id, , , designs]) => [id, designs])
);

export const FEATURED_PACK_CATALOG = Object.fromEntries(
  FEATURED_PACK_ENTRIES.map(([id, name, price]) => [id, { name, price, category: "sticker-pack" }])
);

export const CUSTOM_STICKER_CATALOG = {
  "custom-sticker-2x2": { name: "Custom Sticker 2 × 2 in", price: 19, category: "custom-sticker" },
  "custom-sticker-3x3": { name: "Custom Sticker 3 × 3 in", price: 29, category: "custom-sticker" },
  "custom-sticker-4x4": { name: "Custom Sticker 4 × 4 in", price: 39, category: "custom-sticker" },
  "custom-sticker-5x5": { name: "Custom Sticker 5 × 5 in", price: 59, category: "custom-sticker" }
};

export const CATALOG = {
  ...KEYCHAIN_CATALOG,
  ...STICKER_CATALOG,
  ...PRE_MADE_PACK_CATALOG,
  ...FEATURED_PACK_CATALOG,
  ...CUSTOM_STICKER_CATALOG
};
