import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import styles from "./PwaStatus.module.css";

export default function PwaStatus() {
  const [offline, setOffline] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const updateConnection = () => setOffline(!navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);

    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  useEffect(() => {
    // Development builds should always use Vite's live modules.
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

    const serviceWorker = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;
    let installing: ServiceWorker | null = null;
    let disposed = false;
    let hadController = !!serviceWorker.controller;
    let reloading = false;

    function checkWaiting() {
      if (serviceWorker.controller && registration?.waiting) {
        setWaitingWorker(registration.waiting);
      }
    }

    function watchInstalling() {
      installing?.removeEventListener("statechange", checkWaiting);
      installing = registration?.installing ?? null;
      installing?.addEventListener("statechange", checkWaiting);
      checkWaiting();
    }

    function checkForUpdate() {
      if (registration && navigator.onLine && document.visibilityState === "visible") {
        void registration.update().catch(() => {});
      }
    }

    function handleControllerChange() {
      setWaitingWorker(null);
      // A first install can claim an already-loaded page without reloading it.
      if (hadController && !reloading) {
        reloading = true;
        window.location.reload();
      }
      hadController = !!serviceWorker.controller;
    }

    serviceWorker.addEventListener("controllerchange", handleControllerChange);
    document.addEventListener("visibilitychange", checkForUpdate);
    window.addEventListener("online", checkForUpdate);

    void serviceWorker.register("/service-worker.js", { updateViaCache: "none" })
      .then((result) => {
        if (disposed) return;
        registration = result;
        registration.addEventListener("updatefound", watchInstalling);
        watchInstalling();
        if (serviceWorker.controller) checkForUpdate();
      })
      .catch((error) => console.warn("Could not enable offline checklists", error));

    return () => {
      disposed = true;
      installing?.removeEventListener("statechange", checkWaiting);
      registration?.removeEventListener("updatefound", watchInstalling);
      serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      document.removeEventListener("visibilitychange", checkForUpdate);
      window.removeEventListener("online", checkForUpdate);
    };
  }, []);

  const message = waitingWorker
    ? "A checklist update is ready."
    : offline
      ? "You’re offline. Changes are saved on this device."
      : "";

  return (
    <div className={`${styles.status} ${message ? styles.visible : ""}`}>
      <div className={styles.message} role="status" aria-atomic="true">
        {waitingWorker ? <RefreshCw size={19} aria-hidden="true" /> : offline ? <WifiOff size={19} aria-hidden="true" /> : null}
        {message}
      </div>
      {waitingWorker && (
        <button
          type="button"
          onClick={() => waitingWorker.postMessage({ type: "SKIP_WAITING" })}
        >
          Refresh
        </button>
      )}
    </div>
  );
}
