import React from "react";
import styles from "./Dex.module.css";

import DexModes from "../services/DexModes";
import SortModes from "../services/SortModes";
import PokemonService from "../services/pokemon";
import type { Mon, Pokemon } from "../services/pokemon";
import SettingsService from "../services/settings";

import Header from "./Header";
import Progressbar from "./Progressbar";
import Settings from "./Settings";
import Share from "./Share";

interface DexProps {
  pageMode: string;
}

export default function Dex({ pageMode }: DexProps) {
  const pokemonService = new PokemonService();
  const settingsService = new SettingsService();

  const getSortOrder = () => {
    return (
      settingsService.readSortOrder(pageMode) ||
      DexModes.getDefaultSortOrder(pageMode)
    );
  };

  const [mons, setMons] = React.useState<Mon[]>(() =>
    pokemonService.sort(pokemonService.getMons(pageMode, []), DexModes.getDefaultSortOrder(pageMode)),
  );
  const [groupedMons, setGroupedMons] = React.useState<Mon[][]>(() =>
    pokemonService.getGroupedMons(mons),
  );
  const [owned, setOwned] = React.useState(0);
  const [showSettings, setShowSettings] = React.useState(false);
  const [shareItems, setShareItems] = React.useState<Mon[] | null>(null);
  const [sortOrder, setSortOrder] = React.useState(DexModes.getDefaultSortOrder(pageMode));
  const [loadedPageMode, setLoadedPageMode] = React.useState<string | null>(null);
  const isReady = loadedPageMode === pageMode;

  React.useLayoutEffect(() => {
    // Restore browser-specific progress and sorting before painting the hydrated checklist.
    const mons = pokemonService.getMons(pageMode);
    const savedSortOrder = getSortOrder();
    const sortedMons = pokemonService.sort(mons, savedSortOrder);
    setSortOrder(savedSortOrder);
    setMons(sortedMons);
    setGroupedMons(pokemonService.getGroupedMons(sortedMons));
    setOwned(() => {
      return mons.filter((mon) => mon.owned).length;
    });
    setShareItems(null);
    setLoadedPageMode(pageMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageMode]);

  const sort = () => {
    const sortedMons = pokemonService.sort(mons, getSortOrder());
    setMons(sortedMons);
  };

  const toggleOwned = (mon: Mon) => {
    if (showSettings || shareItems !== null) {
      return;
    }

    mon.owned = !mon.owned;
    setOwned(mon.owned ? owned + 1 : owned - 1);
    setMons([...mons]);
    pokemonService.save(mons, pageMode);
    setTimeout(() => {
      sort();
    }, 100);

    // Remove focus from the clicked element to prevent scrolling
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const buildListItem = (mon: Mon) => {
    const handleKeyDown = (event: React.KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleOwned(mon);
      }
    };

    return (
      <div
        key={(mon as Pokemon).id ?? mon.name}
        className={`${styles.card} ${mon.owned ? styles.selected : ""} ${
          pageMode === DexModes.SHADOW ? styles.shadowCard : ""
        }`}
        onClick={() => toggleOwned(mon)}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-label={`${mon.owned ? "Uncheck" : "Check"} ${mon.name}`}
        aria-pressed={mon.owned}
      >
        <span>{mon.name}</span>
        <img
          className={styles.checkbox}
          src="/images/unchecked.png"
          alt="Unselect"
        />
        <img
          className={`${styles.checkbox} ${styles.checked}`}
          src="/images/checked.png"
          alt="Select"
        />
        <img className={styles.sprite} alt="" src={pokemonService.getImagePath(mon, pageMode)} />
      </div>
    );
  };

  const buildList = () => {
    return (
      <div key="flat" className={styles.monList}>
        {mons.map((mon) => buildListItem(mon))}
      </div>
    );
  };

  const buildPokedexSortedList = () => {
    return (
      <div key="grouped" className={styles.monList}>
        {groupedMons.map((group, index) => (
          <div className={styles.cardGroup} key={index}>
            {group.map((mon) => {
              return buildListItem(mon);
            })}
          </div>
        ))}
      </div>
    );
  };

  const toggleSettings = () => {
    setShowSettings(!showSettings);
  };
  const openShare = () => {
    const visibleMons = sortOrder === SortModes.ID ? groupedMons.flat() : mons;
    setShareItems(visibleMons.filter((mon) => !mon.owned));
  };
  const onSortOrderChange = (newSortOrder: string) => {
    setSortOrder(newSortOrder);
    settingsService.writeSortOrder(newSortOrder, pageMode);
    sort();
  };
  const onVisibleChange = (newVisible: boolean) => {
    setShowSettings(newVisible);
  };

  return (
    <React.Fragment>
      <div>
        <div className={styles.fixedContainer}>
          <Header
            pageMode={pageMode}
            settingsClick={toggleSettings}
            shareClick={openShare}
            shareDisabled={!isReady}
          />
          <div className={styles.progressSection} hidden={!isReady}>
            <Progressbar value={owned} max={mons.length} />
          </div>
        </div>

        <div hidden={!isReady}>
          {sortOrder === SortModes.ID ? buildPokedexSortedList() : buildList()}
        </div>
      </div>

      <Settings
        pageMode={pageMode}
        visible={showSettings}
        onVisibleChange={onVisibleChange}
        sortOrder={sortOrder}
        onSortOrderChange={onSortOrderChange}
      />
      {isReady && shareItems !== null && (
        <Share pageMode={pageMode} mons={shareItems} onClose={() => setShareItems(null)} />
      )}
    </React.Fragment>
  );
}
