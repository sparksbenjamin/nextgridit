"use client";

import { memo } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup,
} from "react-simple-maps";
import { getLocation, locations } from "@/lib/site-data";

const geoUrl = "/states-10m.json";

type MapGeography = {
  rsmKey: string;
  properties: {
    name?: string;
  };
};

export const LocationAreaMap = memo(function LocationAreaMap({
  currentSlug,
}: {
  currentSlug: string;
}) {
  const currentLocation = getLocation(currentSlug);

  if (!currentLocation) {
    return null;
  }

  const visibleLocations = locations.filter(
    (location) =>
      location.slug === currentSlug ||
      currentLocation.nearbyCities.includes(location.city),
  );

  return (
    <div className="relative flex flex-col min-h-[320px] items-center justify-center overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4 self-start">
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-3/4 w-3/4 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[60px]"
        style={{ backgroundColor: "var(--hero-glow-two)" }}
      />

      <ComposableMap
        projection="geoAlbers"
        projectionConfig={{
          rotate: [81.0, -33.8, 0],
          scale: 4500,
        }}
        className="relative z-10 w-full max-w-[520px]"
      >
        <ZoomableGroup
          center={currentLocation.coordinates}
          zoom={3.1}
          minZoom={3.1}
          maxZoom={3.1}
        >
          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              (geographies as MapGeography[])
                .filter((geo) => geo.properties.name === "South Carolina")
                .map((geo) => (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    // R-144: the state outline is decoration. react-simple-maps
                    // gives every <path> tabIndex="0", which made it a keyboard
                    // stop with no role, no name, no handler and no focus ring.
                    // Pins are the only interactive elements on the map.
                    tabIndex={-1}
                    focusable="false"
                    aria-hidden="true"
                    fill="var(--accent-alt-soft)"
                    stroke="var(--accent-strong)"
                    strokeWidth={2}
                    style={{
                      default: { outline: "none" },
                      hover: { outline: "none" },
                      pressed: { outline: "none" },
                    }}
                  />
                ))
            }
          </Geographies>

          {visibleLocations.map((location) => {
            const isCurrent = location.slug === currentSlug;

            return (
              <Marker key={location.slug} coordinates={location.coordinates}>
                {isCurrent ? (
                  /* R-703: the current-city marker is decoration — it has no
                     destination. Its r=32 ring is fill="transparent", which still
                     counts as a painted fill for hit-testing, so its box sat on
                     top of neighbouring pins and a pointer click at a pin's centre
                     resolved to this circle instead of the anchor. Keep it drawn,
                     take it out of the hit-test. */
                  <g pointerEvents="none" aria-hidden="true">
                    <circle r={28} fill="var(--accent-soft)" opacity={0.3} />
                    <circle r={9} fill="var(--accent)" />
                    <circle
                      r={32}
                      fill="transparent"
                      stroke="var(--accent)"
                      strokeWidth={1.2}
                      strokeDasharray="4 4"
                    />
                  </g>
                ) : (
                  <a
                    href={`/service-areas/${location.slug}/`}
                    aria-label={`View ${location.city}, South Carolina service area`}
                  >
                    <title>{location.city}, South Carolina</title>
                    <circle r={10} fill="var(--accent-alt-soft)" opacity={0.28} />
                    <circle r={4.5} fill="var(--accent-alt)" opacity={0.85} className="cursor-pointer" />
                    {/* R-703: the outer ring is decoration. It is r=14 while the
                        closest pins sit ~10.7 units apart, so a neighbour's ring
                        covered this pin's own centre and a pointer click there
                        navigated to the wrong city. The ring stays drawn and
                        takes no hits; the filled circles below keep the target at
                        r=10 (still above the 24 px minimum at both breakpoints). */}
                    <circle
                      r={14}
                      fill="transparent"
                      stroke="var(--accent-alt)"
                      strokeWidth={0.8}
                      opacity={0.55}
                      className="cursor-pointer"
                      pointerEvents="none"
                    />
                  </a>
                )}
              </Marker>
            );
          })}
        </ZoomableGroup>
      </ComposableMap>

      {/* Batch 3a round 1 fix 9: the caption sits below the map, not
          over it. */}
      <div className="theme-terminal static mt-3 rounded-2xl p-4 text-xs">
        <p className="theme-copy mb-2 uppercase tracking-[0.18em]">
          Local Area
        </p>
        <div className="space-y-2">
          <p className="theme-copy">
            Highlighted: <span className="theme-accent">{currentLocation.city}</span>
          </p>
          <p className="theme-copy">
            County: <span className="theme-accent-strong">{currentLocation.county}</span>
          </p>
          <p className="theme-copy">
            Nearby: {currentLocation.nearbyCities.join(", ")}
          </p>
          <p className="theme-copy">
            Click a nearby city pin to switch maps.
          </p>
        </div>
      </div>
    </div>
  );
});
