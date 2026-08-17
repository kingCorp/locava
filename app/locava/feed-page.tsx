"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FeedView } from "./feed-view";
import { useAuthenticatedFetch } from "./use-authenticated-fetch";
import { useLocation } from "./use-location";
import { useReportFeed } from "./use-report-feed";
import { usePushNotifications } from "./use-push-notifications";
import type { Coordinates } from "./types";

export function FeedPage({ initialCoordinates, initialPushEnabled }: { initialCoordinates: Coordinates | null; initialPushEnabled: boolean }) {
  const [notice, setNotice] = useState("");
  const router = useRouter();
  const authenticatedFetch = useAuthenticatedFetch();
  const location = useLocation(setNotice, authenticatedFetch, initialCoordinates);
  const feed = useReportFeed(location.currentCoordinates, setNotice, authenticatedFetch);
  const push = usePushNotifications(initialPushEnabled, setNotice, authenticatedFetch);

  async function changeRadius(radius: number | null) {
    feed.setRadius(radius);
    if (!location.currentCoordinates || radius === null) return;
    await authenticatedFetch("/api/users/location", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...location.currentCoordinates, radiusKm: radius }),
    });
  }

  return (
    <FeedView
      reports={feed.reports}
      radius={feed.radius}
      hasLocation={Boolean(location.currentCoordinates)}
      locationState={location.state}
      isLoading={feed.isLoading}
      notice={notice}
      onRadiusChange={(radius) => void changeRadius(radius)}
      onRequestLocation={location.requestCurrentLocation}
      onRefresh={() => void feed.loadReports()}
      onOpenReport={(report) => router.push(`/reports/${report.id}`)}
      onCreateReport={() => router.push("/reports/new")}
      onDismissNotice={() => setNotice("")}
      pushState={push.state}
      onEnablePush={() => void push.enable()}
    />
  );
}
