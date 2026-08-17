"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Report = {
  id: number;
  phone: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  locationLabel: string;
  createdAt: string;
  expiresAt: string;
  distanceKm?: number;
};

type Coordinates = { latitude: number; longitude: number };
type View = "feed" | "detail" | "report";
type PlaceSuggestion = { placeId: string; text: string; mainText: string; secondaryText: string };

const DEMO_REPORTS: Report[] = [
  {
    id: -1,
    phone: "demo",
    title: "Traffic building up near the junction",
    description: "Two lanes are moving slowly. The service lane is clearer for now.",
    latitude: 6.5244,
    longitude: 3.3792,
    locationLabel: "Marina Road, Lagos Island",
    createdAt: new Date(Date.now() - 12 * 60_000).toISOString(),
    expiresAt: new Date(Date.now() + 48 * 60_000).toISOString(),
    distanceKm: 1.2,
  },
  {
    id: -2,
    phone: "demo",
    title: "Pop-up market is open",
    description: "Food, handmade pieces and vintage stalls beside the community centre.",
    latitude: 6.4281,
    longitude: 3.4219,
    locationLabel: "Admiralty Way, Lekki Phase 1",
    createdAt: new Date(Date.now() - 27 * 60_000).toISOString(),
    expiresAt: new Date(Date.now() + 33 * 60_000).toISOString(),
    distanceKm: 3.8,
  },
  {
    id: -3,
    phone: "demo",
    title: "Road partially flooded",
    description: "Water is covering the left side of the road. Smaller cars are turning back.",
    latitude: 6.4698,
    longitude: 3.5852,
    locationLabel: "Lekki–Epe Expressway, Ajah",
    createdAt: new Date(Date.now() - 43 * 60_000).toISOString(),
    expiresAt: new Date(Date.now() + 17 * 60_000).toISOString(),
    distanceKm: 7.4,
  },
];

function timeAgo(date: string) {
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 60_000));
  return minutes < 60 ? `${minutes}m ago` : `${Math.floor(minutes / 60)}h ago`;
}

function timeLeft(date: string) {
  const minutes = Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / 60_000));
  return `${minutes} min left`;
}

function MapPreview({ report }: { report: Report }) {
  return (
    <div className="map-preview" aria-label={`Map preview for ${report.locationLabel}`}>
      <div className="road road-one" />
      <div className="road road-two" />
      <div className="road road-three" />
      <div className="map-block block-one" />
      <div className="map-block block-two" />
      <div className="map-block block-three" />
      <div className="map-marker"><span /></div>
      <div className="map-label">Reported here</div>
    </div>
  );
}

export function LocavaApp() {
  const [phone, setPhone] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [view, setView] = useState<View>("feed");
  const [reports, setReports] = useState<Report[]>([]);
  const [selected, setSelected] = useState<Report | null>(null);
  const [radius, setRadius] = useState(10);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [locationState, setLocationState] = useState<"idle" | "loading" | "ready" | "denied">("idle");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [placeSuggestions, setPlaceSuggestions] = useState<PlaceSuggestion[]>([]);
  const [placeSearchActive, setPlaceSearchActive] = useState(false);
  const [placeSearchLoading, setPlaceSearchLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState("");

  useEffect(() => {
    const savedPhone = window.localStorage.getItem("locava-phone");
    if (savedPhone) setPhone(savedPhone);
  }, []);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationState("denied");
      return;
    }
    setLocationState("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => {
        setCoords({ latitude: position.latitude, longitude: position.longitude });
        setLocationState("ready");
      },
      () => setLocationState("denied"),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  const loadReports = useCallback(async () => {
    if (!phone) return;
    setLoading(true);
    const params = new URLSearchParams({ radius: String(radius) });
    if (coords) {
      params.set("latitude", String(coords.latitude));
      params.set("longitude", String(coords.longitude));
    }
    try {
      const response = await fetch(`/api/reports?${params}`);
      const data = (await response.json()) as { reports?: Report[] };
      setReports(data.reports ?? []);
    } catch {
      setNotice("Live updates are temporarily unavailable. Showing sample reports.");
    } finally {
      setLoading(false);
    }
  }, [coords, phone, radius]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (!placeSearchActive || locationLabel.trim().length < 2) {
      setPlaceSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setPlaceSearchLoading(true);
      try {
        const response = await fetch("/api/places/autocomplete", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ input: locationLabel, sessionToken, ...coords }),
        });
        const data = await response.json() as { suggestions?: PlaceSuggestion[] };
        setPlaceSuggestions(response.ok ? data.suggestions ?? [] : []);
      } catch {
        setPlaceSuggestions([]);
      } finally {
        setPlaceSearchLoading(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [coords, locationLabel, placeSearchActive, sessionToken]);

  function beginPlaceSearch() {
    if (!sessionToken) setSessionToken(crypto.randomUUID());
    setPlaceSearchActive(true);
  }

  async function selectPlace(suggestion: PlaceSuggestion) {
    setPlaceSearchActive(false);
    setPlaceSuggestions([]);
    setLocationLabel(suggestion.text);
    try {
      const response = await fetch("/api/places/details", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ placeId: suggestion.placeId, sessionToken }),
      });
      const data = await response.json() as { place?: { label: string; latitude: number; longitude: number }; error?: string };
      if (!response.ok || !data.place) throw new Error(data.error ?? "Could not select this location.");
      setLocationLabel(data.place.label);
      setCoords({ latitude: data.place.latitude, longitude: data.place.longitude });
      setLocationState("ready");
      setSessionToken("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not select this location.");
    }
  }

  const visibleReports = useMemo(() => {
    const current = reports.length ? reports : DEMO_REPORTS;
    return current.filter((report) => !report.distanceKm || report.distanceKm <= radius);
  }, [reports, radius]);

  function enterApp(event: FormEvent) {
    event.preventDefault();
    const cleaned = phoneInput.replace(/[^+\d]/g, "");
    if (cleaned.length < 7) {
      setNotice("Enter a valid phone number to continue.");
      return;
    }
    window.localStorage.setItem("locava-phone", cleaned);
    setPhone(cleaned);
    setNotice("");
    requestLocation();
  }

  async function createReport(event: FormEvent) {
    event.preventDefault();
    if (!coords) {
      setNotice("Allow your location so Locava can place this update correctly.");
      requestLocation();
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, title, description, locationLabel, ...coords }),
      });
      const data = (await response.json()) as { report?: Report; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not publish this update");
      setReports((current) => data.report ? [data.report, ...current] : current);
      setTitle("");
      setDescription("");
      setLocationLabel("");
      setNotice("Your update is now live for one hour.");
      setView("feed");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not publish this update.");
    } finally {
      setLoading(false);
    }
  }

  async function deleteReport(report: Report) {
    if (report.id < 0 || report.phone !== phone) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/reports?id=${report.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (!response.ok) throw new Error("Could not delete this report.");
      setReports((current) => current.filter((item) => item.id !== report.id));
      setSelected(null);
      setView("feed");
      setNotice("Your report has been deleted.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete this report.");
    } finally {
      setLoading(false);
    }
  }

  if (!phone) {
    return (
      <main className="access-page">
        <section className="access-card">
          <div className="brand-lockup"><span className="brand-mark">L</span><span>Locava</span></div>
          <div className="access-copy">
            <p className="eyebrow">Your local live feed</p>
            <h1>Know what’s happening nearby.</h1>
            <p>Real-time location updates, shared by people who are already there.</p>
          </div>
          <form onSubmit={enterApp} className="access-form">
            <label htmlFor="phone">Phone number</label>
            <div className="phone-field"><span>+</span><input id="phone" inputMode="tel" autoComplete="tel" placeholder="234 800 000 0000" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} /></div>
            <button className="primary-button" type="submit">Continue to Locava <span>→</span></button>
            <p className="form-note">No verification needed for this early version.</p>
            {notice && <p className="notice error">{notice}</p>}
          </form>
        </section>
        <aside className="access-visual" aria-hidden="true">
          <div className="pulse pulse-one" /><div className="pulse pulse-two" /><div className="pulse pulse-three" />
          <div className="floating-card fc-one"><span className="activity-dot amber" /><div><b>Traffic moving slowly</b><small>1.2 km away · 8m ago</small></div></div>
          <div className="floating-card fc-two"><span className="activity-dot green" /><div><b>Pop-up market open</b><small>3.8 km away · 21m ago</small></div></div>
          <div className="floating-card fc-three"><span className="activity-dot red" /><div><b>Road partially flooded</b><small>7.4 km away · 39m ago</small></div></div>
          <div className="visual-caption"><span className="live-dot" /> Live updates around you</div>
        </aside>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand-lockup brand-button" onClick={() => { setView("feed"); setSelected(null); }}><span className="brand-mark">L</span><span>Locava</span></button>
        <div className="top-actions">
          <div className="location-chip"><span className="live-dot" /> {locationState === "ready" ? "Location active" : "Location unavailable"}</div>
          <button className="avatar" title={phone} onClick={() => { window.localStorage.removeItem("locava-phone"); setPhone(""); }}>{phone.slice(-2)}</button>
        </div>
      </header>

      {view === "feed" && (
        <div className="feed-layout">
          <section className="feed-main">
            <div className="feed-heading">
              <div><p className="eyebrow">Live around you</p><h1>Nearby updates</h1><p>Fresh reports from people in your area. Every update disappears after one hour.</p></div>
              <button className="primary-button report-cta" onClick={() => setView("report")}><span>＋</span> Report a location</button>
            </div>
            <div className="filter-row">
              <div className="radius-control"><span>Show within</span>{[1, 5, 10, 25, 50].map((value) => <button key={value} onClick={() => setRadius(value)} className={radius === value ? "active" : ""}>{value} km</button>)}</div>
              <button className="refresh-button" onClick={loadReports}>↻ <span>Refresh</span></button>
            </div>
            {notice && <button className="notice" onClick={() => setNotice("")}>{notice}<span>×</span></button>}
            <div className="results-meta"><span><b>{visibleReports.length} updates</b> within {radius} km</span><span className="updated-now"><i /> Updated just now</span></div>
            <div className="report-list" aria-busy={loading}>
              {visibleReports.map((report) => (
                <button className="report-card" key={report.id} onClick={() => { setSelected(report); setView("detail"); }}>
                  <div className="report-icon"><span>⌖</span></div>
                  <div className="report-copy"><div className="report-title-row"><h2>{report.title}</h2><span className="time-left">{timeLeft(report.expiresAt)}</span></div><p>{report.description}</p><div className="report-meta"><span>⌖ {report.locationLabel}</span><span>•</span><span>{report.distanceKm?.toFixed(1) ?? "—"} km away</span><span>•</span><span>{timeAgo(report.createdAt)}</span></div></div>
                  <span className="chevron">›</span>
                </button>
              ))}
            </div>
          </section>
          <aside className="feed-aside">
            <div className="tip-card"><span className="tip-icon">✦</span><h3>Keep your area informed</h3><p>See something useful? Share a quick update. It only takes a few seconds.</p><button onClick={() => setView("report")}>Create an update →</button></div>
            <div className="how-card"><h3>How Locava works</h3><ol><li><span>1</span><div><b>Spot something</b><small>Notice an occurrence nearby</small></div></li><li><span>2</span><div><b>Share the location</b><small>Add a title and helpful details</small></div></li><li><span>3</span><div><b>Help your area</b><small>Your update stays live for 1 hour</small></div></li></ol></div>
          </aside>
        </div>
      )}

      {view === "detail" && selected && (
        <section className="detail-page">
          <button className="back-button" onClick={() => setView("feed")}>← Back to updates</button>
          <div className="detail-grid">
            <article className="detail-card">
              <div className="detail-status"><span className="status-pill"><i /> Active report</span><span>{timeLeft(selected.expiresAt)}</span></div>
              <h1>{selected.title}</h1>
              <p className="detail-description">{selected.description}</p>
              <dl><div><dt>Location</dt><dd>{selected.locationLabel}</dd></div><div><dt>Reported</dt><dd>{timeAgo(selected.createdAt)}</dd></div><div><dt>Distance</dt><dd>{selected.distanceKm?.toFixed(1) ?? "—"} km away</dd></div><div><dt>Expires</dt><dd>{new Date(selected.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</dd></div></dl>
              <div className="detail-actions"><a className="primary-button" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${selected.latitude},${selected.longitude}`}>Open in Google Maps ↗</a>{selected.phone === phone && selected.id > 0 && <button className="delete-button" disabled={loading} onClick={() => deleteReport(selected)}>Delete report</button>}</div>
            </article>
            <div><MapPreview report={selected} /><p className="map-footnote">Map preview · Google Maps opens only when requested</p></div>
          </div>
        </section>
      )}

      {view === "report" && (
        <section className="report-page">
          <button className="back-button" onClick={() => setView("feed")}>← Back to updates</button>
          <div className="form-layout">
            <div className="form-intro"><p className="eyebrow">Share what you see</p><h1>Report a location</h1><p>Help people nearby with a clear, current update. Your report will automatically expire after one hour.</p><div className="posting-limit"><span>◷</span><div><b>5 updates per day</b><small>This keeps Locava useful and reduces spam.</small></div></div></div>
            <form className="report-form" onSubmit={createReport}>
              <label>Title<input maxLength={70} required placeholder="e.g. Traffic building up near the junction" value={title} onChange={(e) => setTitle(e.target.value)} /><small>{title.length}/70</small></label>
              <label>What’s happening?<textarea maxLength={300} required rows={5} placeholder="Add a clear, useful description…" value={description} onChange={(e) => setDescription(e.target.value)} /><small>{description.length}/300</small></label>
              <div className="place-field">
                <label htmlFor="location-name">Location name</label>
                <div className="place-input-wrap">
                  <span className="place-pin">⌖</span>
                  <input id="location-name" role="combobox" aria-autocomplete="list" aria-expanded={placeSuggestions.length > 0} aria-controls="place-suggestions" autoComplete="off" maxLength={100} required placeholder="Search an area, street or landmark" value={locationLabel} onFocus={beginPlaceSearch} onChange={(e) => { setLocationLabel(e.target.value); beginPlaceSearch(); }} />
                  {placeSearchLoading && <span className="place-spinner" aria-label="Finding locations" />}
                </div>
                {placeSearchActive && placeSuggestions.length > 0 && (
                  <div id="place-suggestions" className="place-suggestions" role="listbox">
                    {placeSuggestions.map((suggestion) => (
                      <button type="button" role="option" aria-selected="false" key={suggestion.placeId} onMouseDown={(event) => event.preventDefault()} onClick={() => selectPlace(suggestion)}>
                        <span className="suggestion-pin">⌖</span><span><b>{suggestion.mainText}</b><small>{suggestion.secondaryText}</small></span>
                      </button>
                    ))}
                    <div className="google-attribution">Powered by <b>Google</b></div>
                  </div>
                )}
              </div>
              <div className={`location-box ${locationState === "ready" ? "ready" : ""}`}><span className="locate-icon">⌖</span><div><b>{locationState === "ready" ? "Current location captured" : "Use your current location"}</b><small>{coords ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : "Locava only uses this point for your report."}</small></div><button type="button" onClick={requestLocation}>{locationState === "ready" ? "Update" : "Allow"}</button></div>
              {notice && <p className="notice error">{notice}</p>}
              <button disabled={loading} className="primary-button publish-button" type="submit">{loading ? "Publishing…" : "Publish for 1 hour"} <span>→</span></button>
            </form>
          </div>
        </section>
      )}
    </main>
  );
}
