"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Report = {
  id: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  locationLabel: string;
  createdAt: string;
  expiresAt: string;
  distanceKm?: number;
  isOwner: boolean;
  isExpired: boolean;
};

type Coordinates = { latitude: number; longitude: number };
type View = "feed" | "detail" | "report" | "my-reports";
type PlaceSuggestion = { placeId: string; text: string; mainText: string; secondaryText: string };
type User = { id: string; email: string };
type ApiResponse<T> = { data: T | null; errors: unknown; isSuccessful: boolean; message: string; statusCode: string };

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
  const [user, setUser] = useState<User | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [authStep, setAuthStep] = useState<"email" | "otp">("email");
  const [authLoading, setAuthLoading] = useState(true);
  const [view, setView] = useState<View>("feed");
  const [detailReturn, setDetailReturn] = useState<"feed" | "my-reports">("feed");
  const [reports, setReports] = useState<Report[]>([]);
  const [myReports, setMyReports] = useState<Report[]>([]);
  const [selected, setSelected] = useState<Report | null>(null);
  const [radius, setRadius] = useState(10);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [locationState, setLocationState] = useState<"idle" | "loading" | "ready" | "denied">("idle");
  const [locationSource, setLocationSource] = useState<"current" | "place" | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [placeSuggestions, setPlaceSuggestions] = useState<PlaceSuggestion[]>([]);
  const [placeSearchActive, setPlaceSearchActive] = useState(false);
  const [placeSearchLoading, setPlaceSearchLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState("");
  const currentCoords = locationSource === "current" ? coords : null;

  const resetSession = useCallback((message?: string) => {
    setUser(null);
    setReports([]);
    setMyReports([]);
    setSelected(null);
    setView("feed");
    setAuthStep("email");
    setNotice(message ?? "");
  }, []);

  const authenticatedFetch = useCallback(async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await fetch(input, init);
    if (response.status === 401) {
      resetSession("Your session has expired. Enter your email to sign in again.");
      throw new Error("Your session has expired.");
    }
    return response;
  }, [resetSession]);

  useEffect(() => {
    async function restoreSession() {
      try {
        const response = await fetch("/api/auth/me");
        if (response.ok) setUser(((await response.json()) as ApiResponse<{ user: User }>).data?.user ?? null);
      } finally {
        setAuthLoading(false);
      }
    }
    void restoreSession();
  }, []);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationState("denied");
      setNotice("Location access is not supported by this browser.");
      return;
    }
    setLocationState("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => {
        setCoords({ latitude: position.latitude, longitude: position.longitude });
        setLocationSource("current");
        setLocationState("ready");
        setNotice("Your current location will be used for this report.");
      },
      () => {
        setLocationState("denied");
        setNotice("Location permission was denied. Allow location access in your browser settings and try again.");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  const loadReports = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const params = new URLSearchParams({ radius: String(radius) });
    if (currentCoords) {
      params.set("latitude", String(currentCoords.latitude));
      params.set("longitude", String(currentCoords.longitude));
    }
    try {
      const response = await authenticatedFetch(`/api/reports?${params}`);
      if (!response.ok) throw new Error("Unable to load updates");
      const result = (await response.json()) as ApiResponse<{ reports: Report[] }>;
      setReports(result.data?.reports ?? []);
    } catch (error) {
      if (error instanceof Error && error.message === "Your session has expired.") return;
      setNotice("Live updates are temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch, currentCoords, user, radius]);

  useEffect(() => {
    const timer = window.setTimeout(loadReports, 0);
    return () => window.clearTimeout(timer);
  }, [loadReports]);

  const loadMyReports = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await authenticatedFetch("/api/reports?mine=true&page=1&limit=50");
      const result = await response.json() as ApiResponse<{ reports: Report[] }>;
      if (!response.ok) throw new Error(result.message || "Could not load your reports.");
      setMyReports(result.data?.reports ?? []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load your reports.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch, user]);

  useEffect(() => {
    if (view !== "my-reports") return;
    const timer = window.setTimeout(loadMyReports, 0);
    return () => window.clearTimeout(timer);
  }, [loadMyReports, view]);

  useEffect(() => {
    if (!placeSearchActive || locationLabel.trim().length < 2) {
      return;
    }
    const timer = window.setTimeout(async () => {
      setPlaceSearchLoading(true);
      try {
        const response = await authenticatedFetch("/api/places/autocomplete", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ input: locationLabel, sessionToken, ...currentCoords }),
        });
        const result = await response.json() as ApiResponse<{ suggestions: PlaceSuggestion[] }>;
        setPlaceSuggestions(response.ok ? result.data?.suggestions ?? [] : []);
      } catch {
        setPlaceSuggestions([]);
      } finally {
        setPlaceSearchLoading(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [authenticatedFetch, currentCoords, locationLabel, placeSearchActive, sessionToken]);

  function beginPlaceSearch() {
    if (!sessionToken) setSessionToken(crypto.randomUUID());
    setPlaceSearchActive(true);
  }

  async function selectPlace(suggestion: PlaceSuggestion) {
    setPlaceSearchActive(false);
    setPlaceSuggestions([]);
    setLocationLabel(suggestion.text);
    try {
      const response = await authenticatedFetch("/api/places/details", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ placeId: suggestion.placeId, sessionToken }),
      });
      const result = await response.json() as ApiResponse<{ place: { label: string; latitude: number; longitude: number } }>;
      if (!response.ok || !result.data?.place) throw new Error(result.message || "Could not select this location.");
      setLocationLabel(result.data.place.label);
      setCoords({ latitude: result.data.place.latitude, longitude: result.data.place.longitude });
      setLocationSource("place");
      setLocationState("ready");
      setSessionToken("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not select this location.");
    }
  }

  const visibleReports = useMemo(() => reports.filter((report) => report.distanceKm === undefined || report.distanceKm <= radius), [reports, radius]);

  async function sendOtp() {
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/request-otp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: emailInput }) });
      const result = await response.json() as ApiResponse<{ requiresOtp: boolean; isNewUser: boolean }>;
      if (!response.ok) throw new Error(result.message || "Could not send your code.");
      setAuthStep("otp");
      setNotice(result.message);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not send your code.");
    } finally {
      setLoading(false);
    }
  }

  function requestOtp(event: FormEvent) {
    event.preventDefault();
    void sendOtp();
  }

  async function verifyOtp(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/verify-otp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: emailInput, code: otpInput }) });
      const result = await response.json() as ApiResponse<{ user: User }>;
      if (!response.ok || !result.data?.user) throw new Error(result.message || "That code could not be verified.");
      setUser(result.data.user);
      setOtpInput("");
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "That code could not be verified.");
    } finally {
      setLoading(false);
    }
  }

  function useCurrentLocation() {
    if (locationSource === "place") {
      setLocationLabel("");
      setPlaceSuggestions([]);
    }
    setCoords(null);
    setLocationSource(null);
    requestLocation();
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    resetSession();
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
      const response = await authenticatedFetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, description, locationLabel, ...coords }),
      });
      const result = (await response.json()) as ApiResponse<{ report: Report }>;
      if (!response.ok || !result.data?.report) throw new Error(result.message || "Could not publish this update");
      setReports((current) => [result.data!.report, ...current]);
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
    if (!report.isOwner) return;
    setLoading(true);
    try {
      const response = await authenticatedFetch(`/api/reports/${report.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this report.");
      setReports((current) => current.filter((item) => item.id !== report.id));
      setMyReports((current) => current.filter((item) => item.id !== report.id));
      setSelected(null);
      setView(detailReturn);
      setNotice("Your report has been deleted.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete this report.");
    } finally {
      setLoading(false);
    }
  }

  async function openReport(report: Report) {
    setLoading(true);
    try {
      const response = await authenticatedFetch(`/api/reports/${report.id}`);
      const result = await response.json() as ApiResponse<{ report: Report }>;
      if (!response.ok || !result.data?.report) throw new Error(result.message || "Could not load this update.");
      setSelected({ ...report, ...result.data.report });
      setDetailReturn(view === "my-reports" ? "my-reports" : "feed");
      setView("detail");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load this update.");
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) {
    return <main className="auth-loading" role="status"><span className="brand-mark">L</span><p>Loading Locava…</p></main>;
  }

  if (!user) {
    return (
      <main className="access-page">
        <section className="access-card">
          <div className="brand-lockup"><span className="brand-mark">L</span><span>Locava</span></div>
          <div className="access-copy">
            <p className="eyebrow">Your local live feed</p>
            <h1>Know what’s happening nearby.</h1>
            <p>Real-time location updates, shared by people who are already there.</p>
          </div>
          {authStep === "email" ? <form onSubmit={requestOtp} className="access-form">
            <label htmlFor="email">Email address</label>
            <div className="phone-field"><span>@</span><input id="email" type="email" autoComplete="email" required placeholder="you@example.com" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} /></div>
            <button disabled={loading} className="primary-button" type="submit">{loading ? "Sending code…" : "Continue with email"} <span>→</span></button>
            <p className="form-note">We’ll email you a secure one-time sign-in code.</p>
            {notice && <p className="notice error">{notice}</p>}
          </form> : <form onSubmit={verifyOtp} className="access-form otp-form">
            <button type="button" className="auth-back" onClick={() => { setAuthStep("email"); setNotice(""); }}>← Change email</button>
            <label htmlFor="otp">Enter your six-digit code</label>
            <p className="otp-sent">Sent to <b>{emailInput}</b></p>
            <input className="otp-input" id="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000" value={otpInput} onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))} />
            <button disabled={loading || otpInput.length !== 6} className="primary-button" type="submit">{loading ? "Verifying…" : "Verify and sign in"} <span>→</span></button>
            <button disabled={loading} type="button" className="resend-button" onClick={() => void sendOtp()}>Send a new code</button>
            {notice && <p className={notice.startsWith("We sent") ? "notice" : "notice error"}>{notice}</p>}
          </form>}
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
          <div className="location-chip"><span className="live-dot" /> {currentCoords ? "Location active" : "Location unavailable"}</div>
          <button className={`my-reports-link ${view === "my-reports" ? "active" : ""}`} onClick={() => { setSelected(null); setView("my-reports"); }}>My reports</button>
          <button className="avatar" aria-label="Sign out" title={`Sign out ${user.email}`} onClick={() => void signOut()}>{user.email.slice(0, 2)}</button>
        </div>
      </header>

      {view === "feed" && (
        <div className="feed-layout">
          <section className="feed-main">
            <div className="feed-heading">
              <div><p className="eyebrow">Live around you</p><h1>{currentCoords ? "Nearby updates" : "Recent updates"}</h1><p>{currentCoords ? "Fresh reports from people in your area." : "The newest reports are shown until you enable your location."} Every update disappears after one hour.</p></div>
              <button className="primary-button report-cta" onClick={() => setView("report")}><span>＋</span> Report a location</button>
            </div>
            {!currentCoords && <div className={`location-permission-card ${locationState === "denied" ? "denied" : ""}`}><span className="permission-icon">⌖</span><div><b>{locationState === "denied" ? "Location access is turned off" : "See reports closest to you"}</b><p>{locationState === "denied" ? "Enable location permission in your browser settings, then try again." : "Grant access to your current location to sort updates by distance."}</p></div><button disabled={locationState === "loading"} onClick={useCurrentLocation}>{locationState === "loading" ? "Locating…" : "Allow location"}</button></div>}
            {currentCoords ? <div className="filter-row">
              <div className="radius-control"><span>Show within</span>{[1, 5, 10, 25, 50].map((value) => <button key={value} onClick={() => setRadius(value)} className={radius === value ? "active" : ""}>{value} km</button>)}</div>
              <button className="refresh-button" onClick={loadReports}>↻ <span>Refresh</span></button>
            </div> : <div className="filter-row recent-filter"><span>Showing the most recent active reports</span><button className="refresh-button" onClick={loadReports}>↻ <span>Refresh</span></button></div>}
            {notice && <button className="notice" onClick={() => setNotice("")}>{notice}<span>×</span></button>}
            <div className="results-meta"><span><b>{visibleReports.length} updates</b>{currentCoords ? ` within ${radius} km` : " sorted by newest"}</span><span className="updated-now"><i /> Updated just now</span></div>
            <div className="report-list" aria-busy={loading}>
              {!loading && visibleReports.length === 0 && <div className="empty-state"><span>⌖</span><h2>No live updates nearby</h2><p>Be the first to share something useful in your area.</p><button onClick={() => setView("report")}>Create an update</button></div>}
              {visibleReports.map((report) => (
                <button className="report-card" key={report.id} onClick={() => void openReport(report)}>
                  <div className="report-icon"><span>⌖</span></div>
                  <div className="report-copy"><div className="report-title-row"><h2>{report.title}</h2><span className="time-left">{timeLeft(report.expiresAt)}</span></div>{report.description && <p>{report.description}</p>}<div className="report-meta"><span>⌖ {report.locationLabel}</span><span>•</span><span>{report.distanceKm?.toFixed(1) ?? "—"} km away</span><span>•</span><span>{timeAgo(report.createdAt)}</span></div></div>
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

      {view === "my-reports" && (
        <section className="my-reports-page">
          <div className="my-reports-heading"><div><p className="eyebrow">Your activity</p><h1>My reported locations</h1><p>Review every location you have reported, including updates that have expired.</p></div><button className="primary-button" onClick={() => setView("report")}>＋ New report</button></div>
          {notice && <button className="notice" onClick={() => setNotice("")}>{notice}<span>×</span></button>}
          <div className="my-report-list" aria-busy={loading}>
            {!loading && myReports.length === 0 && <div className="empty-state"><span>⌖</span><h2>You haven’t reported a location yet</h2><p>Your reports will appear here after you publish them.</p><button onClick={() => setView("report")}>Create your first report</button></div>}
            {myReports.map((report) => <article className="my-report-card" key={report.id}><div className="my-report-icon">⌖</div><div className="my-report-copy"><div className="my-report-title"><h2>{report.title}</h2><span className={report.isExpired ? "report-status expired" : "report-status"}>{report.isExpired ? "Expired" : "Active"}</span></div>{report.description && <p>{report.description}</p>}<small>{report.locationLabel} · {timeAgo(report.createdAt)}</small></div><div className="my-report-actions"><button onClick={() => void openReport(report)}>View</button><button className="danger" disabled={loading} onClick={() => void deleteReport(report)}>Delete</button></div></article>)}
          </div>
        </section>
      )}

      {view === "detail" && selected && (
        <section className="detail-page">
          <button className="back-button" onClick={() => setView(detailReturn)}>← Back to {detailReturn === "my-reports" ? "my reports" : "updates"}</button>
          <div className="detail-grid">
            <article className="detail-card">
              <div className="detail-status"><span className={`status-pill ${selected.isExpired ? "expired" : ""}`}><i /> {selected.isExpired ? "Expired report" : "Active report"}</span><span>{selected.isExpired ? "No longer in the live feed" : timeLeft(selected.expiresAt)}</span></div>
              <h1>{selected.title}</h1>
              {selected.description && <p className="detail-description">{selected.description}</p>}
              <dl><div><dt>Location</dt><dd>{selected.locationLabel}</dd></div><div><dt>Reported</dt><dd>{timeAgo(selected.createdAt)}</dd></div><div><dt>Distance</dt><dd>{selected.distanceKm?.toFixed(1) ?? "—"} km away</dd></div><div><dt>Expires</dt><dd>{new Date(selected.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</dd></div></dl>
              <div className="detail-actions"><a className="primary-button" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${selected.latitude},${selected.longitude}`}>Open in Google Maps ↗</a>{selected.isOwner && <button className="delete-button" disabled={loading} onClick={() => deleteReport(selected)}>Delete report</button>}</div>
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
              <label>What’s happening? <span className="optional-label">Optional</span><textarea maxLength={300} rows={5} placeholder="Add a clear, useful description if needed…" value={description} onChange={(e) => setDescription(e.target.value)} /><small>{description.length}/300</small></label>
              <div className="place-field">
                <label htmlFor="location-name">Location name</label>
                <div className="place-input-wrap">
                  <span className="place-pin">⌖</span>
                  <input id="location-name" role="combobox" aria-autocomplete="list" aria-expanded={placeSuggestions.length > 0} aria-controls="place-suggestions" autoComplete="off" maxLength={100} required placeholder="Search an area, street or landmark" value={locationLabel} onFocus={beginPlaceSearch} onChange={(e) => { setLocationLabel(e.target.value); if (e.target.value.trim().length < 2) setPlaceSuggestions([]); beginPlaceSearch(); }} />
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
              <div className={`location-box ${locationState === "ready" ? "ready" : ""}`}><span className="locate-icon">⌖</span><div><b>{locationState === "loading" ? "Getting your location…" : locationSource === "current" ? "Current location captured" : locationSource === "place" ? "Suggested place selected" : locationState === "denied" ? "Location permission needed" : "Use your current location"}</b><small>{coords ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : locationState === "denied" ? "Enable location access in your browser settings, then try again." : "Allow Locava to use your current position for this report."}</small></div><button disabled={locationState === "loading"} type="button" onClick={useCurrentLocation}>{locationState === "loading" ? "Locating…" : locationSource === "current" ? "Update" : "Allow"}</button></div>
              {notice && <p className="notice error">{notice}</p>}
              <button disabled={loading} className="primary-button publish-button" type="submit">{loading ? "Publishing…" : "Publish for 1 hour"} <span>→</span></button>
            </form>
          </div>
        </section>
      )}
    </main>
  );
}
