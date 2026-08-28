"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ReportFormView } from "./report-form-view";
import type { ApiResponse, Coordinates, PlaceSuggestion, Report } from "./types";
import { useAuthenticatedFetch } from "./use-authenticated-fetch";
import { useLocation } from "./use-location";
import { usePlaceSearch } from "./use-place-search";

export function NewReportPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const previousLocationLabelRef = useRef("");
  const router = useRouter();
  const authenticatedFetch = useAuthenticatedFetch();

  async function resolveCurrentAddress(coordinates: Coordinates) {
    try {
      const response = await authenticatedFetch("/api/places/reverse-geocode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(coordinates),
      });
      const result = (await response.json()) as ApiResponse<{ address: string }>;
      if (!response.ok || !result.data?.address) throw new Error(result.message || "Could not find your current address.");
      setLocationLabel(result.data.address);
      setNotice("");
    } catch (error) {
      setLocationLabel("");
      throw error instanceof Error ? error : new Error("Could not find your current address.");
    } finally {
      setIsResolvingAddress(false);
    }
  }

  function resetCurrentAddressLookup() {
    setIsResolvingAddress(false);
    setLocationLabel(previousLocationLabelRef.current);
  }

  const location = useLocation(setNotice, authenticatedFetch, null, resolveCurrentAddress, resetCurrentAddressLookup);
  const places = usePlaceSearch({
    locationLabel,
    currentCoordinates: location.currentCoordinates,
    authenticatedFetch,
    onLabelChange: setLocationLabel,
    onPlaceSelected: location.selectCoordinates,
    onNotice: setNotice,
  });

  function requestCurrentLocation() {
    previousLocationLabelRef.current = locationLabel;
    setIsResolvingAddress(true);
    setLocationLabel("Finding current address…");
    places.clearSuggestions();
    location.requestCurrentLocation();
  }

  function changeLocationLabel(value: string) {
    if (location.source) location.clearCoordinates();
    places.changeLabel(value);
  }

  async function createReport(event: FormEvent) {
    event.preventDefault();
    if (isResolvingAddress) {
      setNotice("Please wait while we find the address for your current location.");
      return;
    }
    if (!location.coordinates) {
      setNotice("Select a suggested place or use your current location before publishing.");
      return;
    }
    const resolvedLocationLabel = locationLabel.trim();
    if (!resolvedLocationLabel) {
      setNotice("Choose a location with an address before publishing.");
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await authenticatedFetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          locationLabel: resolvedLocationLabel,
          latitude: location.coordinates.latitude,
          longitude: location.coordinates.longitude,
        }),
      });
      const result = (await response.json()) as ApiResponse<{ report: Report }>;
      if (!response.ok || !result.data?.report) throw new Error(result.message || "Could not publish this update.");
      router.push(`/reports/${result.data.report.id}`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not publish this update.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ReportFormView
      title={title}
      description={description}
      locationLabel={locationLabel}
      locationState={location.state}
      locationSource={location.source}
      suggestions={places.suggestions}
      isPlaceSearchActive={places.isActive}
      isPlaceSearchLoading={places.isLoading}
      isSubmitting={isSubmitting || isResolvingAddress}
      notice={notice}
      onTitleChange={setTitle}
      onDescriptionChange={setDescription}
      onLocationLabelChange={changeLocationLabel}
      onLocationFocus={places.beginSearch}
      onSelectPlace={(suggestion: PlaceSuggestion) => void places.selectPlace(suggestion)}
      onRequestLocation={requestCurrentLocation}
      onSubmit={(event) => void createReport(event)}
      onBack={() => router.push("/")}
    />
  );
}
