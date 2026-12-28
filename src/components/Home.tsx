import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clover,
  ListChecks,
  Puzzle,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import DexModes from "../services/DexModes";
import { homeFaq } from "../services/home-faq";
import PokemonService from "../services/pokemon";
import Header from "./Header";
import styles from "./Home.module.css";

interface NavItem {
  path: "/dex" | "/shiny" | "/lucky" | "/unown" | "/shadow";
  mode: string;
  title: string;
  description: string;
  icon: LucideIcon;
  sprite: string;
}

interface ChecklistProgress {
  caught: number;
  total: number;
}

const navigationItems: NavItem[] = [
  {
    path: "/dex",
    mode: DexModes.DEX,
    title: "Pokédex",
    description: "Collect every species released in Pokémon GO.",
    icon: BookOpen,
    sprite: "/images/sprites/25.png",
  },
  {
    path: "/shiny",
    mode: DexModes.SHINY,
    title: "ShinyDex",
    description: "Keep track of all the available shiny Pokémon.",
    icon: Sparkles,
    sprite: "/images/shiny-sprites/130.png",
  },
  {
    path: "/lucky",
    mode: DexModes.LUCKY,
    title: "LuckyDex",
    description: "See which lucky Pokémon you still need from trades.",
    icon: Clover,
    sprite: "/images/sprites/448.png",
  },
  {
    path: "/unown",
    mode: DexModes.UNOWN,
    title: "UnownDex",
    description: "Find all 28 letters and symbols of Unown.",
    icon: Puzzle,
    sprite: "/images/sprites/201-a.png",
  },
  {
    path: "/shadow",
    mode: DexModes.SHADOW,
    title: "ShadowDex",
    description: "Track the Shadow Pokémon you’ve rescued.",
    icon: Zap,
    sprite: "/images/sprites/94.png",
  },
];

const demoPokemon = [
  { id: 1, name: "Bulbasaur" },
  { id: 4, name: "Charmander" },
  { id: 7, name: "Squirtle" },
  { id: 25, name: "Pikachu" },
  { id: 133, name: "Eevee" },
  { id: 147, name: "Dratini" },
];

function ChecklistPreview() {
  const [caughtIds, setCaughtIds] = useState([1, 4, 25, 133]);

  function togglePokemon(id: number) {
    setCaughtIds((previous) =>
      previous.includes(id)
        ? previous.filter((caughtId) => caughtId !== id)
        : [...previous, id],
    );
  }

  return (
    <div className={styles.previewArea}>
      <div className={styles.preview}>
        <div className={styles.previewHeader}>
          <div className={styles.previewHeading}>
            <span className={styles.previewIcon}>
              <ListChecks size={21} aria-hidden="true" />
            </span>
            <div>
              <h2>Try a checklist</h2>
              <p>Tap a Pokémon to check it off.</p>
            </div>
          </div>
          <span className={styles.demoLabel}>Demo</span>
        </div>
        <div className={styles.previewProgress}>
          <span aria-live="polite">
            <strong>{caughtIds.length}</strong> / {demoPokemon.length} collected
          </span>
          <progress
            aria-label="Demo collection progress"
            value={caughtIds.length}
            max={demoPokemon.length}
          />
        </div>
        <div className={styles.previewGrid}>
          {demoPokemon.map((pokemon) => {
            const caught = caughtIds.includes(pokemon.id);
            return (
              <button
                type="button"
                key={pokemon.id}
                className={`${styles.previewTile} ${caught ? styles.previewTileChecked : ""}`}
                aria-pressed={caught}
                onClick={() => togglePokemon(pokemon.id)}
              >
                <span className={styles.previewCheck} aria-hidden="true">
                  {caught && <Check size={12} strokeWidth={3} />}
                </span>
                <img
                  src={`/images/sprites/${pokemon.id}.png`}
                  alt=""
                  width={96}
                  height={96}
                />
                <span>{pokemon.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [isProgressReady, setIsProgressReady] = useState(false);
  const [progress, setProgress] = useState<Record<string, ChecklistProgress>>(() => {
    const service = new PokemonService();
    return Object.fromEntries(navigationItems.map((item) => [item.mode, {
      caught: 0,
      total: service.getMons(item.mode, []).length,
    }]));
  });

  useEffect(() => {
    const service = new PokemonService();
    const savedProgress: Record<string, ChecklistProgress> = {};
    for (const item of navigationItems) {
      try {
        const mons = service.getMons(item.mode);
        savedProgress[item.mode] = {
          caught: mons.filter((mon) => mon.owned).length,
          total: mons.length,
        };
      } catch {
        // The checklist links remain accessible if browser storage is unavailable.
      }
    }
    setProgress((previous) => ({ ...previous, ...savedProgress }));
    setIsProgressReady(true);
  }, []);

  return (
    <div className={styles.homeContainer}>
      <Header />

      <main>
        <section className={styles.heroSection} aria-labelledby="home-title">
          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <h1 id="home-title">
                Free checklists <span>for Pokémon GO</span>
              </h1>
              <p className={styles.heroDescription}>
                Simple, up-to-date checklists to track what you’ve caught and see
                which Pokémon you’re still missing.
              </p>
              <div className={styles.heroActions}>
                <Link to="/dex" className={styles.primaryAction}>
                  Get started <ArrowRight size={20} aria-hidden="true" />
                </Link>
                <a href="#checklists" className={styles.secondaryAction}>
                  Explore checklists <ChevronRight size={18} aria-hidden="true" />
                </a>
              </div>
              <p className={styles.heroNote}>
                <ShieldCheck size={18} aria-hidden="true" /> No account needed.
              </p>
            </div>
            <ChecklistPreview />
          </div>
        </section>

        <section id="checklists" className={styles.checklists} aria-labelledby="checklists-heading">
          <div className={styles.sectionHeading}>
            <h2 id="checklists-heading">Choose your checklist</h2>
            <p>Five ways to track your collection. Pick one to see your progress and start checking off Pokémon.</p>
          </div>
          <div className={styles.navigationGrid}>
            {navigationItems.map((item) => {
              const stats = progress[item.mode];
              return (
                <Link
                  key={item.mode}
                  to={item.path}
                  className={styles.navigationCard}
                  data-checklist={item.mode}
                >
                  <div className={styles.cardArtwork}>
                    <div className={styles.cardIcon}>
                      <item.icon size={22} aria-hidden="true" />
                    </div>
                    <img src={item.sprite} alt="" width={96} height={96} />
                  </div>
                  <div className={styles.cardContent}>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <div className={styles.cardFooter}>
                      {stats && (
                        <>
                          <progress
                            aria-label={`${item.title} progress`}
                            value={stats.caught}
                            max={stats.total}
                            hidden={!isProgressReady}
                          />
                          <span className={styles.cardCount} hidden={!isProgressReady}>
                            <strong>{stats.caught}</strong> / {stats.total} collected
                          </span>
                        </>
                      )}
                      <span className={styles.cardArrow}>
                        Open
                        <ArrowRight size={16} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          <div className={styles.storageNote}>
            <ShieldCheck size={24} aria-hidden="true" />
            <div>
              <h3>Your progress is saved on this device.</h3>
              <p>Use Settings in any checklist to export a backup or import your collection on another device.</p>
            </div>
          </div>

          <section id="faq" className={styles.faq} aria-labelledby="faq-heading">
            <div className={styles.sectionHeading}>
              <h2 id="faq-heading">Frequently asked questions</h2>
            </div>
            <div className={styles.faqList}>
              {homeFaq.map(({ id, question, answer }) => (
                <details id={id} className={styles.faqItem} key={id}>
                  <summary>
                    {question}
                    <ChevronDown size={18} aria-hidden="true" />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
