import type { FormEvent } from "react";
import type {
  Coordinates,
  LocationSource,
  LocationState,
  PlaceSuggestion,
} from "./types";

type Props = {
  title: string;
  description: string;
  locationLabel: string;
  coordinates: Coordinates | null;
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
    coordinates,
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
              rows={5}
              placeholder="Add a clear, useful description if needed…"
              value={description}
              onChange={(event) => onDescriptionChange(event.target.value)}
            />
            <small>{description.length}/300</small>
          </label>
          <fieldset className="m-0 grid gap-4 border-0 p-0">
            <PlaceField
              label={locationLabel}
              suggestions={suggestions}
              isActive={isPlaceSearchActive}
              isLoading={isPlaceSearchLoading}
              onChange={onLocationLabelChange}
              onFocus={onLocationFocus}
              onSelect={onSelectPlace}
            />
            <div
              className="flex items-center gap-3 text-[10px] font-extrabold uppercase tracking-widest text-muted"
              aria-hidden="true"
            >
              <span className="h-px flex-1 bg-app-line" />
              <span>or</span>
              <span className="h-px flex-1 bg-app-line" />
            </div>
            <LocationBox
              coordinates={coordinates}
              state={locationState}
              source={locationSource}
              onRequest={onRequestLocation}
            />
          </fieldset>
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
  onChange,
  onFocus,
  onSelect,
}: {
  label: string;
  suggestions: PlaceSuggestion[];
  isActive: boolean;
  isLoading: boolean;
  onChange: (value: string) => void;
  onFocus: () => void;
  onSelect: (suggestion: PlaceSuggestion) => void;
}) {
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

function LocationBox({
  coordinates,
  state,
  source,
  onRequest,
}: {
  coordinates: Coordinates | null;
  state: LocationState;
  source: LocationSource;
  onRequest: () => void;
}) {
  const title =
    state === "loading"
      ? "Getting your location…"
      : source === "current"
        ? "Current location captured"
        : source === "place"
          ? "Suggested place selected"
          : state === "denied"
            ? "Location permission needed"
            : "Use your current location";
  const detail = coordinates
    ? `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`
    : state === "denied"
      ? "Enable location access in your browser settings, then try again."
      : "Allow Locava to use your current position for this report.";
  return (
    <div className={`location-box ${state === "ready" ? "ready" : ""}`}>
      <span className="locate-icon">⌖</span>
      <div>
        <b>{title}</b>
        <small>{detail}</small>
      </div>
      <button disabled={state === "loading"} type="button" onClick={onRequest}>
        {state === "loading"
          ? "Locating…"
          : source === "current"
            ? "Update"
            : "Allow"}
      </button>
    </div>
  );
}
