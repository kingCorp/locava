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
    to: email,
    subject: `${code} is your Locava sign-in code`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;color:#15231f"><h1 style="font-size:24px">Your Locava code</h1><p>Enter this one-time code to finish signing in:</p><p style="font-size:34px;font-weight:800;letter-spacing:8px;color:#157b5a">${code}</p><p style="color:#64746d">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p></div>`,
    text: `Your Locava sign-in code is ${code}. It expires in 10 minutes.`,
  });
}
