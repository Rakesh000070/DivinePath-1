import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, Route } from 'lucide-react';
import {
  ODISHA_DEFAULT_MAP_CENTER,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsMultiStopRouteUrl,
  buildGoogleMapsPlaceUrl,
  getEmbeddedMapsConfig,
} from '@/src/services/externalDataService';
import type { ExternalTravelMode, MapStopPoint } from '@/src/types/externalData';

const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

export interface OdishaDestinationsMapProps {
  stops: MapStopPoint[];
  originLabel?: string;
  travelMode?: ExternalTravelMode;
  heightClass?: string;
  title?: string;
  subtitle?: string;
}

function FitBoundsController({ stops }: { stops: MapStopPoint[] }) {
  const map = useMap();

  useEffect(() => {
    if (!map || stops.length === 0) return;

    if (stops.length === 1) {
      map.panTo(stops[0].coordinates);
      map.setZoom(11);
      return;
    }

    let north = -90;
    let south = 90;
    let east = -180;
    let west = 180;
    for (const stop of stops) {
      north = Math.max(north, stop.coordinates.lat);
      south = Math.min(south, stop.coordinates.lat);
      east = Math.max(east, stop.coordinates.lng);
      west = Math.min(west, stop.coordinates.lng);
    }
    map.fitBounds({ north, south, east, west }, 48);
  }, [map, stops]);

  return null;
}

function DestinationAdvancedPin({
  stop,
  index,
  isSelected,
  originLabel,
  travelMode,
  onSelect,
  onClose,
}: {
  stop: MapStopPoint;
  index: number;
  isSelected: boolean;
  originLabel?: string;
  travelMode?: ExternalTravelMode;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const placeUrl = buildGoogleMapsPlaceUrl(stop.name, stop.coordinates);
  const directionsUrl = buildGoogleMapsDirectionsUrl({
    origin: originLabel,
    destinationName: stop.name,
    destinationCoordinates: stop.coordinates,
    travelMode,
  });

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={stop.coordinates}
        title={`${stop.name} (${stop.region})`}
        onClick={onSelect}
      >
        <Pin
          background={isSelected ? '#A64B2A' : '#1E4D3B'}
          borderColor={isSelected ? '#6F2F18' : '#133326'}
          glyphColor="#FAF7F0"
          glyph={stop.dayLabel ? String(index + 1) : undefined}
          scale={isSelected ? 1.18 : 1.0}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="space-y-2 p-1 text-charcoal">
            <div>
              {stop.dayLabel && (
                <p className="font-mono text-[11px] font-semibold text-terracotta-dark">
                  {stop.dayLabel}
                </p>
              )}
              <p className="font-display text-sm font-semibold text-charcoal">{stop.name}</p>
              <p className="text-xs text-charcoal-muted">{stop.region}</p>
              {stop.subtitle && (
                <p className="mt-1 text-xs leading-snug text-charcoal-muted">{stop.subtitle}</p>
              )}
            </div>

            <p className="font-mono text-[11px] text-charcoal-muted tabular-nums">
              {stop.coordinates.lat.toFixed(4)}°N, {stop.coordinates.lng.toFixed(4)}°E
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-forest hover:underline"
              >
                <Navigation className="h-3 w-3" aria-hidden="true" />
                Directions
              </a>
              <span aria-hidden="true" className="text-border-strong">
                ·
              </span>
              <a
                href={placeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-forest hover:underline"
              >
                Google Maps
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              {stop.detailHref && (
                <>
                  <span aria-hidden="true" className="text-border-strong">
                    ·
                  </span>
                  <Link to={stop.detailHref} className="text-terracotta-dark hover:underline">
                    Guide
                  </Link>
                </>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function OdishaDestinationsMap({
  stops,
  originLabel,
  travelMode = 'driving',
  heightClass = 'h-[360px] sm:h-[420px]',
  title = 'Interactive Odisha Map & Route Links',
  subtitle,
}: OdishaDestinationsMapProps) {
  const mapsConfig = useMemo(() => getEmbeddedMapsConfig(), []);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    stops.length === 1 ? stops[0].slug : null,
  );
  const [embedUnavailable, setEmbedUnavailable] = useState(false);

  useEffect(() => {
    const handleQuotaOrAuthError = () => {
      setEmbedUnavailable(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaOrAuthError);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaOrAuthError);
    };
  }, []);

  const defaultCenter = stops[0]?.coordinates ?? ODISHA_DEFAULT_MAP_CENTER;
  const defaultZoom = stops.length === 1 ? 11 : 7;

  const multiStopRouteUrl = useMemo(
    () =>
      buildGoogleMapsMultiStopRouteUrl({
        origin: originLabel,
        stops,
        travelMode,
      }),
    [originLabel, stops, travelMode],
  );

  const showInteractiveEmbed = mapsConfig.isConfigured && !embedUnavailable && stops.length > 0;

  return (
    <section
      aria-label={title}
      className="space-y-4 rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-charcoal sm:text-xl">
            <MapPin className="h-4.5 w-4.5 text-forest shrink-0" aria-hidden="true" />
            {title}
          </h3>
          <p className="text-xs leading-relaxed text-charcoal-muted sm:text-sm">
            {subtitle ??
              'Approximate landmark coordinates for route orientation. Click any marker for place links and directions.'}
          </p>
        </div>

        {multiStopRouteUrl && (
          <a
            href={multiStopRouteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-forest/35 bg-ivory px-3.5 text-xs font-semibold text-forest transition-colors hover:bg-forest hover:text-ivory"
          >
            <Route className="h-3.5 w-3.5" aria-hidden="true" />
            {stops.length > 1 ? 'Open Multi-Stop Route' : 'Get Directions in Google Maps'}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      {/* Interactive Google Map when configured & healthy, otherwise graceful external-link fallback */}
      {showInteractiveEmbed ? (
        <div
          className={`relative w-full overflow-hidden rounded-[var(--radius-md)] border border-border-subtle ${heightClass}`}
        >
          <APIProvider
            apiKey={mapsConfig.apiKey}
            libraries={['marker']}
            language="en"
            region="IN"
            onError={() => setEmbedUnavailable(true)}
          >
            <GoogleMap
              mapId={mapsConfig.mapId}
              defaultCenter={defaultCenter}
              defaultZoom={defaultZoom}
              gestureHandling="cooperative"
              streetViewControl={false}
              internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
              style={{ width: '100%', height: '100%' }}
            >
              <FitBoundsController stops={stops} />
              {stops.map((stop, idx) => (
                <DestinationAdvancedPin
                  key={`${stop.slug}-${idx}`}
                  stop={stop}
                  index={idx}
                  isSelected={selectedSlug === stop.slug}
                  originLabel={originLabel}
                  travelMode={travelMode}
                  onSelect={() => setSelectedSlug(stop.slug)}
                  onClose={() => setSelectedSlug(null)}
                />
              ))}
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-border-subtle bg-ivory/55 p-4">
          <p className="text-xs leading-relaxed text-charcoal-muted">
            {embedUnavailable
              ? 'Embedded interactive map is temporarily unavailable due to a map provider error or quota limit. Use the direct Google Maps location and route links below—your itinerary and planner remain fully usable.'
              : 'Interactive embedded map preview is inactive until VITE_GOOGLE_MAPS_API_KEY is configured with HTTP referrer restrictions. Direct external Google Maps location and directions links remain available below.'}
          </p>

          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {stops.map((stop, idx) => {
              const placeUrl = buildGoogleMapsPlaceUrl(stop.name, stop.coordinates);
              const dirUrl = buildGoogleMapsDirectionsUrl({
                origin: originLabel,
                destinationName: stop.name,
                destinationCoordinates: stop.coordinates,
                travelMode,
              });

              return (
                <li
                  key={`fallback-stop-${stop.slug}-${idx}`}
                  className="flex flex-col justify-between gap-2 rounded-[var(--radius-sm)] border border-border-subtle bg-surface p-3"
                >
                  <div>
                    {stop.dayLabel && (
                      <p className="font-mono text-[11px] font-semibold text-terracotta-dark">
                        {stop.dayLabel}
                      </p>
                    )}
                    <p className="text-sm font-semibold text-charcoal">{stop.name}</p>
                    <p className="text-xs text-charcoal-muted">{stop.region}</p>
                    <p className="mt-1 font-mono text-[11px] text-charcoal-muted tabular-nums">
                      {stop.coordinates.lat.toFixed(4)}°N, {stop.coordinates.lng.toFixed(4)}°E
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold">
                    <a
                      href={placeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-forest hover:underline"
                    >
                      View Map
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <a
                      href={dirUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-terracotta-dark hover:underline"
                    >
                      <Navigation className="h-3 w-3" aria-hidden="true" />
                      Directions
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Always-available compact external destination map links bar */}
      {showInteractiveEmbed && stops.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border-subtle pt-3 text-xs text-charcoal-muted">
          <span className="font-semibold text-charcoal">External map links:</span>
          {stops.slice(0, 6).map((stop, idx) => (
            <a
              key={`ext-link-${stop.slug}-${idx}`}
              href={buildGoogleMapsPlaceUrl(stop.name, stop.coordinates)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-forest hover:underline"
            >
              {stop.name}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
