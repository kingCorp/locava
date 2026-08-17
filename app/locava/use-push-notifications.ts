import { useEffect, useState } from "react";

type PushState = "unsupported" | "available" | "enabled" | "denied" | "loading";

function applicationServerKey(value: string) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

export function usePushNotifications(
  initialEnabled: boolean,
  onNotice: (message: string) => void,
  authenticatedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
) {
  const [state, setState] = useState<PushState>(initialEnabled ? "enabled" : "loading");

  useEffect(() => {
    async function inspectSubscription() {
      await Promise.resolve();
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") setState("denied");
      else if (Notification.permission === "granted") {
        const registration = await navigator.serviceWorker.register("/sw.js");
        setState(await registration.pushManager.getSubscription() ? "enabled" : "available");
      } else setState("available");
    }
    void inspectSubscription();
  }, []);

  async function enable() {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      onNotice("Push notifications are not configured yet.");
      return;
    }
    setState("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        onNotice("Notification permission was not granted.");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationServerKey(publicKey) });
      const response = await authenticatedFetch("/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) throw new Error("Could not enable push notifications.");
      setState("enabled");
      onNotice("Push notifications are enabled for nearby reports.");
    } catch (error) {
      setState("available");
      onNotice(error instanceof Error ? error.message : "Could not enable push notifications.");
    }
  }

  async function disable() {
    setState("loading");
    try {
      const response = await authenticatedFetch("/api/notifications/preferences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pushEnabled: false }),
      });
      if (!response.ok) throw new Error("Could not disable push notifications.");
      if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.getRegistration("/sw.js");
        const subscription = await registration?.pushManager.getSubscription();
        await subscription?.unsubscribe();
      }
      setState("available");
      onNotice("Push notifications have been disabled.");
    } catch (error) {
      setState("enabled");
      onNotice(error instanceof Error ? error.message : "Could not disable push notifications.");
    }
  }

  return { state, enable, disable };
}
