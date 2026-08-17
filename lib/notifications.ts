import webPush from "web-push";
import type { Report } from "../generated/prisma/client";
import { sendNearbyReportEmail } from "./email";
import { distanceInKm } from "./geo";
import { prisma } from "./prisma";

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return false;
  webPush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

export async function notifyNearbyUsers(report: Report, appUrl: string) {
  const maxRadiusKm = 50;
  const latitudeDelta = maxRadiusKm / 111;
  const longitudeDelta = maxRadiusKm / Math.max(30, 111 * Math.cos(report.latitude * Math.PI / 180));
  const recipients = await prisma.user.findMany({
    where: {
      id: { not: report.userId },
      latitude: { gte: report.latitude - latitudeDelta, lte: report.latitude + latitudeDelta },
      longitude: { gte: report.longitude - longitudeDelta, lte: report.longitude + longitudeDelta },
      locationUpdatedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60_000) },
    },
    include: { pushSubscriptions: true },
  });
  const canPush = configureWebPush();
  await Promise.allSettled(recipients.flatMap((recipient) => {
    if (recipient.latitude === null || recipient.longitude === null) return [];
    const distanceKm = distanceInKm(report, { latitude: recipient.latitude, longitude: recipient.longitude });
    if (distanceKm > recipient.notificationRadiusKm) return [];
    const tasks: Promise<unknown>[] = [];
    if (recipient.emailNotifications) tasks.push(sendNearbyReportEmail(recipient.email, report, distanceKm, appUrl));
    if (canPush && recipient.pushNotifications) tasks.push(...recipient.pushSubscriptions.map((subscription) => sendPush(subscription, report, distanceKm)));
    return tasks;
  }));
}

async function sendPush(subscription: { id: string; endpoint: string; p256dh: string; auth: string }, report: Report, distanceKm: number) {
  try {
    await webPush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify({ title: "New report near you", body: `${report.title} · ${distanceKm.toFixed(1)} km away`, url: `/reports/${report.id}` }),
      { TTL: 3600, urgency: "high" },
    );
  } catch (error) {
    const statusCode = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
    if (statusCode === 404 || statusCode === 410) await prisma.pushSubscription.delete({ where: { id: subscription.id } });
    else throw error;
  }
}
