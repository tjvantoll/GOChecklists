import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronDown, ChevronLeft, Settings, Share2 } from "lucide-react";
import DexModes from "../services/DexModes";
import styles from "./Header.module.css";

interface HeaderProps {
  pageMode?: string;
  settingsClick?: () => void;
  shareClick?: () => void;
  shareDisabled?: boolean;
}

const checklistLinks = [
  { mode: DexModes.DEX, to: "/dex" },
  { mode: DexModes.SHINY, to: "/shiny" },
  { mode: DexModes.LUCKY, to: "/lucky" },
  { mode: DexModes.UNOWN, to: "/unown" },
  { mode: DexModes.SHADOW, to: "/shadow" },
] as const;

function ChecklistSwitcher({ pageMode }: { pageMode: string }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    return () => document.removeEventListener("pointerdown", handleOutsideClick);
  }, [open]);

  return (
    <div
      className={styles.switcher}
      ref={containerRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <h1 className={styles.title}>
        <button
          type="button"
          className={styles.titleButton}
          ref={triggerRef}
          aria-expanded={open}
          aria-controls={menuId}
          title="Switch checklist"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setOpen((previous) => !previous);
          }}
        >
          {DexModes.getPageTitle(pageMode)}
          <ChevronDown size={19} className={styles.titleChevron} aria-hidden="true" />
        </button>
      </h1>
      <nav id={menuId} className={styles.switcherMenu} aria-label="Switch checklist" hidden={!open}>
        {checklistLinks.map(({ mode, to }) => (
          <Link
            key={mode}
            to={to}
            aria-current={mode === pageMode ? "page" : undefined}
            className={styles.switcherLink}
            onClick={() => {
              setOpen(false);
              if (mode === pageMode) triggerRef.current?.focus();
            }}
          >
            {DexModes.getPageTitle(mode)}
            {mode === pageMode && <Check size={18} aria-hidden="true" />}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default function Header({ pageMode, settingsClick, shareClick, shareDisabled }: HeaderProps) {
  const navigate = useNavigate();
  const branding = (
    <>
      <img src="/images/icons/icon-128x128.png" alt="" width={36} height={36} />
      <span className={styles.brandText}>
        GO<span className={styles.brandAccent}>Checklists</span>
      </span>
    </>
  );

  return (
    <header className={styles.container}>
      <div className={`${styles.inner} ${settingsClick ? styles.checklistInner : ""}`}>
        {settingsClick ? (
          <>
            <button
              type="button"
              className={`${styles.brand} ${styles.home}`}
              onClick={() => void navigate({ to: "/" })}
              aria-label="GOChecklists home"
            >
              <ChevronLeft className={styles.backIcon} size={21} aria-hidden="true" />
              {branding}
            </button>
            {pageMode && <ChecklistSwitcher key={pageMode} pageMode={pageMode} />}
            <div className={styles.actions}>
              {shareClick && (
                <button
                  type="button"
                  className={styles.action}
                  disabled={shareDisabled}
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    shareClick();
                  }}
                  aria-label="Share"
                  aria-haspopup="dialog"
                >
                  <Share2 size={21} aria-hidden="true" />
                  <span>Share</span>
                </button>
              )}
              <button
                type="button"
                className={styles.action}
                onClick={(event) => {
                  event.currentTarget.focus({ preventScroll: true });
                  settingsClick();
                }}
                aria-label="Settings"
                aria-haspopup="dialog"
              >
                <Settings size={21} aria-hidden="true" />
                <span>Settings</span>
              </button>
            </div>
          </>
        ) : (
          <div className={styles.brand}>{branding}</div>
        )}
      </div>
    </header>
  );
}
