import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parsePlace } from "@/lib/validate";
import { isUnlocked, LOCKED } from "@/lib/auth";
import { geocode } from "@/lib/geocode";
import type { Place } from "@/lib/types";

// the log is small and always wants to be current
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  const filter = kind === "coffee" || kind === "food" ? kind : null;
  const sql = db();

  // `filter is null or kind = filter` keeps this to one query without
  // stitching SQL strings together
  const rows = await sql`
    select id, kind, name, rating::float8 as rating, city, got, note,
           vibe, cuisine, price, visited_on::text as visited_on,
           lat, lon, geo_label
    from places
    where ${filter}::text is null or kind = ${filter}
    order by visited_on desc, id desc`;

  return NextResponse.json({ places: rows as Place[] });
}

export async function POST(request: Request) {
  if (!(await isUnlocked())) {
    return NextResponse.json(LOCKED, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "body was not json" }, { status: 400 });
  }

  const parsed = parsePlace(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const p = parsed.value;
  // a missed lookup just means no pin; it never blocks the entry
  const pin = await geocode(p.name, p.city);

  const rows = await db()`
    insert into places (kind, name, rating, city, got, note, vibe, cuisine, price,
                        visited_on, lat, lon, geo_label)
    values (${p.kind}, ${p.name}, ${p.rating}, ${p.city}, ${p.got}, ${p.note},
            ${p.vibe}, ${p.cuisine}, ${p.price}, ${p.visited_on},
            ${pin?.lat ?? null}, ${pin?.lon ?? null}, ${pin?.label ?? null})
    returning id, kind, name, rating::float8 as rating, city, got, note,
              vibe, cuisine, price, visited_on::text as visited_on,
              lat, lon, geo_label`;

  return NextResponse.json({ place: rows[0] as Place }, { status: 201 });
}
