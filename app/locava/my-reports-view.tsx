import { Notice } from "./notice";
import { ReportLocationCard } from "./report-location-card";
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
        {reports.map((report) => <ReportLocationCard key={report.id} report={report} onOpen={onOpen} onDelete={onDelete} isDeleting={isLoading} />)}
      </div>
    </section>
  );
}
