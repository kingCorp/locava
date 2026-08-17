import type { Metadata } from "next";
import { FeedPage } from "../locava/feed-page";

export const metadata: Metadata = { title: "Recent updates — Locava" };

export default function HomePage() {
  return <FeedPage />;
}
