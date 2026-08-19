"use client";

import { useState } from "react";

type Props = { reportId: string; title: string; locationLabel: string };

export function ShareReportButton({ reportId, title, locationLabel }: Props) {
  const [label, setLabel] = useState("Share report");

  async function shareReport() {
    const url = `${window.location.origin}/share/reports/${reportId}`;
    const shareData = { title: `${title} — Locava`, text: `${title} at ${locationLabel}`, url };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(url);
      setLabel("Link copied");
      window.setTimeout(() => setLabel("Share report"), 2_000);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      window.prompt("Copy this report link", url);
    }
  }

  return (
    <button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[14px] border border-app-line bg-surface px-4 text-xs font-extrabold text-brand shadow-card hover:border-emerald-400 hover:bg-brand-soft" type="button" onClick={() => void shareReport()}>
      <span aria-hidden="true">↗</span>{label}
    </button>
  );
}
