import { NextResponse } from "next/server";
import { apartmentIds, apartments } from "@/lib/apartments";
import { isAuthenticated } from "@/lib/auth";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const keyPrefix = () =>
  process.env.KEYVAL_PREFIX || "philly-nest-local-development";

function keyFor(apartmentId) {
  return `${keyPrefix()}-${apartmentId}`;
}

async function voterHash(clientId) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${keyPrefix()}:${clientId}`)
  );
  return Array.from(new Uint8Array(digest).slice(0, 6))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function readVoteState(apartmentId) {
  try {
    const response = await fetch(
      `https://api.keyval.org/get/${encodeURIComponent(keyFor(apartmentId))}`,
      { cache: "no-store" }
    );
    if (!response.ok) return { c: 0, v: [] };
    const payload = await response.json();
    const value = payload.val ?? payload.value ?? "null";
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    if (!parsed || !Array.isArray(parsed.v)) return { c: 0, v: [] };
    return { c: Number(parsed.c) || 0, v: parsed.v.slice(0, 8) };
  } catch {
    return { c: 0, v: [] };
  }
}

async function writeVoteState(apartmentId, state) {
  const value = encodeURIComponent(JSON.stringify(state));
  const response = await fetch(
    `https://api.keyval.org/set/${encodeURIComponent(
      keyFor(apartmentId)
    )}/${value}`,
    { cache: "no-store" }
  );
  if (!response.ok) throw new Error("Vote storage rejected the update.");
}

function publicState(state) {
  return {
    count: state.c,
    voters: state.v.map(([, name]) => name),
  };
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const states = await Promise.all(
    apartments.map(async (apartment) => [
      apartment.id,
      publicState(await readVoteState(apartment.id)),
    ])
  );
  return NextResponse.json({ votes: Object.fromEntries(states) });
}

export async function POST(request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const apartmentId = String(body.apartmentId || "");
  const clientId = String(body.clientId || "").slice(0, 80);
  const voterName = String(body.voterName || "")
    .trim()
    .replace(/[^\p{L}\p{N} .'-]/gu, "")
    .slice(0, 18);

  if (!apartmentIds.has(apartmentId) || clientId.length < 8 || !voterName) {
    return NextResponse.json(
      { error: "A valid building and voter name are required." },
      { status: 400 }
    );
  }

  const hash = await voterHash(clientId);
  const current = await readVoteState(apartmentId);
  const existingIndex = current.v.findIndex(([id]) => id === hash);
  let next;
  let voted;

  if (existingIndex >= 0) {
    next = {
      c: Math.max(0, current.c - 1),
      v: current.v.filter((_, index) => index !== existingIndex),
    };
    voted = false;
  } else {
    next = {
      c: current.c + 1,
      v: [[hash, voterName], ...current.v].slice(0, 8),
    };
    voted = true;
  }

  try {
    await writeVoteState(apartmentId, next);
    return NextResponse.json({
      apartmentId,
      voted,
      state: publicState(next),
    });
  } catch {
    return NextResponse.json(
      { error: "The vote could not be saved. Please try again." },
      { status: 503 }
    );
  }
}
