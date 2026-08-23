import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isUnlocked, LOCKED } from "@/lib/auth";
import { geocode } from "@/lib/geocode";

/** Retry the pin for one entry — for rows added before geocoding, or misses. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isUnlocked())) {
    return NextResponse.json(LOCKED, { status: 401 });
  }

  const { id } = await params;
  const numeric = Number(id);
  if (!Number.isInteger(numeric) || numeric < 1) {
    return NextResponse.json({ error: "bad id" }, { status: 400 });
  }

  const sql = db();
  const found = await sql`select name, city from places where id = ${numeric}`;
  if (found.length === 0) {
    return NextResponse.json({ error: "nothing with that id" }, { status: 404 });
  }

  const { name, city } = found[0] as { name: string; city: string | null };
  const pin = await geocode(name, city);
  if (!pin) {
    return NextResponse.json({ error: "could not find that on the map" }, { status: 404 });
  }

  await sql`update places set lat = ${pin.lat}, lon = ${pin.lon}, geo_label = ${pin.label}
            where id = ${numeric}`;

  return NextResponse.json({ located: { name, ...pin } });
}
