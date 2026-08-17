import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MyReportsPage } from "../../locava/my-reports-page";
import { getSession } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { presentReport } from "../../../lib/report-presenter";

export const metadata: Metadata = { title: "My reports — Locava" };

export default async function MyReportsRoute() {
  const user = await getSession({ renew: false });
  if (!user) redirect("/login");
  const reports = await prisma.report.findMany({ where: { userId: user.id, deletedAt: null }, orderBy: { createdAt: "desc" }, take: 50 });
  return <MyReportsPage reports={reports.map((report) => presentReport(report, user.id))} />;
}
