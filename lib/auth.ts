import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "./prisma";

const ACCESS_COOKIE = "locava_session";
const REFRESH_COOKIE = "locava_trusted_device";
const ACCESS_DURATION_SECONDS = 60 * 15;
const REFRESH_DURATION_SECONDS = 60 * 60 * 24 * 30;

export type SessionUser = { id: string; email: string };

function jwtKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters");
  return new TextEncoder().encode(secret);
}

function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}

async function signAccessToken(user: SessionUser) {
  return new SignJWT({ email: user.email })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_DURATION_SECONDS}s`)
    .sign(jwtKey());
}

async function setAccessCookie(user: SessionUser) {
  (await cookies()).set(ACCESS_COOKIE, await signAccessToken(user), cookieOptions(ACCESS_DURATION_SECONDS));
}

export async function createSession(user: SessionUser) {
  const refreshToken = randomBytes(32).toString("base64url");
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_DURATION_SECONDS * 1000),
    },
  });

  const store = await cookies();
  store.set(ACCESS_COOKIE, await signAccessToken(user), cookieOptions(ACCESS_DURATION_SECONDS));
  store.set(REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_DURATION_SECONDS));
}

export async function clearSession() {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashRefreshToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  store.set(ACCESS_COOKIE, "", cookieOptions(0));
  store.set(REFRESH_COOKIE, "", cookieOptions(0));
}

export async function getSession({ renew = true }: { renew?: boolean } = {}): Promise<SessionUser | null> {
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  if (accessToken) {
    try {
      const { payload } = await jwtVerify(accessToken, jwtKey(), { algorithms: ["HS256"] });
      if (payload.sub && typeof payload.email === "string") return { id: payload.sub, email: payload.email };
    } catch {
      // An expired access token can be renewed from a valid trusted-device token.
    }
  }

  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;
  const trustedDevice = await prisma.refreshToken.findFirst({
    where: { tokenHash: hashRefreshToken(refreshToken), revokedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, user: { select: { id: true, email: true } } },
  });

  if (!trustedDevice) {
    if (renew) {
      store.set(ACCESS_COOKIE, "", cookieOptions(0));
      store.set(REFRESH_COOKIE, "", cookieOptions(0));
    }
    return null;
  }

  const user = trustedDevice.user;
  if (renew) {
    await Promise.all([
      prisma.refreshToken.update({ where: { id: trustedDevice.id }, data: { lastUsedAt: new Date() } }),
      setAccessCookie(user),
    ]);
  }
  return user;
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const requestUrl = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? requestUrl.host;
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? requestUrl.protocol.replace(":", "");
  return origin === `${forwardedProto}://${forwardedHost}`;
}
