import { cookies } from "next/headers";

const COOKIE_NAME = "philly_nest_session";
const ONE_WEEK_SECONDS = 60 * 60 * 24 * 7;

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function signature(payload) {
  const secret = process.env.SESSION_SECRET || "local-development-secret";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return bytesToHex(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload))
  );
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

export async function createSession() {
  const expiresAt = Math.floor(Date.now() / 1000) + ONE_WEEK_SECONDS;
  const payload = `v1.${expiresAt}`;
  const value = `${payload}.${await signature(payload)}`;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_WEEK_SECONDS,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function isAuthenticated() {
  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) return false;

  const [version, expiresAt, suppliedSignature] = value.split(".");
  if (version !== "v1" || !expiresAt || !suppliedSignature) return false;
  if (Number(expiresAt) < Math.floor(Date.now() / 1000)) return false;

  const expectedSignature = await signature(`${version}.${expiresAt}`);
  return constantTimeEqual(suppliedSignature, expectedSignature);
}
