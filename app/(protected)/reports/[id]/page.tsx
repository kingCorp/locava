import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ReportDetailPage } from "../../../locava/report-detail-page";
import { getSession } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { presentReport } from "../../../../lib/report-presenter";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> };

export const metadata: Metadata = { title: "Report details — Locava" };

export default async function ReportRoute({ params, searchParams }: Props) {
  const user = await getSession({ renew: false });
  if (!user) redirect("/login");
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const report = await prisma.report.findFirst({ where: { id, deletedAt: null } });
  // Server request time is intentionally evaluated once for the one-hour visibility rule.
  // eslint-disable-next-line react-hooks/purity
  const oneHourAgo = new Date(Date.now() - 60 * 60_000);
  if (!report || (report.userId !== user.id && report.createdAt < oneHourAgo)) notFound();
  const returnTo = (await searchParams).from === "my-reports" ? "/my-reports" : "/";
  return <ReportDetailPage report={presentReport(report, user.id)} returnTo={returnTo} />;
}
