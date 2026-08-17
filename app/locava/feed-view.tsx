import { timeAgo, timeLeft } from "./date-utils";
import { Notice } from "./notice";
import type { LocationState, Report } from "./types";

type Props = {
  reports: Report[];
  radius: number | null;
  hasLocation: boolean;
  locationState: LocationState;
  isLoading: boolean;
  notice: string;
  onRadiusChange: (radius: number | null) => void;
  onRequestLocation: () => void;
  onRefresh: () => void;
  onOpenReport: (report: Report) => void;
  onCreateReport: () => void;
  onDismissNotice: () => void;
  pushState: "unsupported" | "available" | "enabled" | "denied" | "loading";
  onEnablePush: () => void;
};

export function FeedView(props: Props) {
  const { reports, radius, hasLocation, locationState, isLoading, notice, pushState, onRadiusChange, onRequestLocation, onRefresh, onOpenReport, onCreateReport, onDismissNotice, onEnablePush } = props;
  return (
    <div className="feed-layout">
      <section className="feed-main">
        <div className="feed-heading">
          <div>
            <p className="eyebrow">Live around you</p>
            <h1>{hasLocation ? "Nearby updates" : "Recent updates"}</h1>
            <p>{hasLocation ? "Fresh reports from people in your area." : "The newest reports are shown until you enable your location."} Every update disappears after one hour.</p>
          </div>
          <button className="primary-button report-cta" onClick={onCreateReport}><span>＋</span> Report a location</button>
        </div>
        {!hasLocation && <LocationPrompt state={locationState} onRequest={onRequestLocation} />}
        <ReportFilters hasLocation={hasLocation} radius={radius} onRadiusChange={onRadiusChange} onRefresh={onRefresh} />
        {hasLocation && pushState !== "enabled" && pushState !== "unsupported" && (
          <div className="location-permission-card notification-permission-card">
            <span className="permission-icon">♢</span>
            <div><b>Get alerts for reports near you</b><p>Email alerts are active. Enable browser push notifications on this device too.</p></div>
            <button disabled={pushState === "loading" || pushState === "denied"} onClick={onEnablePush}>{pushState === "loading" ? "Enabling…" : pushState === "denied" ? "Blocked" : "Enable alerts"}</button>
          </div>
        )}
        <Notice message={notice} onDismiss={onDismissNotice} />
        <div className="results-meta">
          <span><b>{reports.length} updates</b>{hasLocation && radius !== null ? ` within ${radius} km` : " sorted by newest"}</span>
          <span className="updated-now"><i /> Updated just now</span>
        </div>
        <div className="report-list" aria-busy={isLoading}>
          {!isLoading && reports.length === 0 && <EmptyFeed onCreate={onCreateReport} />}
          {reports.map((report) => <ReportCard key={report.id} report={report} onOpen={onOpenReport} />)}
        </div>
      </section>
      <FeedAside onCreate={onCreateReport} />
    </div>
  );
}

function LocationPrompt({ state, onRequest }: { state: LocationState; onRequest: () => void }) {
  const isDenied = state === "denied";
  return (
    <div className={`location-permission-card ${isDenied ? "denied" : ""}`}>
      <span className="permission-icon">⌖</span>
      <div>
        <b>{isDenied ? "Location access is turned off" : "See reports closest to you"}</b>
        <p>{isDenied ? "Enable location permission in your browser settings, then try again." : "Grant access to your current location to sort updates by distance."}</p>
      </div>
      <button disabled={state === "loading"} onClick={onRequest}>{state === "loading" ? "Locating…" : "Allow location"}</button>
    </div>
  );
}

function ReportFilters({ hasLocation, radius, onRadiusChange, onRefresh }: Pick<Props, "hasLocation" | "radius" | "onRadiusChange" | "onRefresh">) {
  if (!hasLocation) {
    return <div className="filter-row recent-filter"><span>Showing the most recent active reports</span><RefreshButton onClick={onRefresh} /></div>;
  }
  return (
    <div className="filter-row">
      <div className="radius-control">
        <span>Show within</span>
        <button onClick={() => onRadiusChange(null)} className={radius === null ? "active" : ""}>All</button>
        {[1, 5, 10, 25, 50].map((value) => <button key={value} onClick={() => onRadiusChange(value)} className={radius === value ? "active" : ""}>{value} km</button>)}
      </div>
      <RefreshButton onClick={onRefresh} />
    </div>
  );
}

function RefreshButton({ onClick }: { onClick: () => void }) {
  return <button className="refresh-button" onClick={onClick}>↻ <span>Refresh</span></button>;
}

function ReportCard({ report, onOpen }: { report: Report; onOpen: (report: Report) => void }) {
  return (
    <button className="report-card" onClick={() => onOpen(report)}>
      <div className="report-icon"><span>⌖</span></div>
      <div className="report-copy">
        <div className="report-title-row"><h2>{report.title}</h2><span className={`time-left ${report.isExpired ? "expired" : ""}`}>{report.isExpired ? "Expired" : timeLeft(report.expiresAt)}</span></div>
        {report.description && <p>{report.description}</p>}
        <div className="report-meta">
          <span>⌖ {report.locationLabel}</span><span>•</span>
          <span>{report.distanceKm?.toFixed(1) ?? "—"} km away</span><span>•</span>
          <span>{timeAgo(report.createdAt)}</span>
          {report.isOwner && <span className="owner-label">Your report</span>}
        </div>
      </div>
      <span className="chevron">›</span>
    </button>
  );
}

function EmptyFeed({ onCreate }: { onCreate: () => void }) {
  return <div className="empty-state"><span>⌖</span><h2>No live updates nearby</h2><p>Be the first to share something useful in your area.</p><button onClick={onCreate}>Create an update</button></div>;
}

function FeedAside({ onCreate }: { onCreate: () => void }) {
  return (
    <aside className="feed-aside">
      <div className="tip-card"><span className="tip-icon">✦</span><h3>Keep your area informed</h3><p>See something useful? Share a quick update. It only takes a few seconds.</p><button onClick={onCreate}>Create an update →</button></div>
      <div className="how-card"><h3>How Locava works</h3><ol>
        <li><span>1</span><div><b>Spot something</b><small>Notice an occurrence nearby</small></div></li>
        <li><span>2</span><div><b>Share the location</b><small>Add a title and helpful details</small></div></li>
        <li><span>3</span><div><b>Help your area</b><small>Your update stays live for 1 hour</small></div></li>
      </ol></div>
    </aside>
  );
}
