import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Settings } from "lucide-react";
import styles from "./Header.module.css";

interface HeaderProps {
  title?: string;
  settingsClick?: () => void;
}

export default function Header({ title, settingsClick }: HeaderProps) {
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
              aria-label="Home"
            >
              <ChevronLeft className={styles.backIcon} size={21} aria-hidden="true" />
              {branding}
            </button>
            <h1 className={styles.title}>{title}</h1>
            <button
              type="button"
              className={styles.settings}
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
          </>
        ) : (
          <div className={styles.brand}>{branding}</div>
        )}
      </div>
    </header>
  );
}
