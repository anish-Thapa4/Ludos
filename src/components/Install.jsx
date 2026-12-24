import { useEffect, useState } from "react";
import { read, save } from "../utils/storage.js";
import { trackEvent } from "../utils/analytics.mjs";
import { Toast } from "./Toast.jsx";

const standalone =
  matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const safari =
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) &&
  /Version\/.+Safari/.test(navigator.userAgent);

function installed() {
  if (read("pwaInstalled")) return;
  save("pwaInstalled", true);
  trackEvent("pwa_install");
}
/**
 * Registers the service worker and reports waiting or newly installed updates when the tab regains focus.
 * @param ready Callback invoked with the waiting/installed ServiceWorker.
 */
function watchWorker(ready) {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register(new URL("alerts.js", document.baseURI), {
      updateViaCache: "none",
    })
    .then((registration) => {
      const check = () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && registration.active)
            ready(worker);
        });
      };
      if (registration.waiting) ready(registration.waiting);
      check();
      registration.addEventListener("updatefound", check);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
    })
    .catch(() => {});
}
/**
 * Surfaces PWA install prompts and service worker update toasts when no higher-priority dialog is open.
 * @param props
 */
export default function Install({ tracked, busy }) {
  const [prompt, setPrompt] = useState(null);
  const [hidden, hide] = useState(
    () => read("installDismissed") || read("pwaInstalled") || standalone,
  );
  const [worker, ready] = useState(null);
  useEffect(() => {
    if (standalone) installed();
    function offer(event) {
      event.preventDefault();
      setPrompt(event);
    }
    function accept() {
      installed();
      hide(true);
    }
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", accept);
    watchWorker(ready);
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", accept);
    };
  }, []);
  if (busy) return null;
  if (worker)
    return (
      <Toast
        dismiss={() => ready(null)}
        notice={{
          persistent: true,
          message: "Update available",
          label: "Refresh",
          action: () => {
            if (worker.state === "activated" || worker.state === "redundant")
              return location.reload();
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => location.reload(),
              { once: true },
            );
            worker.postMessage("activate");
          },
        }}
      />
    );
  if (hidden || !tracked || !(prompt || safari)) return null;
  return (
    <Toast
      dismiss={() => {
        hide(true);
        save("installDismissed", true);
      }}
      notice={{
        persistent: true,
        message: prompt
          ? "Keep Ludos on your home screen"
          : "In Safari, tap Share, then Add to Home Screen.",
        label: "Install",
        dismissAction: () => setPrompt(null),
        action: prompt
          ? async () => {
              try {
                await prompt.prompt();
                if ((await prompt.userChoice).outcome === "accepted")
                  installed();
              } catch {
                /* The browser may have withdrawn the prompt. */
              }
            }
          : null,
      }}
    />
  );
}
