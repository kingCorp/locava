import nodemailer from "nodemailer";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function mailTransport() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  if (!host || !Number.isInteger(port) || !user || !pass) throw new Error("SMTP delivery is not configured");

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

export async function sendOtpEmail(email: string, code: string) {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is not configured");

  await mailTransport().sendMail({
    from,
    replyTo: from,
    to: email,
    subject: `${code} is your Locava sign-in code`,
    headers: {
      "Auto-Submitted": "auto-generated",
      "X-Auto-Response-Suppress": "All",
    },
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;color:#15231f"><h1 style="font-size:24px">Your Locava sign-in code</h1><p>Enter this one-time code to finish signing in:</p><p style="font-size:34px;font-weight:800;letter-spacing:8px;color:#157b5a">${code}</p><p style="color:#64746d">This code expires in 1 hour and can only be used once. If you did not request it, you can safely ignore this email.</p></div>`,
    text: `Your Locava sign-in code is ${code}. It expires in 1 hour and can only be used once. If you did not request it, you can safely ignore this email.`,
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]!);
}

export async function sendNearbyReportEmail(email: string, report: { id: string; title: string; locationLabel: string }, distanceKm: number, appUrl: string) {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is not configured");
  const reportUrl = `${appUrl}/reports/${report.id}`;
  await mailTransport().sendMail({
    from,
    to: email,
    subject: `New Locava report ${distanceKm.toFixed(1)} km away`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;color:#15231f"><h1 style="font-size:24px">New report near you</h1><h2>${escapeHtml(report.title)}</h2><p>${escapeHtml(report.locationLabel)} · ${distanceKm.toFixed(1)} km away</p><a href="${reportUrl}" style="display:inline-block;padding:12px 18px;background:#157b5a;color:white;text-decoration:none;border-radius:10px">View report</a></div>`,
    text: `${report.title} at ${report.locationLabel}, ${distanceKm.toFixed(1)} km away. View: ${reportUrl}`,
  });
}
