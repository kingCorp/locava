import { timeAgo, timeLeft } from "./date-utils";
import { ShareReportButton } from "./share-report-button";
import type { Report } from "./types";

type Props = { report: Report; returnView?: "feed" | "my-reports"; isLoading?: boolean; onBack?: () => void; onDelete?: (report: Report) => void };

export function ReportDetailView({ report, returnView = "feed", isLoading = false, onBack, onDelete }: Props) {
  return (
    <section className="detail-page">
      {onBack && <button className="back-button" onClick={onBack}>← Back to {returnView === "my-reports" ? "my reports" : "updates"}</button>}
      <div className="detail-grid">
        <article className="detail-card">
          <div className="detail-status">
            <span className={`status-pill ${report.isExpired ? "expired" : ""}`}><i /> {report.isExpired ? "Expired report" : "Active report"}</span>
            <span>{report.isExpired ? "No longer in the live feed" : timeLeft(report.expiresAt)}</span>
          </div>
          <h1>{report.title}</h1>
          {report.description && <p className="detail-description">{report.description}</p>}
          <dl>
            <div><dt>Location</dt><dd>{report.locationLabel}</dd></div>
            <div><dt>Reported</dt><dd>{timeAgo(report.createdAt)}</dd></div>
            {report.distanceKm !== undefined && <div><dt>Distance</dt><dd>{report.distanceKm.toFixed(1)} km away</dd></div>}
            <div><dt>Expires</dt><dd>{new Date(report.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</dd></div>
          </dl>
          <div className="detail-actions">
            <ShareReportButton reportId={report.id} title={report.title} locationLabel={report.locationLabel} />
            <a className="primary-button" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`}>Open in Google Maps ↗</a>
            {report.isOwner && onDelete && <button className="delete-button" disabled={isLoading} onClick={() => onDelete(report)}>Delete report</button>}
          </div>
        </article>
        <div><MapPreview report={report} /><p className="map-footnote">Map preview · Google Maps opens only when requested</p></div>
      </div>
    </section>
  );
}

function MapPreview({ report }: { report: Report }) {
  return (
    <div className="map-preview" aria-label={`Map preview for ${report.locationLabel}`}>
      <div className="road road-one" /><div className="road road-two" /><div className="road road-three" />
      <div className="map-block block-one" /><div className="map-block block-two" /><div className="map-block block-three" />
      <div className="map-marker"><span /></div><div className="map-label">Reported here</div>
    </div>
  );
}
