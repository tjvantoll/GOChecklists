import React from "react";
import { ChevronDown } from "lucide-react";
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
import Forms from "./Forms";
import type { PokemonForm } from "../data/forms";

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
  const owned = mons.filter((mon) => mon.owned).length;
  const [showSettings, setShowSettings] = React.useState(false);
  const [shareItems, setShareItems] = React.useState<Mon[] | null>(null);
  const [sortOrder, setSortOrder] = React.useState(DexModes.getDefaultSortOrder(pageMode));
  const [includeFormsInCheckedSort, setIncludeFormsInCheckedSort] = React.useState(false);
  const [loadedPageMode, setLoadedPageMode] = React.useState<string | null>(null);
  const [formDialog, setFormDialog] = React.useState<{ id: number; confirmingClear: boolean } | null>(null);
  const sortTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const listRef = React.useRef<HTMLDivElement>(null);
  const closingSortPosition = React.useRef<{ left: number; top: number; focusIndex?: number } | null>(null);
  const isReady = loadedPageMode === pageMode;
  const activeMon = formDialog && isReady ? mons.find((mon): mon is Pokemon => "id" in mon && mon.id === formDialog.id) : undefined;

  React.useLayoutEffect(() => {
    // Restore browser-specific progress and sorting before painting the hydrated checklist.
    const mons = pokemonService.getMons(pageMode);
    const savedSortOrder = getSortOrder();
    const includeForms = settingsService.readIncludeFormsInCheckedSort();
    const sortedMons = pokemonService.sort(mons, savedSortOrder, pageMode, includeForms);
    setSortOrder(savedSortOrder);
    setIncludeFormsInCheckedSort(includeForms);
    setMons(sortedMons);
    setGroupedMons(pokemonService.getGroupedMons(sortedMons));
    setShareItems(null);
    setFormDialog(null);
    setLoadedPageMode(pageMode);
    return () => clearTimeout(sortTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageMode]);

  React.useLayoutEffect(() => {
    if (formDialog || !closingSortPosition.current) return;
    const { left, top, focusIndex } = closingSortPosition.current;
    closingSortPosition.current = null;

    // The dialog's cleanup restores its opener. If that card moved, continue at its old position.
    if (focusIndex !== undefined) {
      const cards = listRef.current?.querySelectorAll<HTMLButtonElement>(`.${styles.speciesToggle}`);
      cards?.[focusIndex]?.focus({ preventScroll: true });
    }
    if (window.scrollX !== left || window.scrollY !== top) {
      window.scrollTo({ left, top, behavior: "instant" });
    }
  }, [formDialog, mons]);

  const sort = () => {
    const includeForms = settingsService.readIncludeFormsInCheckedSort();
    setMons((current) => pokemonService.sort([...current], getSortOrder(), pageMode, includeForms));
  };

  const saveCollection = () => {
    setMons([...mons]);
    pokemonService.save(mons, pageMode);
  };

  const scheduleSort = () => {
    clearTimeout(sortTimer.current);
    sortTimer.current = setTimeout(sort, 100);
  };

  const openForms = (id: number, confirmingClear: boolean) => {
    clearTimeout(sortTimer.current);
    setFormDialog({ id, confirmingClear });
  };

  const toggleOwned = (mon: Mon) => {
    if (showSettings || shareItems !== null || formDialog) {
      return;
    }

    if ("id" in mon) {
      const forms = pokemonService.getForms(mon.id, pageMode);
      if (forms.length > 1 && mon.owned && mon.ownedFormIds?.length) {
        openForms(mon.id, true);
        return;
      }
      if (forms.length === 1) {
        mon.ownedFormIds = mon.owned ? [] : [forms[0].id];
      }
    }
    mon.owned = !mon.owned;
    saveCollection();
    scheduleSort();

    // Remove focus from the clicked element to prevent scrolling
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const toggleForm = (mon: Pokemon, form: PokemonForm) => {
    const ids = mon.ownedFormIds ?? [];
    mon.ownedFormIds = ids.includes(form.id) ? ids.filter((id) => id !== form.id) : [...ids, form.id];
    mon.owned = mon.ownedFormIds.length > 0;
    saveCollection();
  };

  const closeForms = () => {
    clearTimeout(sortTimer.current);
    if (getSortOrder() === SortModes.CHECKED) {
      const sorted = pokemonService.sort([...mons], SortModes.CHECKED, pageMode, settingsService.readIncludeFormsInCheckedSort());
      if (sorted.some((mon, index) => mon !== mons[index])) {
        const focusIndex = mons.findIndex((mon) => "id" in mon && mon.id === formDialog?.id);
        closingSortPosition.current = {
          left: window.scrollX,
          top: window.scrollY,
          focusIndex: focusIndex >= 0 && sorted[focusIndex] !== mons[focusIndex] ? focusIndex : undefined,
        };
        setMons(sorted);
      }
    }
    setFormDialog(null);
  };

  const clearForms = (mon: Pokemon) => {
    mon.ownedFormIds = [];
    mon.owned = false;
    saveCollection();
    closeForms();
  };

  const buildListItem = (mon: Mon) => {
    const forms = "id" in mon ? pokemonService.getForms(mon.id, pageMode) : [];
    const recorded = "id" in mon ? forms.filter((form) => mon.ownedFormIds?.includes(form.id)).length : 0;
    return (
      <div
        key={(mon as Pokemon).id ?? mon.name}
        className={`${styles.card} ${mon.owned ? styles.selected : ""}`}
      >
        <button
          type="button"
          className={`${styles.speciesToggle} ${pageMode === DexModes.SHADOW ? styles.shadowCard : ""}`}
          onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); toggleOwned(mon); }}
          aria-label={`${mon.owned ? "Uncheck" : "Check"} ${mon.name}`}
          aria-pressed={mon.owned}
        >
          <span>{mon.name}</span>
          <img className={styles.checkbox} src="/images/unchecked.png" alt="" />
          <img className={`${styles.checkbox} ${styles.checked}`} src="/images/checked.png" alt="" />
          <img className={styles.sprite} alt="" src={pokemonService.getImagePath(mon, pageMode)} />
        </button>
        {"id" in mon && forms.length > 1 && (
          <button
            type="button"
            className={styles.formsButton}
            aria-label={`${mon.name} forms, ${recorded} of ${forms.length} collected`}
            aria-haspopup="dialog"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              openForms(mon.id, false);
            }}
          >
            {recorded}/{forms.length} forms <ChevronDown size={13} aria-hidden="true" />
          </button>
        )}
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
    setShareItems([...visibleMons]);
  };
  const onSortOrderChange = (newSortOrder: string) => {
    setSortOrder(newSortOrder);
    settingsService.writeSortOrder(newSortOrder, pageMode);
    sort();
  };
  const onIncludeFormsInCheckedSortChange = (value: boolean) => {
    setIncludeFormsInCheckedSort(value);
    settingsService.writeIncludeFormsInCheckedSort(value);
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

        <div ref={listRef} hidden={!isReady}>
          {sortOrder === SortModes.ID ? buildPokedexSortedList() : buildList()}
        </div>
      </div>

      <Settings
        pageMode={pageMode}
        visible={showSettings}
        onVisibleChange={onVisibleChange}
        sortOrder={sortOrder}
        onSortOrderChange={onSortOrderChange}
        includeFormsInCheckedSort={includeFormsInCheckedSort}
        onIncludeFormsInCheckedSortChange={onIncludeFormsInCheckedSortChange}
      />
      {isReady && shareItems !== null && (
        <Share pageMode={pageMode} mons={shareItems} onClose={() => setShareItems(null)} />
      )}
      {activeMon && formDialog && (
        <Forms
          key={`${pageMode}-${activeMon.id}-${formDialog.confirmingClear}`}
          mon={activeMon}
          forms={pokemonService.getForms(activeMon.id, pageMode)}
          pageMode={pageMode}
          confirmingClear={formDialog.confirmingClear}
          onToggle={(form) => toggleForm(activeMon, form)}
          onClear={() => clearForms(activeMon)}
          onClose={closeForms}
        />
      )}
    </React.Fragment>
  );
}
