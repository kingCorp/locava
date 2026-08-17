import type { Metadata } from "next";
import { LocavaApp } from "./locava-app";

export const metadata: Metadata = {
  title: "Locava — What’s happening nearby",
  description: "Share and discover useful location updates around you, right now.",
};

export default function Home() {
  return <LocavaApp />;
}
