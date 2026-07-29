import { NextResponse } from "next/server";
import {
  clearSession,
  createSession,
  isAuthenticated,
} from "@/lib/auth";

export const runtime = "edge";

export async function GET() {
  return NextResponse.json({ authenticated: await isAuthenticated() });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const expected = process.env.APP_PASSWORD || "philly";

  if (
    typeof body.password !== "string" ||
    body.password.length > 100 ||
    body.password !== expected
  ) {
    return NextResponse.json(
      { error: "That password does not match." },
      { status: 401 }
    );
  }

  await createSession();
  return NextResponse.json({ authenticated: true });
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ authenticated: false });
}
