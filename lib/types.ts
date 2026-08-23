export type Kind = "coffee" | "food";

export type Place = {
  id: number;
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
  lat: number | null;
  lon: number | null;
  geo_label: string | null;
};

/** Entries are addressed by a short base36 code so `/remove 1f` stays typeable. */
export function toCode(id: number): string {
  return id.toString(36);
}

export function fromCode(code: string): number | null {
  const body = code.trim().replace(/^#/, "");
  // parseInt happily ignores trailing junk, so "5oops" would delete #5
  if (!/^[0-9a-z]+$/i.test(body)) return null;

  const id = parseInt(body, 36);
  return Number.isInteger(id) && id > 0 ? id : null;
}
