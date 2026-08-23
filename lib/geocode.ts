export type Geocoded = { lat: number; lon: number; label: string };

const ENDPOINT = "https://nominatim.openstreetmap.org/search";

// Nominatim asks for an identifying User-Agent and rejects requests without one
const UA = "whsbtaind/1.0 (github.com/sami5436/whsbtaind)";

/**
 * Best-effort lookup. Returns null rather than throwing: a place with no pin is
 * still worth logging, so a geocoder hiccup must never fail the whole /add.
 */
export async function geocode(
  name: string,
  city: string | null,
): Promise<Geocoded | null> {
  // no city means fall back to the premise of the whole app
  const query = [name, city ?? "north dallas", "TX", "USA"].join(", ");
  const url = `${ENDPOINT}?q=${encodeURIComponent(query)}&format=jsonv2&limit=1`;

  try {
    const response = await fetch(url, {
      headers: { "user-agent": UA, accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return null;

    const results = (await response.json()) as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
    }>;
    const hit = results?.[0];
    if (!hit?.lat || !hit?.lon) return null;

    const lat = Number(hit.lat);
    const lon = Number(hit.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

    return { lat, lon, label: hit.display_name ?? query };
  } catch {
    return null;
  }
}
