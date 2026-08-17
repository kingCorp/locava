import type { Metadata } from "next";
import { NewReportPage } from "../../../locava/new-report-page";

export const metadata: Metadata = { title: "Report a location — Locava" };

export default function NewReportRoute() {
  return <NewReportPage />;
}
