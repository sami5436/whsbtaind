import type { Kind } from "./types";
import { parseDate } from "./format";

export type PlaceInput = {
  kind: Kind;
  name: string;
  rating: number;
  city: string | null;
  got: string | null;
  note: string | null;
  vibe: string | null;
  cuisine: string | null;
  price: string | null;
  visited_on: string;
};

/** Trims, caps length, and turns blanks into null so the DB never stores "". */
function optional(value: unknown, max = 200): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed === "" ? null : trimmed;
}

/**
 * Validates an untrusted request body. Returns the error message instead of
 * throwing, so the route can hand it straight back to the terminal.
 */
export function parsePlace(body: unknown): { ok: true; value: PlaceInput } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "expected a json object" };
  }
  const raw = body as Record<string, unknown>;

  const kind = raw.kind;
  if (kind !== "coffee" && kind !== "food") {
    return { ok: false, error: "kind must be coffee or food" };
  }

  const name = optional(raw.name, 120);
  if (!name) return { ok: false, error: "name is required" };

  const rating = Number(raw.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 10) {
    return { ok: false, error: "rating must be between 1 and 10" };
  }

  const visited = parseDate(typeof raw.visited_on === "string" ? raw.visited_on : "");
  if (!visited) return { ok: false, error: "could not read that date" };

  const price = optional(raw.price, 4);
  if (price && !/^\${1,4}$/.test(price)) {
    return { ok: false, error: "price must be $, $$, or $$$" };
  }

  return {
    ok: true,
    value: {
      kind,
      name,
      rating: Math.round(rating * 10) / 10,
      city: optional(raw.city, 80),
      got: optional(raw.got),
      note: optional(raw.note, 500),
      // kind-specific fields are dropped for the other kind rather than trusted
      vibe: kind === "coffee" ? optional(raw.vibe) : null,
      cuisine: kind === "food" ? optional(raw.cuisine, 80) : null,
      price: kind === "food" ? price : null,
      visited_on: visited,
    },
  };
}
