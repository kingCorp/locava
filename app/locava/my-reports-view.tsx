import { timeAgo } from "./date-utils";
import { Notice } from "./notice";
import type { Report } from "./types";

type Props = { reports: Report[]; isLoading: boolean; notice: string; onCreate: () => void; onOpen: (report: Report) => void; onDelete: (report: Report) => void; onDismissNotice: () => void };

export function MyReportsView({ reports, isLoading, notice, onCreate, onOpen, onDelete, onDismissNotice }: Props) {
  return (
    <section className="my-reports-page">
      <div className="my-reports-heading">
        <div><p className="eyebrow">Your activity</p><h1>My reported locations</h1><p>Review every location you have reported, including updates that have expired.</p></div>
        <button className="primary-button" onClick={onCreate}>＋ New report</button>
      </div>
      <Notice message={notice} onDismiss={onDismissNotice} />
      <div className="my-report-list" aria-busy={isLoading}>
        {!isLoading && reports.length === 0 && <div className="empty-state"><span>⌖</span><h2>You haven’t reported a location yet</h2><p>Your reports will appear here after you publish them.</p><button onClick={onCreate}>Create your first report</button></div>}
        {reports.map((report) => (
          <article className="my-report-card" key={report.id}>
            <div className="my-report-icon">⌖</div>
            <div className="my-report-copy">
              <div className="my-report-title"><h2>{report.title}</h2><span className={report.isExpired ? "report-status expired" : "report-status"}>{report.isExpired ? "Expired" : "Active"}</span></div>
              {report.description && <p>{report.description}</p>}
              <small>{report.locationLabel} · {timeAgo(report.createdAt)}</small>
            </div>
            <div className="my-report-actions"><button onClick={() => onOpen(report)}>View</button><button className="danger" disabled={isLoading} onClick={() => onDelete(report)}>Delete</button></div>
          </article>
        ))}
      </div>
    </section>
  );
}

