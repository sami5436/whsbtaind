import type { Place } from "./types";
import { toCode } from "./types";
import { fmtRating, shortDate } from "./format";

/**
 * Two lines per entry instead of a padded table — a table wraps into soup on a
 * phone, and this stays readable at any width.
 */
export function renderPlace(place: Place): string[] {
  const meta = [
    place.city?.toLowerCase(),
    place.got?.toLowerCase(),
    place.cuisine?.toLowerCase(),
    place.price,
    place.vibe?.toLowerCase(),
    shortDate(place.visited_on),
  ].filter(Boolean);

  const lines = [
    `#${toCode(place.id)}  ${place.name.toLowerCase()} · ${fmtRating(place.rating)}`,
    `    ${meta.join(" · ")}`,
  ];

  if (place.note) lines.push(`    "${place.note}"`);
  return lines;
}

export function renderList(places: Place[], label: string): string[] {
  if (places.length === 0) {
    return ["", `  nothing logged for ${label} yet`, ""];
  }

  const avg =
    places.reduce((sum, place) => sum + place.rating, 0) / places.length;
  const out = [
    "",
    `  ${label} — ${places.length} ${places.length === 1 ? "place" : "places"}, avg ${avg.toFixed(1)}`,
    "",
  ];

  for (const place of places) {
    out.push(...renderPlace(place).map((line) => `  ${line}`));
    out.push("");
  }
  return out;
}
