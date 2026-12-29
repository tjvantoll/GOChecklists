export interface PokemonForm {
  id: string;
  name: string;
  sprite: string;
  shinyAvailable: boolean;
  luckyEligible: boolean;
  shadowAvailable: boolean;
  shinySprite?: string;
}

type FormOptions = Partial<Pick<PokemonForm, "shinyAvailable" | "luckyEligible" | "shadowAvailable" | "shinySprite">>;

export const unownLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ!?";

function form(
  id: string, name: string, sprite: string,
  { shinyAvailable = true, luckyEligible = true, shadowAvailable = false, shinySprite }: FormOptions = {},
): PokemonForm {
  return { id, name, sprite, shinyAvailable, luckyEligible, shadowAvailable, shinySprite };
}

function regional(
  id: number, home: string, region: string,
  { originalShadow = false, regionalShadow = false, regionalShiny = true }: {
    originalShadow?: boolean;
    regionalShadow?: boolean;
    regionalShiny?: boolean;
  } = {},
): PokemonForm[] {
  const label = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
  return [
    form(home, label(home), String(id), { shadowAvailable: originalShadow }),
    form(region, label(region), `${id}-${region}`, { shadowAvailable: regionalShadow, shinyAvailable: regionalShiny }),
  ];
}

function namedForms(id: number, names: string[], options: FormOptions = {}): PokemonForm[] {
  return names.map((name) => {
    const slug = name.toLowerCase().replaceAll(" ", "-");
    return form(slug, name, `${id}-${slug}`, options);
  });
}

const vivillonPatterns = [
  "Archipelago", "Continental", "Elegant", "Garden", "High Plains", "Icy Snow",
  "Jungle", "Marine", "Meadow", "Modern", "Monsoon", "Ocean", "Polar", "River",
  "Sandstorm", "Savanna", "Sun", "Tundra",
];

// Scatterbug and Spewpa carry their eventual Vivillon pattern without a distinct body sprite.
function vivillonLine(id: number): PokemonForm[] {
  return id === 666 ? namedForms(id, vivillonPatterns) : vivillonPatterns.map((name) =>
    form(name.toLowerCase().replaceAll(" ", "-"), name, String(id)),
  );
}

// GO release history, checked December 28, 2026:
// https://bulbapedia.bulbagarden.net/wiki/Form_differences_in_Pokémon_GO
// https://bulbapedia.bulbagarden.net/wiki/List_of_Shadow_Pokémon_in_Pokémon_GO
// https://www.serebii.net/pokemongo/shiny.shtml
// https://www.reddit.com/r/TheSilphRoad/comments/1y829y4/uptodate_complete_pokedex_categories_as_of_season/
// Only released, collectible forms belong here. Lucky eligibility includes permanent form
// changes and fusions of an already-lucky Pokémon. Temporary battle-only changes and
// gender differences, costumes, Mega/Primal, and Gigantamax appearances are outside this catalogue.
// Keep IDs stable: they are part of the user's saved collection and backups.
export const pokemonForms: Record<number, readonly PokemonForm[]> = {
  19: regional(19, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  20: regional(20, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  26: regional(26, "kanto", "alola"),
  27: regional(27, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  28: regional(28, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  37: regional(37, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  38: regional(38, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  50: regional(50, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  51: regional(51, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  52: [
    form("kanto", "Kanto", "52", { shadowAvailable: true }),
    form("alola", "Alola", "52-alola"),
    form("galar", "Galar", "52-galar"),
  ],
  53: regional(53, "kanto", "alola", { originalShadow: true }),
  58: regional(58, "kanto", "hisui", { originalShadow: true }),
  59: regional(59, "kanto", "hisui", { originalShadow: true }),
  74: regional(74, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  75: regional(75, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  76: regional(76, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  77: regional(77, "kanto", "galar", { originalShadow: true }),
  78: regional(78, "kanto", "galar", { originalShadow: true }),
  79: regional(79, "kanto", "galar", { originalShadow: true }),
  80: regional(80, "kanto", "galar", { originalShadow: true }),
  83: regional(83, "kanto", "galar"),
  88: regional(88, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  89: regional(89, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  100: regional(100, "kanto", "hisui", { originalShadow: true }),
  101: regional(101, "kanto", "hisui", { originalShadow: true }),
  103: regional(103, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  105: regional(105, "kanto", "alola", { originalShadow: true, regionalShadow: true }),
  110: regional(110, "kanto", "galar", { originalShadow: true, regionalShadow: true }),
  122: regional(122, "kanto", "galar"),
  128: [
    form("kanto", "Kanto", "128"),
    form("paldea-combat", "Combat Breed", "128-paldea-combat"),
    form("paldea-blaze", "Blaze Breed", "128-paldea-blaze"),
    form("paldea-aqua", "Aqua Breed", "128-paldea-aqua"),
  ],
  144: regional(144, "kanto", "galar", { originalShadow: true }),
  145: regional(145, "kanto", "galar", { originalShadow: true }),
  146: regional(146, "kanto", "galar", { originalShadow: true }),
  150: [
    form("normal", "Normal", "150", { shadowAvailable: true }),
    // Armored Mewtwo has its own base stats and moves, unlike ordinary event costumes.
    form("armored", "Armored", "150-armored", { shinyAvailable: false }),
  ],
  157: regional(157, "johto", "hisui", { originalShadow: true }),
  194: regional(194, "johto", "paldea", { originalShadow: true }),
  199: regional(199, "johto", "galar", { originalShadow: true }),
  201: Array.from(unownLetters, (name) => {
    const id = name === "?" ? "question" : name === "!" ? "exclamation" : name.toLowerCase();
    return form(id, name, name === "!" ? "201-!" : `201-${id}`,
      name === "!" ? { shinySprite: "201-exclamation" } : {});
  }),
  211: regional(211, "johto", "hisui", { originalShadow: true }),
  215: regional(215, "johto", "hisui", { originalShadow: true, regionalShadow: true }),
  222: regional(222, "johto", "galar"),
  // Shadow Zigzagoon and Linoone were released only in their Galarian forms.
  263: regional(263, "hoenn", "galar", { regionalShadow: true }),
  264: regional(264, "hoenn", "galar", { regionalShadow: true }),
  327: Array.from({ length: 9 }, (_, index) => {
    const number = index + 1;
    return form(`pattern-${number}`, number === 9 ? "Pattern 9 (Heart)" : `Pattern ${number}`, `327-pattern-${number}`);
  }),
  351: [
    form("normal", "Normal", "351"),
    ...namedForms(351, ["Sunny", "Rainy", "Snowy"]),
  ],
  386: namedForms(386, ["Normal", "Attack", "Defense", "Speed"], { luckyEligible: false }),
  412: namedForms(412, ["Plant", "Sandy", "Trash"]),
  413: namedForms(413, ["Plant", "Sandy", "Trash"]),
  421: namedForms(421, ["Overcast", "Sunshine"]),
  422: [form("west", "West Sea", "422-west"), form("east", "East Sea", "422-east")],
  423: [form("west", "West Sea", "423-west"), form("east", "East Sea", "423-east")],
  479: [
    form("normal", "Normal", "479"),
    form("wash", "Wash", "479-wash"),
    ...namedForms(479, ["Heat", "Frost", "Fan", "Mow"], { shinyAvailable: false }),
  ],
  483: [form("normal", "Normal", "483", { shadowAvailable: true }), form("origin", "Origin", "483-origin")],
  484: [form("normal", "Normal", "484", { shadowAvailable: true }), form("origin", "Origin", "484-origin")],
  487: [form("altered", "Altered", "487-altered", { shadowAvailable: true }), form("origin", "Origin", "487-origin")],
  492: namedForms(492, ["Land", "Sky"], { luckyEligible: false }),
  503: regional(503, "unova", "hisui", { originalShadow: true }),
  549: regional(549, "unova", "hisui"),
  550: [
    form("red-striped", "Red-striped", "550-red-striped"),
    form("blue-striped", "Blue-striped", "550-blue-striped"),
    form("white-striped", "White-striped", "550-white-striped"),
  ],
  554: regional(554, "unova", "galar", { originalShadow: true }),
  555: [form("unova", "Unova", "555-standard", { shadowAvailable: true }), form("galar", "Galar", "555-galar")],
  562: regional(562, "unova", "galar", { originalShadow: true }),
  570: regional(570, "unova", "hisui", { regionalShiny: false }),
  571: regional(571, "unova", "hisui", { regionalShiny: false }),
  585: namedForms(585, ["Spring", "Summer", "Autumn", "Winter"]),
  586: namedForms(586, ["Spring", "Summer", "Autumn", "Winter"]),
  618: regional(618, "unova", "galar"),
  628: regional(628, "unova", "hisui"),
  641: [form("incarnate", "Incarnate", "641-incarnate", { shadowAvailable: true }), form("therian", "Therian", "641-therian")],
  642: [form("incarnate", "Incarnate", "642-incarnate", { shadowAvailable: true }), form("therian", "Therian", "642-therian")],
  645: [form("incarnate", "Incarnate", "645-incarnate", { shadowAvailable: true }), form("therian", "Therian", "645-therian")],
  646: [form("normal", "Normal", "646"), ...namedForms(646, ["Black", "White"])],
  647: namedForms(647, ["Ordinary", "Resolute"], { luckyEligible: false }),
  649: [
    form("normal", "No Drive", "649", { luckyEligible: false }),
    ...namedForms(649, ["Shock", "Burn", "Chill", "Douse"], { luckyEligible: false }),
  ],
  664: vivillonLine(664),
  665: vivillonLine(665),
  666: vivillonLine(666),
  669: namedForms(669, ["Red", "Yellow", "Orange", "Blue", "White"]),
  670: namedForms(670, ["Red", "Yellow", "Orange", "Blue", "White"]),
  671: namedForms(671, ["Red", "Yellow", "Orange", "Blue", "White"]),
  676: namedForms(676, ["Natural", "Dandy", "Debutante", "Diamond", "Heart", "Kabuki", "La Reine", "Matron", "Pharaoh", "Star"]),
  705: regional(705, "kalos", "hisui"),
  706: regional(706, "kalos", "hisui"),
  710: [
    form("small", "Small", "710-small"), form("average", "Average", "710-average"),
    form("large", "Large", "710-large"), form("super", "Super", "710-super"),
  ],
  711: [
    form("small", "Small", "711-small"), form("average", "Average", "711-average"),
    form("large", "Large", "711-large"), form("super", "Super", "711-super"),
  ],
  713: regional(713, "kalos", "hisui"),
  718: [
    form("10", "10%", "718-10", { shinyAvailable: false, luckyEligible: false }),
    form("50", "50%", "718-50", { shinyAvailable: false, luckyEligible: false }),
    form("complete", "Complete", "718-complete", { shinyAvailable: false, luckyEligible: false }),
  ],
  720: [
    form("confined", "Confined", "720", { shinyAvailable: false, luckyEligible: false }),
    form("unbound", "Unbound", "720-unbound", { shinyAvailable: false, luckyEligible: false }),
  ],
  724: regional(724, "alola", "hisui"),
  741: [form("baile", "Baile", "741-baile"), form("pom-pom", "Pom-Pom", "741-pom-pom"), form("pau", "Pa'u", "741-pau"), form("sensu", "Sensu", "741-sensu")],
  744: [form("normal", "Regular", "744"), form("dusk", "Dusk-capable", "744-own-tempo")],
  745: namedForms(745, ["Midday", "Midnight", "Dusk"]),
  // Green, yellow, red and blue debuted in the 2026 meteor showers.
  774: namedForms(774, ["Red", "Yellow", "Green", "Blue"], { shinyAvailable: false }),
  800: [
    form("normal", "Normal", "800"),
    form("dusk-mane", "Dusk Mane", "800-dusk"),
    form("dawn-wings", "Dawn Wings", "800-dawn"),
  ],
  849: [form("amped", "Amped", "849"), form("low-key", "Low Key", "849-low-key")],
  // Authenticity marks are on the underside; both variants use the same menu artwork.
  854: [form("phony", "Phony", "854"), form("antique", "Antique", "854")],
  855: [form("phony", "Phony", "855"), form("antique", "Antique", "855")],
  888: [form("hero", "Hero", "888"), form("crowned", "Crowned Sword", "888-crowned")],
  889: [form("hero", "Hero", "889"), form("crowned", "Crowned Shield", "889-crowned")],
  892: [
    form("single-strike", "Single Strike", "892", { shinyAvailable: false }),
    form("rapid-strike", "Rapid Strike", "892-rapid-strike", { shinyAvailable: false }),
  ],
  905: [
    form("incarnate", "Incarnate", "905", { shinyAvailable: false }),
    form("therian", "Therian", "905-therian", { shinyAvailable: false }),
  ],
  925: [form("family-of-four", "Family of Four", "925"), form("family-of-three", "Family of Three", "925-family-of-three")],
  931: [
    form("green", "Green", "931", { shinyAvailable: false }),
    ...namedForms(931, ["Blue", "Yellow", "White"], { shinyAvailable: false }),
  ],
  978: [form("curly", "Curly", "978", { shinyAvailable: false }), ...namedForms(978, ["Droopy", "Stretchy"], { shinyAvailable: false })],
  982: [form("two-segment", "Two-segment", "982"), form("three-segment", "Three-segment", "982-three-segment")],
  1012: [form("counterfeit", "Counterfeit", "1012", { shinyAvailable: false }), form("artisan", "Artisan", "1012", { shinyAvailable: false })],
  1013: [form("unremarkable", "Unremarkable", "1013", { shinyAvailable: false }), form("masterpiece", "Masterpiece", "1013", { shinyAvailable: false })],
};
