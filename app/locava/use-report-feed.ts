import { useCallback, useEffect, useState } from "react";
import type { ApiResponse, Coordinates, Report } from "./types";

export function useReportFeed(coordinates: Coordinates | null, onNotice: (message: string) => void, authenticatedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  const [reports, setReports] = useState<Report[]>([]);
  const [radius, setRadius] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (coordinates) {
      params.set("latitude", String(coordinates.latitude));
      params.set("longitude", String(coordinates.longitude));
      if (radius !== null) params.set("radius", String(radius));
    }
    try {
      const query = params.toString();
      const response = await authenticatedFetch(`/api/reports${query ? `?${query}` : ""}`);
      const result = (await response.json()) as ApiResponse<{ reports: Report[] }>;
      if (!response.ok) throw new Error(result.message || "Unable to load updates.");
      setReports(result.data?.reports ?? []);
    } catch (error) {
      if (error instanceof Error && error.message === "Your session has expired.") return;
      onNotice(error instanceof Error ? error.message : "Live updates are temporarily unavailable.");
    } finally {
      setIsLoading(false);
    }
  }, [authenticatedFetch, coordinates, onNotice, radius]);

  useEffect(() => {
    const timer = window.setTimeout(loadReports, 0);
    return () => window.clearTimeout(timer);
  }, [loadReports]);

  return { reports, radius, setRadius, isLoading, loadReports };
}
