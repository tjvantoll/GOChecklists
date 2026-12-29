import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, SyntheticEvent } from "react";
import { ChevronLeft, ChevronRight, ClipboardCopy, Upload, X } from "lucide-react";
import DexModes from "../services/DexModes";
import SortModes from "../services/SortModes";
import PokemonService from "../services/pokemon";
import styles from "./Settings.module.css";

interface SettingsProps {
  visible: boolean;
  onVisibleChange: (visible: boolean) => void;
  sortOrder: string;
  onSortOrderChange: (sortOrder: string) => void;
  includeFormsInCheckedSort: boolean;
  onIncludeFormsInCheckedSortChange: (value: boolean) => void;
  pageMode: string;
}

interface Feedback {
  message: string;
  error?: boolean;
}

export default function Settings({
  visible,
  onVisibleChange,
  sortOrder,
  onSortOrderChange,
  includeFormsInCheckedSort,
  onIncludeFormsInCheckedSortChange,
  pageMode,
}: SettingsProps) {
  const [showDataManagement, setShowDataManagement] = useState(false);
  const [importData, setImportData] = useState("");
  const [importFeedback, setImportFeedback] = useState<Feedback | null>(null);
  const [exportFeedback, setExportFeedback] = useState<Feedback | null>(null);
  const [manualExport, setManualExport] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dataButtonRef = useRef<HTMLButtonElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const exportButtonRef = useRef<HTMLButtonElement>(null);
  const importInputRef = useRef<HTMLTextAreaElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const previousPanel = useRef(showDataManagement);
  const id = useId();
  const pokemonService = new PokemonService();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (visible && !dialog.open) {
      previousFocus.current = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      dialog.showModal();
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (!visible && dialog.open) {
      dialog.close();
      setShowDataManagement(false);
      previousFocus.current?.focus({ preventScroll: true });
      previousFocus.current = null;
    }
  }, [visible]);

  useEffect(() => {
    if (previousPanel.current === showDataManagement) return;
    previousPanel.current = showDataManagement;

    if (dialogRef.current?.open) {
      dialogRef.current.scrollTop = 0;
      const target = showDataManagement ? backButtonRef.current : dataButtonRef.current;
      target?.focus({ preventScroll: true });
    }
  }, [showDataManagement]);

  function hideSettings() {
    setExportFeedback(null);
    setImportFeedback(null);
    setManualExport(null);
    onVisibleChange(false);
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    hideSettings();
  }

  function changeSortOrder(event: ChangeEvent<HTMLSelectElement>) {
    onSortOrderChange(event.target.value);
  }

  async function handleExport() {
    const exportButton = exportButtonRef.current;
    setExportFeedback(null);
    setManualExport(null);

    try {
      const data = pokemonService.exportAllData();
      let copied = false;

      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(data);
          copied = true;
        } catch {
          // Fall back to selection-based copying when clipboard access is denied.
        }
      }

      const dialog = dialogRef.current;
      if (!dialog?.open || exportButtonRef.current !== exportButton) return;

      if (!copied) {
        const field = document.createElement("textarea");
        field.value = data;
        field.readOnly = true;
        field.style.cssText = "position: fixed; inset: 0 auto auto -9999px; opacity: 0;";
        dialog.appendChild(field);

        try {
          field.focus({ preventScroll: true });
          field.select();
          copied = document.execCommand("copy");
        } catch {
          copied = false;
        } finally {
          field.remove();
          exportButton?.focus({ preventScroll: true });
        }
      }

      if (copied) {
        setExportFeedback({ message: "Your collection data was copied to the clipboard." });
      } else {
        setManualExport(data);
        setExportFeedback({ message: "Select and copy your backup below." });
      }
    } catch {
      setExportFeedback({ message: "Export failed. Please try again.", error: true });
    }
  }

  function handleImport() {
    if (!importData.trim()) {
      setImportFeedback({ message: "Please enter data to import.", error: true });
      importInputRef.current?.focus();
      return;
    }

    if (pokemonService.importAllData(importData)) {
      setImportFeedback({ message: "Data imported successfully. Refresh the page to see your updated collection." });
      setImportData("");
    } else {
      setImportFeedback({ message: "Import failed. Please check your data format.", error: true });
      importInputRef.current?.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={showDataManagement ? `${id}-description` : undefined}
      aria-modal="true"
      onCancel={handleCancel}
    >
      <header className={styles.dialogHeader}>
        {showDataManagement && (
          <button
            ref={backButtonRef}
            type="button"
            className={styles.backButton}
            aria-label="Back to settings"
            onClick={() => setShowDataManagement(false)}
          >
            <ChevronLeft size={23} aria-hidden="true" />
          </button>
        )}
        <h2 id={`${id}-title`}>
          {showDataManagement ? "Data management" : "Settings"}
        </h2>
        <button
          ref={closeButtonRef}
          type="button"
          className={styles.closeButton}
          onClick={hideSettings}
          aria-label="Close settings"
        >
          <X size={22} aria-hidden="true" />
        </button>
      </header>

      {!showDataManagement ? (
        <div className={styles.menu}>
          <div className={styles.sortRow}>
            <div className={styles.menuText}>
              <label htmlFor={`${id}-sort`}>Sort order</label>
              <p id={`${id}-sort-description`} className={styles.rowDescription}>
                Choose the order of your Pokémon.
              </p>
            </div>
            <select
              id={`${id}-sort`}
              value={sortOrder}
              onChange={changeSortOrder}
              aria-describedby={`${id}-sort-description`}
            >
              {pageMode !== DexModes.UNOWN && (
                <option value={SortModes.ID}>Pokédex Number</option>
              )}
              <option value={SortModes.NAME}>Name</option>
              <option value={SortModes.CHECKED}>Checked</option>
            </select>
          </div>
          <div className={styles.sortRow}>
            <div className={styles.menuText}>
              <label htmlFor={`${id}-include-forms`}>Include forms when sorting by Checked</label>
              <p id={`${id}-include-forms-description`} className={styles.rowDescription}>
                Keep Pokémon with missing forms alongside unchecked Pokémon in all checklists.
              </p>
            </div>
            <input
              id={`${id}-include-forms`}
              className={styles.sortSwitch}
              type="checkbox"
              role="switch"
              checked={includeFormsInCheckedSort}
              onChange={(event) => onIncludeFormsInCheckedSortChange(event.target.checked)}
              aria-describedby={`${id}-include-forms-description`}
            />
          </div>
          <button
            ref={dataButtonRef}
            type="button"
            className={styles.menuRow}
            onClick={() => setShowDataManagement(true)}
          >
            <span className={styles.menuText}>
              <span>Data management</span>{" "}
              <span className={styles.rowDescription}>
                Back up or restore your collection.
              </span>
            </span>
            <ChevronRight size={21} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className={styles.dataBody}>
          <p id={`${id}-description`}>Export a backup of your collection or transfer it to another device.</p>
          <div>
            <button
              ref={exportButtonRef}
              type="button"
              className={styles.primary}
              onClick={() => void handleExport()}
              aria-describedby={`${id}-export-hint`}
            >
              <ClipboardCopy size={18} aria-hidden="true" /> Export data
            </button>
            <p id={`${id}-export-hint`} className={styles.hint}>
              Copies the progress from all your checklists to your clipboard.
            </p>
            <div
              className={`${styles.feedback} ${exportFeedback?.error ? styles.error : ""}`}
              role="status"
              aria-atomic="true"
            >
              {exportFeedback?.message}
            </div>
            {manualExport !== null && (
              <div className={styles.manualExport}>
                <label htmlFor={`${id}-backup`}>Exported backup</label>
                <textarea
                  id={`${id}-backup`}
                  readOnly
                  rows={3}
                  value={manualExport}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </div>
            )}
          </div>

          <div className={styles.importSection}>
            <label htmlFor={`${id}-import`}>Import data</label>
            <p id={`${id}-import-hint`} className={styles.hint}>
              Paste an exported backup to replace the matching checklists on this device.
            </p>
            <textarea
              ref={importInputRef}
              id={`${id}-import`}
              rows={4}
              value={importData}
              onChange={(event) => {
                setImportData(event.target.value);
                setImportFeedback(null);
              }}
              placeholder="Paste your exported data here…"
              aria-describedby={`${id}-import-hint ${id}-import-feedback`}
              aria-invalid={importFeedback?.error || undefined}
            />
            <button type="button" className={styles.secondary} onClick={handleImport}>
              <Upload size={18} aria-hidden="true" /> Import data
            </button>
            <div
              id={`${id}-import-feedback`}
              className={`${styles.feedback} ${importFeedback?.error ? styles.error : ""}`}
              role="status"
              aria-atomic="true"
            >
              {importFeedback?.message}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
