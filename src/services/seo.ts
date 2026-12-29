import DexModes from "./DexModes";
import { homeFaq } from "./home-faq";
import PokemonService from "./pokemon";
import { checklistDataLicense, checklistDataUrl, pokemonDataSourceUrl, projectCreator, siteUrl, unownDataSourceUrl } from "./site";
import type { ContentDates } from "./site";

declare const __CONTENT_DATES__: ContentDates;

const { id: creatorId, ...creatorDetails } = projectCreator;
const creatorPerson = {
  "@type": "Person",
  "@id": creatorId,
  ...creatorDetails,
};
const creatorReference = { "@id": creatorId };

function getContentDates(): ContentDates {
  return typeof __CONTENT_DATES__ === "undefined"
    ? { pages: {} }
    : __CONTENT_DATES__;
}

function getDataSource(dates: ContentDates, mode?: string) {
  const unown = mode === DexModes.UNOWN;
  return {
    "@type": "Dataset",
    name: unown ? "GOChecklists Unown form data" : "GOChecklists Pokémon GO availability data",
    description: unown
      ? "The Unown forms tracked by GOChecklists."
      : "Pokémon species and their release, shiny, Shadow and trade eligibility used to generate GOChecklists.",
    url: unown ? unownDataSourceUrl : pokemonDataSourceUrl,
    license: checklistDataLicense,
    dateModified: unown ? dates.unownDataModified : dates.dataModified,
    creator: creatorReference,
    maintainer: creatorReference,
    distribution: {
      "@type": "DataDownload",
      contentUrl: checklistDataUrl,
      encodingFormat: "application/json",
    },
  };
}

const siteName = "GOChecklists";
const homeTitle = "GOChecklists – Free Checklists for Pokémon GO";
const homeDescription =
  "Track your Pokémon GO collection with free Pokédex, shiny, lucky and Shadow Pokémon checklists. No account needed. Progress is saved on your device.";
const socialImage = `${siteUrl}/images/pwa/home-wide.png`;
const socialImageAlt =
  "GOChecklists homepage with an interactive Pokémon checklist demo";

export const siteMeta = [
  { title: homeTitle },
  { name: "description", content: homeDescription },
  { property: "og:site_name", content: siteName },
  { property: "og:type", content: "website" },
  { property: "og:locale", content: "en_US" },
  { property: "og:image", content: socialImage },
  { property: "og:image:type", content: "image/png" },
  { property: "og:image:width", content: "1440" },
  { property: "og:image:height", content: "1000" },
  { property: "og:image:alt", content: socialImageAlt },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:image", content: socialImage },
  { name: "twitter:image:alt", content: socialImageAlt },
];

const checklistMetadata: Record<
  string,
  { name: string; description: (total: number) => string }
> = {
  [DexModes.DEX]: {
    name: "Pokémon GO Pokédex",
    description: (total) =>
      `Track ${total} released Pokémon species, check off your catches and find missing Pokémon. Free Pokémon GO Pokédex tracker with no account needed.`,
  },
  [DexModes.SHINY]: {
    name: "Pokémon GO Shiny Checklist",
    description: (total) =>
      `Track ${total} Pokémon with released shiny variants in Pokémon GO. Check off the shinies you've caught and see what's missing. Free, no account needed.`,
  },
  [DexModes.LUCKY]: {
    name: "Pokémon GO Lucky Checklist",
    description: (total) =>
      `Track ${total} released, trade-eligible Pokémon in Pokémon GO. Mark your lucky Pokémon and see which ones you still need. Free, no account needed.`,
  },
  [DexModes.UNOWN]: {
    name: "Pokémon GO Unown Checklist & Tracker",
    description: (total) =>
      `Track all ${total} Unown forms (A–Z, ! and ?) in Pokémon GO. Check off your collection and save your progress on your device. Free, no account needed.`,
  },
  [DexModes.SHADOW]: {
    name: "Pokémon GO Shadow Checklist",
    description: (total) =>
      `Track ${total} Pokémon species with released Shadow variants in Pokémon GO. Check off your rescues and see what's missing. Free, no account needed.`,
  },
};

function getPageHead(
  url: string,
  title: string,
  description: string,
  structuredData: object,
) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
      },
    ],
  };
}

export function getHomeHead() {
  const url = `${siteUrl}/`;
  const dates = getContentDates();
  return getPageHead(url, homeTitle, homeDescription, {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        url,
        name: siteName,
        inLanguage: "en",
        publisher: creatorReference,
      },
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        url,
        name: siteName,
        description: homeDescription,
        creator: creatorReference,
        maintainer: creatorReference,
        applicationCategory: "UtilitiesApplication",
        browserRequirements:
          "Requires JavaScript for interactive collection tracking",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        featureList: Object.entries(checklistMetadata).filter(([mode]) => mode !== DexModes.UNOWN).map(([, { name }]) => name),
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: homeTitle,
        description: homeDescription,
        inLanguage: "en",
        publisher: creatorReference,
        dateModified: dates.pages["/"],
        isPartOf: { "@id": `${url}#website` },
        mainEntity: { "@id": `${url}#app` },
        isBasedOn: getDataSource(dates),
        hasPart: {
          "@type": "WebPageElement",
          "@id": `${url}#faq`,
          name: "Frequently asked questions",
          hasPart: homeFaq.map(({ id, question, answer }) => ({
            "@type": "Question",
            "@id": `${url}#${id}`,
            name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        },
      },
      creatorPerson,
    ],
  });
}

export function getChecklistHead(mode: string) {
  const mons = new PokemonService().getMons(mode, []);
  const { name, description: describe } = checklistMetadata[mode];
  const description = describe(mons.length);
  const url = `${siteUrl}/${mode}`;
  const title = `${siteName} – ${name}`;
  const dates = getContentDates();
  return getPageHead(url, title, description, {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en",
    publisher: creatorPerson,
    dateModified: dates.pages[`/${mode}`],
    isPartOf: { "@id": `${siteUrl}/#website` },
    isBasedOn: getDataSource(dates, mode),
    mainEntity: {
      "@type": "ItemList",
      name,
      numberOfItems: mons.length,
      itemListOrder: "https://schema.org/ItemListUnordered",
      itemListElement: mons.map((mon) => mon.name),
    },
  });
}
