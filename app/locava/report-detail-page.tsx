"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ReportDetailView } from "./report-detail-view";
import type { Report } from "./types";
import { useAuthenticatedFetch } from "./use-authenticated-fetch";

export function ReportDetailPage({ report, returnTo }: { report: Report; returnTo: "/" | "/my-reports" }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();
  const authenticatedFetch = useAuthenticatedFetch();

  async function deleteReport() {
    setIsDeleting(true);
    try {
      const response = await authenticatedFetch(`/api/reports/${report.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this report.");
      router.replace(returnTo);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  return <ReportDetailView report={report} returnView={returnTo === "/my-reports" ? "my-reports" : "feed"} isLoading={isDeleting} onBack={() => router.push(returnTo)} onDelete={() => void deleteReport()} />;
}
