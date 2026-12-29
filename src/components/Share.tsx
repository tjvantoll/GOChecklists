import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ClipboardCopy, Download, Image as ImageIcon, Share2, Text, X } from "lucide-react";
import DexModes from "../services/DexModes";
import type { Mon } from "../services/pokemon";
import { createShareImage, getShareItems, getShareText, getShareTitle } from "../services/share";
import type { ShareItem } from "../services/share";
import dialogStyles from "./Settings.module.css";
import styles from "./Share.module.css";

interface ShareContentProps {
  pageMode: string;
  items: readonly ShareItem[];
}

interface ShareProps {
  pageMode: string;
  mons: readonly Mon[];
  onClose: () => void;
}

interface Feedback {
  message: string;
  error?: boolean;
}

function ShareFeedback({ feedback }: { feedback: Feedback | null }) {
  return (
    <div className={`${dialogStyles.feedback} ${feedback?.error ? dialogStyles.error : ""}`} role="status" aria-atomic="true">
      {feedback?.message}
    </div>
  );
}

async function shareNatively(data: ShareData, onError: () => void) {
  try {
    await navigator.share(data);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return;
    onError();
  }
}

function TextShare({ pageMode, items }: ShareContentProps) {
  const text = getShareText(pageMode, items);
  const canShareText = typeof navigator.share === "function";
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function copyText() {
    setFeedback(null);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
    } catch {
      const field = textRef.current;
      if (!field) return;
      field.focus({ preventScroll: true });
      field.select();
      try {
        if (!document.execCommand("copy")) throw new Error("Copy failed");
      } catch {
        setFeedback({ message: "Select and copy the text above.", error: true });
        return;
      }
    }
    setFeedback({ message: "Copied to clipboard." });
  }

  function shareText() {
    setFeedback(null);
    void shareNatively({ title: getShareTitle(pageMode, items.length), text }, () => {
      setFeedback({ message: "Couldn’t share the text. Try copying it instead.", error: true });
    });
  }

  return (
    <>
      <textarea
        ref={textRef}
        aria-label="Text to share"
        value={text}
        readOnly
        rows={6}
        onFocus={(event) => event.currentTarget.select()}
      />
      <div className={styles.actions}>
        {canShareText && (
          <button type="button" className={dialogStyles.primary} onClick={shareText}>
            <Share2 size={18} aria-hidden="true" /> Share text
          </button>
        )}
        <button type="button" className={canShareText ? dialogStyles.secondary : dialogStyles.primary} onClick={() => void copyText()}>
          <ClipboardCopy size={18} aria-hidden="true" /> Copy text
        </button>
      </div>
      <ShareFeedback feedback={feedback} />
    </>
  );
}

interface ShareImage {
  file: File;
  url: string;
}

function ImageShare({ pageMode, items }: ShareContentProps) {
  const [image, setImage] = useState<ShareImage | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    setFailed(false);
    setImage(null);

    void createShareImage(pageMode, items, controller.signal).then((file) => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(file);
      setImage({ file, url });
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });

    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [pageMode, items, attempt]);

  if (failed) {
    return (
      <>
        <ShareFeedback feedback={{ message: "Couldn’t create the image. Please try again.", error: true }} />
        <div className={styles.actions}>
          <button type="button" className={dialogStyles.secondary} onClick={() => setAttempt((previous) => previous + 1)}>
            Try again
          </button>
        </div>
      </>
    );
  }

  if (!image) return <p className={styles.loading} role="status">Creating image…</p>;

  const shareData = { files: [image.file] };
  const canShareImage = typeof navigator.share === "function" && navigator.canShare?.(shareData);

  function shareImage() {
    setFeedback(null);
    void shareNatively(shareData, () => {
      setFeedback({ message: "Couldn’t share the image. Try downloading it instead.", error: true });
    });
  }

  return (
    <>
      <div className={styles.imagePreview}>
        <img src={image.url} alt={getShareTitle(pageMode, items.length)} />
      </div>
      <div className={styles.actions}>
        {canShareImage && (
          <button type="button" className={dialogStyles.primary} onClick={shareImage}>
            <Share2 size={18} aria-hidden="true" /> Share image
          </button>
        )}
        <a className={canShareImage ? dialogStyles.secondary : dialogStyles.primary} href={image.url} download={image.file.name}>
          <Download size={18} aria-hidden="true" /> Download PNG
        </a>
      </div>
      <ShareFeedback feedback={feedback} />
    </>
  );
}

export default function Share({ pageMode, mons, onClose }: ShareProps) {
  const [format, setFormat] = useState<"text" | "image">("text");
  const [includeForms, setIncludeForms] = useState(false);
  const items = useMemo(() => getShareItems(pageMode, mons, includeForms), [pageMode, mons, includeForms]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    dialog.showModal();
    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={dialogStyles.dialog}
      aria-labelledby={`${id}-title`}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className={dialogStyles.dialogHeader}>
        <h2 id={`${id}-title`}>Share {DexModes.getPageTitle(pageMode)}</h2>
        <button ref={closeButtonRef} type="button" className={dialogStyles.closeButton} aria-label="Close sharing" onClick={onClose}>
          <X size={22} aria-hidden="true" />
        </button>
      </header>
      <div className={dialogStyles.dataBody}>
        <div className={styles.options}>
          <p aria-live="polite">{items.length} {includeForms ? "missing" : "unchecked"} {items.length === 1 ? "item" : "items"}</p>
          {pageMode !== DexModes.UNOWN && (
            <label className={styles.includeForms}>
              <input type="checkbox" checked={includeForms} onChange={(event) => setIncludeForms(event.currentTarget.checked)} />
              Include forms
            </label>
          )}
        </div>
        <div className={styles.formats} role="group" aria-label="Share format">
          <button type="button" aria-pressed={format === "text"} onClick={() => setFormat("text")}>
            <Text size={18} aria-hidden="true" /> Text
          </button>
          <button type="button" aria-pressed={format === "image"} onClick={() => setFormat("image")}>
            <ImageIcon size={18} aria-hidden="true" /> Image
          </button>
        </div>
        {format === "text" ? <TextShare key={String(includeForms)} pageMode={pageMode} items={items} /> : <ImageShare key={String(includeForms)} pageMode={pageMode} items={items} />}
      </div>
    </dialog>
  );
}
