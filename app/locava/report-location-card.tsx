import { timeAgo, timeLeft } from "./date-utils";
import type { Report } from "./types";

type Props = {
  report: Report;
  onOpen: (report: Report) => void;
  onDelete?: (report: Report) => void;
  isDeleting?: boolean;
};

export function ReportLocationCard({ report, onOpen, onDelete, isDeleting = false }: Props) {
  return (
    <article className="report-card overflow-hidden">
      <button className="report-card-main" onClick={() => onOpen(report)}>
        <div className="report-icon" aria-hidden="true"><LocationPinIcon /></div>
        <div className="report-copy">
          <div className="report-title-row">
            <h2>{report.title}</h2>
            <span className={`time-left ${report.isExpired ? "expired" : ""}`}>{report.isExpired ? "Expired" : timeLeft(report.expiresAt)}</span>
          </div>
          {report.description && <p>{report.description}</p>}
          <div className="report-meta">
            <span className="location-meta"><LocationPinIcon /><span>{report.locationLabel}</span></span>
            {report.distanceKm !== undefined && <span className="meta-chip distance-chip">{report.distanceKm.toFixed(1)} km away</span>}
            <span className="meta-chip time-chip">{timeAgo(report.createdAt)}</span>
            {report.isOwner && <span className="owner-label">Your report</span>}
          </div>
        </div>
        <span className="chevron" aria-hidden="true">›</span>
      </button>
      {onDelete && (
        <div className="report-card-actions">
          <button className="view-action" onClick={() => onOpen(report)}>View details</button>
          <button className="delete-action" disabled={isDeleting} onClick={() => onDelete(report)}>Delete</button>
        </div>
      )}
    </article>
  );
}

export function ReportCardSkeleton() {
  return (
    <div className="report-card report-card-skeleton" role="status" aria-label="Loading report">
      <div className="skeleton-icon" />
      <div className="skeleton-copy">
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-line skeleton-description" />
        <div className="skeleton-meta"><span /><span /><span /></div>
      </div>
    </div>
  );
}

export function ReportListSkeleton({ count = 3 }: { count?: number }) {
  return <>{Array.from({ length: count }, (_, index) => <ReportCardSkeleton key={index} />)}</>;
}

function LocationPinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 10c0 5.25-8 11-8 11S4 15.25 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
