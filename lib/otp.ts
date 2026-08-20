import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_TTL_SECONDS = 60 * 60;
export const OTP_TTL_MS = OTP_TTL_SECONDS * 1000;

function pepper() {
  const value = process.env.OTP_PEPPER;
  if (!value || value.length < 32) throw new Error("OTP_PEPPER must contain at least 32 characters");
  return value;
}

export function createOtp() {
  return randomInt(100_000, 1_000_000).toString();
}

export function hashOtp(email: string, code: string) {
  return createHmac("sha256", pepper()).update(`${email}:${code}`).digest("hex");
}

export function otpMatches(email: string, code: string, expectedHash: string) {
  const actual = Buffer.from(hashOtp(email, code), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
