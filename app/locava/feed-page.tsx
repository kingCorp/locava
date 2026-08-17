"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FeedView } from "./feed-view";
import { useAuthenticatedFetch } from "./use-authenticated-fetch";
import { useLocation } from "./use-location";
import { useReportFeed } from "./use-report-feed";

export function FeedPage() {
  const [notice, setNotice] = useState("");
  const router = useRouter();
  const authenticatedFetch = useAuthenticatedFetch();
  const location = useLocation(setNotice);
  const feed = useReportFeed(location.currentCoordinates, setNotice, authenticatedFetch);

  return (
    <FeedView
      reports={feed.reports}
      radius={feed.radius}
      hasLocation={Boolean(location.currentCoordinates)}
      locationState={location.state}
      isLoading={feed.isLoading}
      notice={notice}
      onRadiusChange={feed.setRadius}
      onRequestLocation={location.requestCurrentLocation}
      onRefresh={() => void feed.loadReports()}
      onOpenReport={(report) => router.push(`/reports/${report.id}`)}
      onCreateReport={() => router.push("/reports/new")}
      onDismissNotice={() => setNotice("")}
    />
  );
}
