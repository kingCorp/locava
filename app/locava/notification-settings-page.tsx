"use client";

import { useState } from "react";
import { Notice } from "./notice";
import { useAuthenticatedFetch } from "./use-authenticated-fetch";
import { useLocation } from "./use-location";
import { usePushNotifications } from "./use-push-notifications";

type Preferences = { emailEnabled: boolean; pushEnabled: boolean; radiusKm: number; hasStoredLocation: boolean };

export function NotificationSettingsPage({ initialPreferences }: { initialPreferences: Preferences }) {
  const [emailEnabled, setEmailEnabled] = useState(initialPreferences.emailEnabled);
  const [notice, setNotice] = useState("");
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const authenticatedFetch = useAuthenticatedFetch();
  const push = usePushNotifications(setNotice, authenticatedFetch);
  const location = useLocation(setNotice, authenticatedFetch);
  const hasStoredLocation = initialPreferences.hasStoredLocation || location.state === "ready";

  async function toggleEmail() {
    const nextValue = !emailEnabled;
    setIsSavingEmail(true);
    try {
      const response = await authenticatedFetch("/api/notifications/preferences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ emailEnabled: nextValue }),
      });
      if (!response.ok) throw new Error("Could not update email notifications.");
      setEmailEnabled(nextValue);
      setNotice(`Email notifications ${nextValue ? "enabled" : "disabled"}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update email notifications.");
    } finally {
      setIsSavingEmail(false);
    }
  }

  const isPushEnabled = push.state === "enabled";
  return (
    <section className="settings-page">
      <div className="settings-heading"><p className="eyebrow">Your preferences</p><h1>Notification settings</h1><p>Choose how Locava tells you about new reports within {initialPreferences.radiusKm} km of your saved location.</p></div>
      <Notice message={notice} onDismiss={() => setNotice("")} />
      {!hasStoredLocation && <div className="settings-warning">Save your current location below before enabling nearby alerts.</div>}
      <div className="settings-list">
        <PreferenceCard
          title="Saved location"
          description="Locava uses this location only to find new reports within your chosen notification radius."
          isEnabled={hasStoredLocation}
          isLoading={location.state === "loading"}
          enabledLabel="Location saved"
          disabledLabel="No location saved"
          subscribeLabel={hasStoredLocation ? "Update location" : "Save current location"}
          onToggle={location.requestCurrentLocation}
        />
        <PreferenceCard title="Email notifications" description="Receive an email when a new report is posted within your notification radius." isEnabled={emailEnabled} isLoading={isSavingEmail} onToggle={() => void toggleEmail()} />
        <PreferenceCard title="Push notifications" description="Receive an immediate notification in this browser, even when Locava is not open." isEnabled={isPushEnabled} isLoading={push.state === "loading"} isDisabled={push.state === "unsupported" || push.state === "denied" || !hasStoredLocation} onToggle={() => void (isPushEnabled ? push.disable() : push.enable())} />
      </div>
    </section>
  );
}

function PreferenceCard({ title, description, isEnabled, isLoading, isDisabled = false, enabledLabel = "Subscribed", disabledLabel = "Unsubscribed", subscribeLabel = "Subscribe", onToggle }: { title: string; description: string; isEnabled: boolean; isLoading: boolean; isDisabled?: boolean; enabledLabel?: string; disabledLabel?: string; subscribeLabel?: string; onToggle: () => void }) {
  return (
    <article className="preference-card">
      <div><h2>{title}</h2><p>{description}</p><span className={isEnabled ? "preference-status enabled" : "preference-status"}>{isEnabled ? enabledLabel : disabledLabel}</span></div>
      <button className={isEnabled && subscribeLabel === "Subscribe" ? "danger" : "primary-button"} disabled={isLoading || isDisabled} onClick={onToggle}>{isLoading ? "Saving…" : isEnabled && subscribeLabel === "Subscribe" ? "Unsubscribe" : subscribeLabel}</button>
    </article>
  );
}
