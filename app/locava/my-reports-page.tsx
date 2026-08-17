"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MyReportsView } from "./my-reports-view";
import type { Report } from "./types";
import { useAuthenticatedFetch } from "./use-authenticated-fetch";

export function MyReportsPage({ reports }: { reports: Report[] }) {
  const [notice, setNotice] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();
  const authenticatedFetch = useAuthenticatedFetch();

  async function deleteReport(report: Report) {
    setIsDeleting(true);
    try {
      const response = await authenticatedFetch(`/api/reports/${report.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this report.");
      router.refresh();
      setNotice("Your report has been deleted.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete this report.");
    } finally {
      setIsDeleting(false);
    }
  }

  return <MyReportsView reports={reports} isLoading={isDeleting} notice={notice} onCreate={() => router.push("/reports/new")} onOpen={(report) => router.push(`/reports/${report.id}?from=my-reports`)} onDelete={(report) => void deleteReport(report)} onDismissNotice={() => setNotice("")} />;
}
