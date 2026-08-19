import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BrandMark } from "../../../locava/brand-mark";
import { ReportDetailView } from "../../../locava/report-detail-view";
import { ThemeToggle } from "../../../locava/theme-toggle";
import { prisma } from "../../../../lib/prisma";
import { presentReport } from "../../../../lib/report-presenter";

type Props = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const getReport = cache(async (id: string) => validId(id) ? prisma.report.findFirst({ where: { id, deletedAt: null } }) : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = await getReport((await params).id);
  if (!report) return { title: "Report not found — Locava" };
  return {
    title: `${report.title} — Locava`,
    description: report.description || `Location update at ${report.locationLabel}`,
    robots: { index: false, follow: false },
  };
}

export default async function PublicReportPage({ params }: Props) {
  const report = await getReport((await params).id);
  if (!report) notFound();
  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand-lockup brand-button" href="/login" aria-label="Locava sign in"><BrandMark priority /><span className="brand-name">Locava</span></Link>
        <div className="top-actions"><ThemeToggle /><Link className="primary-button" href="/login">Sign in</Link></div>
      </header>
      <ReportDetailView report={presentReport(report, "")} />
    </main>
  );
}
