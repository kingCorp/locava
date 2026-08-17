import { useCallback, useState } from "react";
import type { Coordinates, LocationSource, LocationState } from "./types";

export function useLocation(onNotice: (message: string) => void) {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [state, setState] = useState<LocationState>("idle");
  const [source, setSource] = useState<LocationSource>(null);
  const currentCoordinates = source === "current" ? coordinates : null;

  const requestCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState("denied");
      onNotice("Location access is not supported by this browser.");
      return;
    }
    setCoordinates(null);
    setSource(null);
    setState("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCoordinates({ latitude: coords.latitude, longitude: coords.longitude });
        setSource("current");
        setState("ready");
        onNotice("Your current location will be used for this report.");
      },
      () => {
        setState("denied");
        onNotice("Location permission was denied. Allow location access in your browser settings and try again.");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, [onNotice]);

  function selectCoordinates(nextCoordinates: Coordinates) {
    setCoordinates(nextCoordinates);
    setSource("place");
    setState("ready");
  }

  return { coordinates, currentCoordinates, state, source, requestCurrentLocation, selectCoordinates };
}
