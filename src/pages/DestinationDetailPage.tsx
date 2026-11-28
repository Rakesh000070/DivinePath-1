import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Lightbulb,
  MapPin,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { OdishaDestinationsMap } from '@/src/components/maps/OdishaDestinationsMap';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Card, DestinationCard } from '@/src/components/ui/Card';
import { DestinationImage } from '@/src/components/ui/DestinationImage';
import { Alert, EmptyState, ErrorState, LoadingState } from '@/src/components/ui/Feedback';
import { PageContainer, SectionHeader } from '@/src/components/ui/Typography';
import { DestinationWeatherCard } from '@/src/components/weather/DestinationWeatherCard';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useTripDraft } from '@/src/lib/tripDraft';
import {
  DestinationServiceError,
  fetchDestinationBySlug,
} from '@/src/services/destinationService';
import { resolveDestinationCoordinates } from '@/src/services/externalDataService';
import type { Destination } from '@/src/types/destination';
import type { MapStopPoint } from '@/src/types/externalData';

export function DestinationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isInDraft, addDestination, removeDestination } = useTripDraft();

  const [destination, setDestination] = useState<Destination | null>(null);
  const [nearbyDestinations, setNearbyDestinations] = useState<Destination[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [retryToken, setRetryToken] = useState(0);

  useDocumentTitle(
    status === 'ready' && destination
      ? destination.name
      : status === 'not-found'
        ? 'Destination Not Found'
        : 'Destination Guide',
  );

  useEffect(() => {
    if (!slug) {
      setDestination(null);
      setNearbyDestinations([]);
      setStatus('not-found');
      return;
    }

    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');

    fetchDestinationBySlug(slug, { signal: controller.signal })
      .then((result) => {
        if (!result.destination) {
          setDestination(null);
          setNearbyDestinations([]);
          setStatus('not-found');
          return;
        }

        if (result.resolvedFromAlias) {
          navigate(`/destinations/${result.destination.slug}`, { replace: true });
        }

        setDestination(result.destination);
        setNearbyDestinations(result.nearbyDestinations);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof DestinationServiceError
            ? err.message
            : 'Unable to load this destination guide right now. Please try again.';
        setErrorMessage(message);
        setStatus('error');
      });

    return () => controller.abort();
  }, [slug, retryToken, navigate]);

  if (status === 'loading') {
    return (
      <PageContainer className="py-8 sm:py-12">
        <LoadingState label="Loading destination guide..." cards={3} />
      </PageContainer>
    );
  }

  if (status === 'error') {
    return (
      <PageContainer narrow className="py-10 sm:py-14">
        <ErrorState
          title="Could not load this destination"
          description={errorMessage}
          onRetry={() => setRetryToken((count) => count + 1)}
          secondaryAction={
            <LinkButton to="/destinations" variant="secondary">
              Back to Explore Destinations
            </LinkButton>
          }
        />
      </PageContainer>
    );
  }

  if (status === 'not-found' || !destination) {
    return (
      <PageContainer narrow className="py-10 sm:py-14">
        <EmptyState
          title="Destination not found"
          description="We could not find an Odisha destination matching that address. It may have moved, or the link may contain a typo."
          icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
          action={
            <>
              <LinkButton to="/destinations" variant="primary">
                Explore all destinations
              </LinkButton>
              <LinkButton to="/" variant="secondary">
                Return to Home
              </LinkButton>
            </>
          }
        />
      </PageContainer>
    );
  }

  const addedToTrip = isInDraft(destination.slug);
  const singleStop: MapStopPoint = {
    slug: destination.slug,
    name: destination.name,
    region: destination.region,
    subtitle: destination.location,
    coordinates: resolveDestinationCoordinates(destination.slug, destination.coordinates),
  };

  function handleAddToTrip() {
    if (!destination) return;
    addDestination(destination.slug);
    navigate(`/plan-trip?add=${encodeURIComponent(destination.slug)}`);
  }

  return (
    <div>
      {/* Top breadcrumb & destination hero band */}
      <div className="border-b border-border-subtle bg-surface py-7 sm:py-9">
        <PageContainer className="space-y-4">
          <nav aria-label="Breadcrumb">
            <Link
              to="/destinations"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-terracotta-dark transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Explore Destinations
            </Link>
          </nav>

          <div className="grid items-start gap-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-charcoal-muted sm:text-sm">
                  <span>{destination.location}</span>
                  <span aria-hidden="true">·</span>
                  <Link
                    to={`/destinations?region=${destination.regionSlug}`}
                    className="hover:text-forest hover:underline underline-offset-4"
                  >
                    {destination.region}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <Link
                    to={`/destinations?category=${destination.category}`}
                    className="text-terracotta-dark hover:underline underline-offset-4"
                  >
                    {destination.categoryLabel}
                  </Link>
                </div>

                <h1 className="font-display text-2xl font-semibold leading-tight text-charcoal sm:text-3xl lg:text-4xl">
                  {destination.name}
                </h1>

                <p className="text-sm leading-relaxed text-charcoal-muted sm:text-base">
                  {destination.overview}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {addedToTrip ? (
                  <>
                    <LinkButton to="/plan-trip" variant="primary" size="md">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Added · Continue in Trip Planner
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </LinkButton>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => removeDestination(destination.slug)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove from trip
                    </Button>
                  </>
                ) : (
                  <Button variant="primary" size="md" onClick={handleAddToTrip}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add to My Trip
                  </Button>
                )}

                <LinkButton to="/budget" variant="text" size="md">
                  Budget overview
                </LinkButton>
              </div>
            </div>

            <figure className="space-y-2 lg:col-span-6">
              <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border-subtle">
                <DestinationImage
                  src={destination.image}
                  alt={destination.imageAlt}
                  fallbackTitle={destination.name}
                  fallbackSubtitle={destination.region}
                  aspectClass="aspect-[16/10]"
                  priority
                />
              </div>
              <figcaption className="text-xs leading-relaxed text-charcoal-muted">
                {destination.imageAttribution}
              </figcaption>
            </figure>
          </div>
        </PageContainer>
      </div>

      {/* Main Details: Attractions, Planning Snapshot, Seasonal Guidance, Travel Tips */}
      <PageContainer className="py-8 sm:py-10 space-y-10">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            {/* Key Attractions */}
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
                Key attractions
              </h2>
              <ul className="divide-y divide-border-subtle">
                {destination.attractions.map((attraction) => (
                  <li
                    key={attraction.name}
                    className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <Compass
                      className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-semibold text-charcoal">{attraction.name}</h3>
                      <p className="text-sm leading-relaxed text-charcoal-muted">
                        {attraction.summary}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Practical Travel Tips */}
            <Card className="space-y-3.5">
              <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
                Practical travel tips
              </h2>
              <ul className="space-y-2.5 text-sm leading-relaxed text-charcoal-muted">
                {destination.travelTips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5">
                    <Lightbulb
                      className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="space-y-5 lg:col-span-5">
            {/* Visit Duration, Seasonal Guidance & Budget Context */}
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
                Visit & seasonal guidance
              </h2>

              <dl className="divide-y divide-border-subtle text-sm">
                <div className="flex items-start gap-3 py-3 first:pt-0">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-charcoal">Suggested visit duration</dt>
                    <dd className="mt-0.5 text-charcoal-muted">{destination.suggestedDuration}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3">
                  <CalendarDays
                    className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="font-semibold text-charcoal">Seasonal guidance</dt>
                    <dd className="mt-0.5 leading-relaxed text-charcoal-muted">
                      {destination.seasonalGuidance}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3">
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-charcoal">Typical budget style</dt>
                    <dd className="mt-0.5 text-charcoal-muted">
                      {destination.budgetTierLabel} · {destination.travelStyle}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3 last:pb-0">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-charcoal">Location & district</dt>
                    <dd className="mt-0.5 text-charcoal-muted">
                      {destination.location} ({destination.region})
                    </dd>
                  </div>
                </div>
              </dl>
            </Card>

            <Alert tone="info" title="Verify current local schedules before travel">
              This guide intentionally avoids unverified live hotel availability, ticket prices,
              transport schedules, or daily opening hours. Always verify official temple or monument
              timings, sanctuary permits, and India Meteorological Department advisories closer to
              your trip.
            </Alert>
          </div>
        </div>

        {/* Location Map, Directions & Live Weather Forecast */}
        <section
          aria-labelledby="location-weather-heading"
          className="space-y-4 border-t border-border-subtle pt-8"
        >
          <SectionHeader
            headingId="location-weather-heading"
            eyebrow="Maps & Weather"
            title={`Location, route links & live weather for ${destination.name}`}
            description="Check landmark location, open Google Maps directions, and inspect current weather conditions with outdoor activity alternatives when available."
          />
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <OdishaDestinationsMap
                stops={[singleStop]}
                originLabel="Bhubaneswar, Odisha"
                heightClass="h-[320px] sm:h-[360px]"
                title={`Location & Directions · ${destination.name}`}
                subtitle={`Approximate landmark center in ${destination.location}. Open direct Google Maps directions from Bhubaneswar or customize your origin in Google Maps.`}
              />
            </div>
            <div className="lg:col-span-5">
              <DestinationWeatherCard
                slug={destination.slug}
                destinationName={destination.name}
                seasonalGuidance={destination.seasonalGuidance}
                days={3}
              />
            </div>
          </div>
        </section>

        {/* Nearby Destinations */}
        {nearbyDestinations.length > 0 && (
          <section
            aria-labelledby="nearby-destinations-heading"
            className="border-t border-border-subtle pt-8"
          >
            <SectionHeader
              headingId="nearby-destinations-heading"
              eyebrow="Pair With Nearby Stops"
              title={`Nearby destinations around ${destination.name}`}
              description="Combine closely located Odisha stops into a relaxed, realistic circuit."
              action={
                <LinkButton to="/destinations" variant="secondary" size="sm">
                  View all 12 destinations
                </LinkButton>
              }
            />
            <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
              {nearbyDestinations.map((nearby) => (
                <DestinationCard key={nearby.slug} destination={nearby} />
              ))}
            </div>
          </section>
        )}
      </PageContainer>
    </div>
  );
}
