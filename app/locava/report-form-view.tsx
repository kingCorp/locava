import type { FormEvent } from "react";
import type { LocationSource, LocationState, PlaceSuggestion } from "./types";

type Props = {
  title: string;
  description: string;
  locationLabel: string;
  locationState: LocationState;
  locationSource: LocationSource;
  suggestions: PlaceSuggestion[];
  isPlaceSearchActive: boolean;
  isPlaceSearchLoading: boolean;
  isSubmitting: boolean;
  notice: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onLocationLabelChange: (value: string) => void;
  onLocationFocus: () => void;
  onSelectPlace: (suggestion: PlaceSuggestion) => void;
  onRequestLocation: () => void;
  onSubmit: (event: FormEvent) => void;
  onBack: () => void;
};

export function ReportFormView(props: Props) {
  const {
    title,
    description,
    locationLabel,
    locationState,
    locationSource,
    suggestions,
    isPlaceSearchActive,
    isPlaceSearchLoading,
    isSubmitting,
    notice,
    onTitleChange,
    onDescriptionChange,
    onLocationLabelChange,
    onLocationFocus,
    onSelectPlace,
    onRequestLocation,
    onSubmit,
    onBack,
  } = props;
  return (
    <section className="report-page">
      <button className="back-button" onClick={onBack}>
        ← Back to updates
      </button>
      <div className="form-layout">
        <div className="form-intro">
          <p className="eyebrow">Share what you see</p>
          <h1>Report a location</h1>
          <p>
            Help people nearby with a clear, current update. Your report will
            automatically expire after one hour.
          </p>
        </div>
        <form className="report-form" onSubmit={onSubmit}>
          <label>
            Title
            <input
              className="placeholder:text-[13px]"
              maxLength={70}
              required
              placeholder="e.g. Traffic building up near the junction"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
            />
            <small>{title.length}/70</small>
          </label>
          <label>
            What’s happening? <span className="optional-label">Optional</span>
            <textarea
              className="placeholder:text-[13px]"
              maxLength={300}
              rows={2}
              placeholder="Add a clear, useful description if needed…"
              value={description}
              onChange={(event) => onDescriptionChange(event.target.value)}
            />
            <small>{description.length}/300</small>
          </label>
          <PlaceField
            label={locationLabel}
            suggestions={suggestions}
            isActive={isPlaceSearchActive}
            isLoading={isPlaceSearchLoading}
            locationState={locationState}
            locationSource={locationSource}
            onChange={onLocationLabelChange}
            onFocus={onLocationFocus}
            onSelect={onSelectPlace}
            onRequestLocation={onRequestLocation}
          />
          {notice && <p className="notice error">{notice}</p>}
          <button
            disabled={isSubmitting}
            className="primary-button publish-button"
            type="submit"
          >
            {isSubmitting ? "Publishing…" : "Publish for 1 hour"} <span>→</span>
          </button>
        </form>
      </div>
    </section>
  );
}

function PlaceField({
  label,
  suggestions,
  isActive,
  isLoading,
  locationState,
  locationSource,
  onChange,
  onFocus,
  onSelect,
  onRequestLocation,
}: {
  label: string;
  suggestions: PlaceSuggestion[];
  isActive: boolean;
  isLoading: boolean;
  locationState: LocationState;
  locationSource: LocationSource;
  onChange: (value: string) => void;
  onFocus: () => void;
  onSelect: (suggestion: PlaceSuggestion) => void;
  onRequestLocation: () => void;
}) {
  const isLocating = locationState === "loading";
  const hasCurrentLocation = locationSource === "current";
  const locationButtonLabel = isLocating
    ? "Finding your current location"
    : hasCurrentLocation
      ? "Update current location"
      : "Use current location";

  return (
    <div className="place-field">
      <label htmlFor="location-name">Location name</label>
      <div className="place-input-wrap">
        <input
          className="placeholder:text-[13px]"
          id="location-name"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls="place-suggestions"
          autoComplete="off"
          maxLength={120}
          required
          placeholder="Search an area, street, or landmark"
          value={label}
          onFocus={onFocus}
          onChange={(event) => onChange(event.target.value)}
        />
        {isLoading && (
          <span className="place-spinner" aria-label="Finding locations" />
        )}
        <button
          className={`current-location-button ${hasCurrentLocation ? "active" : ""}`}
          type="button"
          disabled={isLocating}
          aria-label={locationButtonLabel}
          title={
            locationState === "denied"
              ? "Location unavailable. You can search manually."
              : locationButtonLabel
          }
          onClick={onRequestLocation}
        >
          {isLocating ? (
            <span className="current-location-spinner" aria-hidden="true" />
          ) : (
            <CurrentLocationIcon />
          )}
        </button>
      </div>
      {isActive && suggestions.length > 0 && (
        <div
          id="place-suggestions"
          className="place-suggestions"
          role="listbox"
        >
          {suggestions.map((suggestion) => (
            <button
              type="button"
              role="option"
              aria-selected="false"
              key={suggestion.placeId}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onSelect(suggestion)}
            >
              <span className="suggestion-pin">⌖</span>
              <span>
                <b>{suggestion.mainText}</b>
                <small>{suggestion.secondaryText}</small>
              </span>
            </button>
          ))}
          <div className="google-attribution">
            Powered by <b>Google</b>
          </div>
        </div>
      )}
    </div>
  );
}

function CurrentLocationIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="3.25"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="12"
        r="7.25"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12 2v3M12 19v3M2 12h3M19 12h3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
