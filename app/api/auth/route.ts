import { NextResponse } from "next/server";
import { AUTH_COOKIE, isUnlocked, matches } from "@/lib/auth";

export const dynamic = "force-dynamic";

const A_YEAR = 60 * 60 * 24 * 365;

export async function GET() {
  return NextResponse.json({ unlocked: await isUnlocked() });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "body was not json" }, { status: 400 });
  }

  const passphrase = (body as { passphrase?: unknown })?.passphrase;
  if (typeof passphrase !== "string" || !matches(passphrase)) {
    return NextResponse.json({ error: "wrong passphrase" }, { status: 401 });
  }

  const response = NextResponse.json({ unlocked: true });
  // httpOnly so page scripts can never read the passphrase back out
  response.cookies.set(AUTH_COOKIE, passphrase, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: A_YEAR,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ unlocked: false });
  response.cookies.delete(AUTH_COOKIE);
  return response;
}
