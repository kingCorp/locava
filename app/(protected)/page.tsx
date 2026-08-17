import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FeedPage } from "../locava/feed-page";
import { getSession } from "../../lib/auth";
import { prisma } from "../../lib/prisma";

export const metadata: Metadata = { title: "Recent updates — Locava" };

export default async function HomePage() {
  const session = await getSession({ renew: false });
  if (!session) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { latitude: true, longitude: true, pushNotifications: true },
  });
  const storedLocation = user?.latitude != null && user.longitude != null
    ? { latitude: user.latitude, longitude: user.longitude }
    : null;
  return <FeedPage initialCoordinates={storedLocation} initialPushEnabled={user?.pushNotifications ?? false} />;
}
