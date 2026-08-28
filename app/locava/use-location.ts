import { useCallback, useState } from "react";
import type { Coordinates, LocationSource, LocationState } from "./types";

export function useLocation(
  onNotice: (message: string) => void,
  authenticatedFetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  initialCoordinates: Coordinates | null = null,
  onCurrentCoordinates?: (coordinates: Coordinates) => void | Promise<void>,
  onCurrentLocationFailed?: () => void,
) {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(initialCoordinates);
  const [state, setState] = useState<LocationState>(initialCoordinates ? "ready" : "idle");
  const [source, setSource] = useState<LocationSource>(initialCoordinates ? "stored" : null);
  const currentCoordinates = source === "current" || source === "stored" ? coordinates : null;

  const requestCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState("denied");
      onCurrentLocationFailed?.();
      onNotice("Location access is not supported by this browser.");
      return;
    }
    setCoordinates(null);
    setSource(null);
    setState("loading");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const current = { latitude: coords.latitude, longitude: coords.longitude };
        setCoordinates(current);
        setSource("current");
        try {
          await onCurrentCoordinates?.(current);
        } catch (error) {
          onNotice(error instanceof Error ? error.message : "Could not retrieve your current address.");
        } finally {
          setState("ready");
        }

        try {
          if (authenticatedFetch) {
            const response = await authenticatedFetch("/api/users/location", {
              method: "PUT",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(current),
            });
            if (!response.ok) throw new Error("Could not save your location.");
          }
          if (!onCurrentCoordinates) onNotice("Your current location was saved for nearby alerts.");
        } catch (error) {
          onNotice(error instanceof Error ? error.message : "Could not save your location.");
        }
      },
      () => {
        setState("denied");
        onCurrentLocationFailed?.();
        onNotice("Location permission was denied. Allow location access in your browser settings and try again.");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, [authenticatedFetch, onCurrentCoordinates, onCurrentLocationFailed, onNotice]);

  function selectCoordinates(nextCoordinates: Coordinates) {
    setCoordinates(nextCoordinates);
    setSource("place");
    setState("ready");
  }

  function clearCoordinates() {
    setCoordinates(null);
    setSource(null);
    setState("idle");
  }

  return { coordinates, currentCoordinates, state, source, requestCurrentLocation, selectCoordinates, clearCoordinates };
}
