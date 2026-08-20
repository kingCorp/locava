"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type InstallChoice = { outcome: "accepted" | "dismissed"; platform: string };
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<InstallChoice>;
};

const DISMISSED_AT_KEY = "locava-install-dismissed-at";
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function isRunningStandalone() {
  const navigatorWithStandalone = navigator as Navigator & {
    standalone?: boolean;
  };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorWithStandalone.standalone === true
  );
}

function wasRecentlyDismissed() {
  const dismissedAt = Number(localStorage.getItem(DISMISSED_AT_KEY));
  return (
    Number.isFinite(dismissedAt) &&
    Date.now() - dismissedAt < DISMISS_DURATION_MS
  );
}

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [mode, setMode] = useState<"android" | "ios" | null>(null);

  useEffect(() => {
    if (isRunningStandalone() || wasRecentlyDismissed()) return;

    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    if (!isMobile) return;

    const userAgent = navigator.userAgent;
    const isIos =
      /iPad|iPhone|iPod/.test(userAgent) ||
      (userAgent.includes("Mac") && navigator.maxTouchPoints > 1);
    const isIosSafari =
      isIos &&
      /Safari/.test(userAgent) &&
      !/CriOS|FxiOS|EdgiOS/.test(userAgent);
    let iosTimer: number | undefined;

    if (isIosSafari) {
      iosTimer = window.setTimeout(() => setMode("ios"), 1_200);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
      setMode("android");
    };
    const handleInstalled = () => {
      localStorage.removeItem(DISMISSED_AT_KEY);
      setMode(null);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      if (iosTimer) window.clearTimeout(iosTimer);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISSED_AT_KEY, Date.now().toString());
    setMode(null);
  }

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    setInstallEvent(null);
    if (choice.outcome === "dismissed")
      localStorage.setItem(DISMISSED_AT_KEY, Date.now().toString());
    setMode(null);
  }

  if (!mode) return null;

  return (
    <aside
      className="install-prompt flex justify-center items-center gap-3"
      role="dialog"
      aria-label="Install Locava"
    >
      <Image src="/icon-192.png" alt="" width={48} height={48} />
      <div className="install-prompt-copy">
        <strong>Save Locava to your phone</strong>
        {mode === "ios" ? (
          <p>
            Tap <b>Share</b> <span aria-hidden="true">↥</span>, then{" "}
            <b>Add to Home Screen</b>.
          </p>
        ) : (
          <p>Install the app for faster access and a full-screen experience.</p>
        )}
      </div>
      {mode === "android" && (
        <button
          className="install-prompt-action"
          type="button"
          onClick={() => void install()}
        >
          Install
        </button>
      )}
      <button
        className="install-prompt-close"
        type="button"
        aria-label="Dismiss install suggestion"
        onClick={dismiss}
      >
        ×
      </button>
    </aside>
  );
}
