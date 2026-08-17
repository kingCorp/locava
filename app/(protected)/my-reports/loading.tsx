import { ReportListSkeleton } from "../../locava/report-location-card";

export default function MyReportsLoading() {
  return (
    <section className="my-reports-page" aria-busy="true">
      <div className="my-reports-heading">
        <div><p className="eyebrow">Your activity</p><h1>My reported locations</h1><p>Loading your reported locations…</p></div>
      </div>
      <div className="my-report-list"><ReportListSkeleton count={4} /></div>
    </section>
  );
}
