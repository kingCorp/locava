import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotificationSettingsPage } from "../../../locava/notification-settings-page";
import { getSession } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export const metadata: Metadata = { title: "Notification settings — Locava" };

export default async function NotificationSettingsRoute() {
  const user = await getSession({ renew: false });
  if (!user) redirect("/login");
  const preferences = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { emailNotifications: true, pushNotifications: true, notificationRadiusKm: true, locationUpdatedAt: true, latitude: true, longitude: true },
  });
  return <NotificationSettingsPage initialPreferences={{
    emailEnabled: preferences.emailNotifications,
    pushEnabled: preferences.pushNotifications,
    radiusKm: preferences.notificationRadiusKm,
    hasStoredLocation: Boolean(preferences.locationUpdatedAt && preferences.latitude != null && preferences.longitude != null),
  }} />;
}
