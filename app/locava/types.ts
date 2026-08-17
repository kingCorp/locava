export type Report = {
  id: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  locationLabel: string;
  createdAt: string;
  expiresAt: string;
  distanceKm?: number;
  isOwner: boolean;
  isExpired: boolean;
};

export type Coordinates = { latitude: number; longitude: number };
export type LocationState = "idle" | "loading" | "ready" | "denied";
export type LocationSource = "current" | "stored" | "place" | null;
export type PlaceSuggestion = {
  placeId: string;
  text: string;
  mainText: string;
  secondaryText: string;
};
export type User = { id: string; email: string };
export type ApiResponse<T> = {
  data: T | null;
  errors: unknown;
  isSuccessful: boolean;
  message: string;
  statusCode: string;
};
