"use client";

import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Place } from "@/lib/types";
import { toCode } from "@/lib/types";
import { fmtRating, shortDate } from "@/lib/format";

// leaflet's default marker pulls in image assets and looks nothing like the
// rest of this. a div icon keeps it monochrome and asset-free.
function pin(kind: Place["kind"]) {
  const inner =
    kind === "coffee"
      ? "background:#111;border:2px solid #fff"
      : "background:#fff;border:2px solid #111";

  return L.divIcon({
    className: "",
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    popupAnchor: [0, -8],
    html: `<div style="width:14px;height:14px;border-radius:9999px;box-shadow:0 0 0 1px rgba(0,0,0,.25);${inner}"></div>`,
  });
}

/** Frames every pin, so the map lands on the places rather than on Texas. */
function MapBehaviour({ places }: { places: Place[] }) {
  const map = useMap();

  useEffect(() => {
    const points = places
      .filter((p) => p.lat !== null && p.lon !== null)
      .map((p) => [p.lat as number, p.lon as number] as [number, number]);

    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
  }, [map, places]);

  /*
   * The shell resizes every time the mobile keyboard opens or closes, and
   * leaflet paints grey bands over the new area until it is told the container
   * changed. Only the size is refreshed — re-fitting here would throw away
   * whatever the reader had panned to.
   */
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);

  return null;
}

export default function MapPanel({
  places,
  onClose,
}: {
  places: Place[];
  onClose: () => void;
}) {
  const pinned = places.filter((p) => p.lat !== null && p.lon !== null);
  const missing = places.length - pinned.length;

  // the overlay covers the terminal input, so escape has to be caught up here
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    // docked above the input rather than covering the screen, so the terminal
    // stays usable with the map open
    <div
      data-map
      className="flex h-[45%] max-h-[420px] min-h-[150px] shrink-0 flex-col border-t border-neutral-200 pt-3"
    >
      <div className="flex items-baseline justify-between gap-3 pb-2">
        <span>
          map — {pinned.length} pinned
          {missing > 0 ? (
            <span className="text-neutral-400">
              {" "}
              · {missing} unpinned, try /locate &lt;id&gt;
            </span>
          ) : null}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 shrink-0 px-2 py-1 text-neutral-400 underline underline-offset-4"
        >
          close
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden border border-neutral-200">
        {pinned.length === 0 ? (
          <p className="p-4 text-neutral-400">nothing has coordinates yet</p>
        ) : (
          <MapContainer
            center={[32.95, -96.75]}
            zoom={11}
            scrollWheelZoom
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapBehaviour places={pinned} />

            {pinned.map((place) => (
              <Marker
                key={place.id}
                position={[place.lat as number, place.lon as number]}
                icon={pin(place.kind)}
              >
                <Popup>
                  <span className="font-mono">
                    #{toCode(place.id)} {place.name.toLowerCase()} ·{" "}
                    {fmtRating(place.rating)}
                    <br />
                    <span className="text-neutral-500">
                      {[place.kind, place.city?.toLowerCase(), shortDate(place.visited_on)]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
}
