import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarRange,
  Compass,
  MapPin,
  MapPinned,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { DestinationImage } from '@/src/components/ui/DestinationImage';
import { Alert, Badge, EmptyState } from '@/src/components/ui/Feedback';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useTripDraft } from '@/src/lib/tripDraft';
import { getDestinationBySlugSync } from '@/src/services/destinationService';

const PLANNED_INPUTS = [
  {
    icon: MapPinned,
    title: 'Starting hub & travel circuit',
    description:
      'Choose your arrival gateway—such as Bhubaneswar, Puri, Berhampur, or Sambalpur—and combine nearby districts cleanly.',
  },
  {
    icon: CalendarRange,
    title: 'Trip duration & pace',
    description:
      'Balance short weekend itineraries or multi-day state loops without rushing between coastal, wetland, and Eastern Ghats stops.',
  },
  {
    icon: Compass,
    title: 'Interests & budget target',
    description:
      'Prioritize heritage temples, coastlines, wildlife sanctuaries, or craft villages while keeping estimated expenses transparent.',
  },
];

export function PlanTripPage() {
  useDocumentTitle('Plan My Trip');
  const [searchParams, setSearchParams] = useSearchParams();
  const { destinations, count, addDestination, removeDestination, clearAll } = useTripDraft();

  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [invalidNotice, setInvalidNotice] = useState<string | null>(null);

  // Accept incoming `?add=<slug>` handoff from Destination Discovery cards/detail pages
  useEffect(() => {
    const rawAdd = searchParams.get('add');
    if (!rawAdd) return;

    const matched = getDestinationBySlugSync(rawAdd);
    if (matched) {
      addDestination(matched.slug);
      setAddedNotice(`${matched.name} has been added to your Odisha trip plan.`);
      setInvalidNotice(null);
    } else {
      setInvalidNotice(
        `We could not find a destination matching "${rawAdd}" to add to your trip.`,
      );
      setAddedNotice(null);
    }

    const next = new URLSearchParams(searchParams);
    next.delete('add');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, addDestination]);

  const minTotalDays = destinations.reduce((sum, item) => sum + item.suggestedDaysMin, 0);
  const maxTotalDays = destinations.reduce((sum, item) => sum + item.suggestedDaysMax, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Trip Planner · Destination Shortlist Active"
        title="Plan your Odisha journey"
        description="Collect Odisha destinations as you explore, review suggested durations across your selected stops, and prepare your route for upcoming itinerary generation."
        actions={
          <>
            <LinkButton to="/destinations" variant="primary" size="md">
              Explore Destinations
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/budget" variant="secondary" size="md">
              View Budget Tool
            </LinkButton>
          </>
        }
      />

      <PageContainer className="py-8 sm:py-10 space-y-8">
        {addedNotice && (
          <Alert tone="success" title="Destination added to your trip">
            {addedNotice} You can keep adding more stops from Explore Destinations or remove any
            stop below.
          </Alert>
        )}

        {invalidNotice && (
          <Alert tone="error" title="Could not add requested destination">
            {invalidNotice}
          </Alert>
        )}

        {/* Selected Destinations Shortlist */}
        <section aria-labelledby="selected-destinations-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2
                id="selected-destinations-heading"
                className="font-display text-xl font-semibold text-charcoal sm:text-2xl"
              >
                Selected destinations {count > 0 ? `(${count})` : ''}
              </h2>
              {count > 0 && (
                <p className="text-sm text-charcoal-muted">
                  Combined suggested pace: approximately{' '}
                  <span className="font-medium text-charcoal">
                    {minTotalDays === maxTotalDays
                      ? `${minTotalDays} day${minTotalDays === 1 ? '' : 's'}`
                      : `${minTotalDays}–${maxTotalDays} days`}
                  </span>{' '}
                  across your selected stops (stored locally in this browser).
                </p>
              )}
            </div>

            {count > 0 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <LinkButton to="/destinations" variant="secondary" size="sm">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add more stops
                </LinkButton>
                <Button variant="text" size="sm" onClick={clearAll}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear all
                </Button>
              </div>
            )}
          </div>

          {count === 0 ? (
            <EmptyState
              title="No destinations added to your trip yet"
              description="Browse Odisha destinations and click Add to My Trip on any place to carry it directly into your trip-planning workflow."
              icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
              action={
                <LinkButton to="/destinations" variant="primary">
                  Browse Odisha destinations
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {destinations.map((destination, index) => (
                <Card
                  key={destination.slug}
                  padded={false}
                  className="flex flex-col overflow-hidden sm:flex-row"
                >
                  <Link
                    to={`/destinations/${destination.slug}`}
                    className="block sm:w-40 shrink-0"
                  >
                    <DestinationImage
                      src={destination.image}
                      alt={destination.imageAlt}
                      fallbackTitle={destination.name}
                      fallbackSubtitle={destination.region}
                      aspectClass="aspect-[16/10] sm:h-full sm:aspect-auto"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-charcoal-muted tabular-nums">
                        Stop {String(index + 1).padStart(2, '0')} · {destination.region}
                      </p>
                      <h3 className="font-display text-lg font-semibold leading-snug text-charcoal">
                        <Link
                          to={`/destinations/${destination.slug}`}
                          className="hover:text-forest hover:underline underline-offset-4"
                        >
                          {destination.name}
                        </Link>
                      </h3>
                      <p className="text-xs text-charcoal-muted">
                        {destination.location} · {destination.suggestedDuration} ·{' '}
                        {destination.budgetTierLabel}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
                      <Link
                        to={`/destinations/${destination.slug}`}
                        className="text-xs font-semibold text-forest hover:text-terracotta-dark transition-colors"
                      >
                        View guide
                      </Link>
                      <Button
                        variant="text"
                        size="sm"
                        aria-label={`Remove ${destination.name} from trip`}
                        onClick={() => removeDestination(destination.slug)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        <Alert tone="warning" title="AI itinerary generation is scheduled for an upcoming phase">
          Your selected destinations are saved locally in this browser session and ready to feed
          into the Trip Planner. Automated day-by-day AI itinerary generation and user account sync
          are intentionally deferred to a later phase—no simulated AI itineraries are generated here.
        </Alert>

        <section aria-labelledby="planner-roadmap-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="planner-roadmap-heading"
              className="font-display text-xl font-semibold text-charcoal sm:text-2xl"
            >
              What the full Trip Planner will add next
            </h2>
            <Badge tone="gold">Planned for upcoming phase</Badge>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {PLANNED_INPUTS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-ivory text-forest">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-charcoal">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-charcoal-muted">{item.description}</p>
                </Card>
              );
            })}
          </div>
        </section>
      </PageContainer>
    </div>
  );
}
