import { useEffect, useState } from "react";
import type { ApiResponse, Coordinates, PlaceSuggestion } from "./types";

type Options = {
  locationLabel: string;
  currentCoordinates: Coordinates | null;
  authenticatedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  onLabelChange: (label: string) => void;
  onPlaceSelected: (coordinates: Coordinates) => void;
  onNotice: (message: string) => void;
};

export function usePlaceSearch(options: Options) {
  const { locationLabel, currentCoordinates, authenticatedFetch, onLabelChange, onPlaceSelected, onNotice } = options;
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState("");

  useEffect(() => {
    if (!isActive || locationLabel.trim().length < 2) return;
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await authenticatedFetch("/api/places/autocomplete", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ input: locationLabel, sessionToken, ...currentCoordinates }),
        });
        const result = (await response.json()) as ApiResponse<{ suggestions: PlaceSuggestion[] }>;
        setSuggestions(response.ok ? (result.data?.suggestions ?? []) : []);
      } catch {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [authenticatedFetch, currentCoordinates, isActive, locationLabel, sessionToken]);

  function beginSearch() {
    if (!sessionToken) setSessionToken(crypto.randomUUID());
    setIsActive(true);
  }

  function changeLabel(label: string) {
    onLabelChange(label);
    if (label.trim().length < 2) setSuggestions([]);
    beginSearch();
  }

  async function selectPlace(suggestion: PlaceSuggestion) {
    setIsActive(false);
    setSuggestions([]);
    onLabelChange(suggestion.text);
    try {
      const response = await authenticatedFetch("/api/places/details", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ placeId: suggestion.placeId, sessionToken }),
      });
      const result = (await response.json()) as ApiResponse<{ place: { label: string; latitude: number; longitude: number } }>;
      if (!response.ok || !result.data?.place) throw new Error(result.message || "Could not select this location.");
      onLabelChange(result.data.place.label);
      onPlaceSelected({ latitude: result.data.place.latitude, longitude: result.data.place.longitude });
      setSessionToken("");
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "Could not select this location.");
    }
  }

  function clearSuggestions() {
    setSuggestions([]);
    setIsActive(false);
  }

  return { suggestions, isActive, isLoading, beginSearch, changeLabel, selectPlace, clearSuggestions };
}
