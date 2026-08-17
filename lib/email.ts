import { Resend } from "resend";

export async function sendOtpEmail(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Email delivery is not configured");

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: `${code} is your Locava sign-in code`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;color:#15231f"><h1 style="font-size:24px">Your Locava code</h1><p>Enter this one-time code to finish signing in:</p><p style="font-size:34px;font-weight:800;letter-spacing:8px;color:#157b5a">${code}</p><p style="color:#64746d">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p></div>`,
    text: `Your Locava sign-in code is ${code}. It expires in 10 minutes.`,
  });
  if (error) throw new Error(error.message);
}
