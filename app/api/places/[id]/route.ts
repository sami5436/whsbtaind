import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numeric = Number(id);
  if (!Number.isInteger(numeric) || numeric < 1) {
    return NextResponse.json({ error: "bad id" }, { status: 400 });
  }

  const rows = await db()`delete from places where id = ${numeric} returning name, kind`;
  if (rows.length === 0) {
    return NextResponse.json({ error: "nothing with that id" }, { status: 404 });
  }

  return NextResponse.json({ removed: rows[0] });
}
