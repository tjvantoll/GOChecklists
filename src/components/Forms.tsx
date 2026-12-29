import { useId, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { Check, X } from "lucide-react";
import DexModes from "../services/DexModes";
import PokemonService from "../services/pokemon";
import type { Pokemon } from "../services/pokemon";
import type { PokemonForm } from "../data/forms";
import dialogStyles from "./Settings.module.css";
import styles from "./Forms.module.css";

interface FormsProps {
  mon: Pokemon;
  forms: readonly PokemonForm[];
  pageMode: string;
  confirmingClear: boolean;
  onToggle: (form: PokemonForm) => void;
  onClear: () => void;
  onClose: () => void;
}

export default function Forms({ mon, forms, pageMode, confirmingClear, onToggle, onClear, onClose }: FormsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const initialFocusRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const service = new PokemonService();
  const ownedIds = mon.ownedFormIds ?? [];
  const collected = forms.filter((form) => ownedIds.includes(form.id)).length;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    initialFocusRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  const closeDialog = (action: () => void) => {
    // Let the browser restore native dialog focus before the checklist can reorder.
    if (dialogRef.current?.open) dialogRef.current.close();
    action();
  };

  return (
    <dialog
      ref={dialogRef}
      className={`${dialogStyles.dialog} ${styles.dialog} ${confirmingClear ? styles.confirmation : ""}`}
      style={{ "--forms-width": `${Math.min(580, Math.max(340, forms.length * 122 + 48))}px` } as CSSProperties}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-modal="true"
      onCancel={(event) => { event.preventDefault(); closeDialog(onClose); }}
      onClick={(event) => { if (event.target === event.currentTarget) closeDialog(onClose); }}
    >
      <header className={dialogStyles.dialogHeader}>
        <h2 id={titleId}>{confirmingClear ? `Uncheck ${mon.name}?` : `${mon.name} forms`}</h2>
        <button ref={confirmingClear ? undefined : initialFocusRef} type="button" className={dialogStyles.closeButton} onClick={() => closeDialog(onClose)} aria-label="Close forms">
          <X size={21} aria-hidden="true" />
        </button>
      </header>
      {confirmingClear ? (
        <div className={dialogStyles.dataBody}>
          <p id={descriptionId}>This will also uncheck all {ownedIds.length} of your recorded {mon.name} forms.</p>
          <div className={styles.actions}>
            <button ref={initialFocusRef} type="button" className={dialogStyles.secondary} onClick={() => closeDialog(onClose)}>Cancel</button>
            <button type="button" className={dialogStyles.primary} onClick={() => closeDialog(onClear)}>Uncheck all</button>
          </div>
        </div>
      ) : (
        <div className={styles.body}>
          <div className={styles.summary}>
            <p id={descriptionId}>{DexModes.getPageTitle(pageMode)}</p>
            <strong aria-live="polite">{collected} / {forms.length} collected</strong>
          </div>
          <div className={styles.grid}>
            {forms.map((form) => {
              const checked = ownedIds.includes(form.id);
              return (
                <button
                  key={form.id}
                  type="button"
                  className={`${styles.formCard} ${checked ? styles.selected : ""} ${pageMode === DexModes.SHADOW ? styles.shadow : ""}`}
                  aria-pressed={checked}
                  onClick={() => onToggle(form)}
                >
                  <span className={styles.checkbox} aria-hidden="true">{checked && <Check size={14} strokeWidth={3} />}</span>
                  <img src={service.getFormImagePath(form, pageMode)} alt="" onError={(event) => {
                    if (!event.currentTarget.src.endsWith("/images/pokeball.png")) event.currentTarget.src = "/images/pokeball.png";
                  }} />
                  <span className={styles.name}>{form.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </dialog>
  );
}
