import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Route,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { Button, LinkButton } from '@/src/components/ui/Button';
import {
  Alert,
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/src/components/ui/Feedback';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useAuth } from '@/src/lib/authContext';
import {
  ACCOMMODATION_OPTIONS,
  BUDGET_FLEXIBILITY_OPTIONS,
  BUDGET_SCOPE_OPTIONS,
  COMPANION_OPTIONS,
  INTEREST_OPTIONS,
  PACE_OPTIONS,
  PRIORITY_BALANCE_OPTIONS,
  TRANSPORT_COST_BASIS_OPTIONS,
  TRANSPORT_MODE_OPTIONS,
  formatInrAmount,
  getOptionLabel,
} from '@/src/lib/tripPlannerValidation';
import { getDestinationBySlugSync } from '@/src/services/destinationService';
import {
  buildGoogleMapsMultiStopRouteUrl,
  buildGoogleMapsPlaceUrl,
  mapPlannerTransportToDirectionsMode,
  resolveDestinationCoordinates,
} from '@/src/services/externalDataService';
import {
  deleteMyItinerary,
  duplicateMyItinerary,
  listMyItineraries,
} from '@/src/services/itineraryService';
import { ApiClientError, type PersistenceMode } from '@/src/types/auth';
import type { SavedItinerary } from '@/src/types/itinerary';

function formatSavedDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function resolveDestinationNames(slugs: string[]): string[] {
  return slugs.map((slug) => getDestinationBySlugSync(slug)?.name ?? slug);
}

function sanitizeFileSlug(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'odisha-itinerary';
}

function buildPlainTextBrief(trip: SavedItinerary): string {
  const destinationNames = resolveDestinationNames(trip.destinationSlugs);
  const interests = trip.style.interests.map((slug) => getOptionLabel(INTEREST_OPTIONS, slug));
  const timingLine =
    trip.timingMode === 'dates' && trip.startDate && trip.endDate
      ? `${trip.startDate} to ${trip.endDate} (${trip.durationDays} days)`
      : `${trip.durationDays} day${trip.durationDays === 1 ? '' : 's'} (flexible dates)`;

  const lines: string[] = [
    'ODISHA EXPLORER AI — SAVED TRIP BRIEF',
    '==================================================',
    `Trip Title: ${trip.title}`,
    `Status: ${trip.status.toUpperCase()}`,
    `Last Updated: ${formatSavedDate(trip.updatedAt)}`,
    '',
    '01. BASIC INFORMATION',
    '--------------------------------------------------',
    `Starting City: ${trip.startingCity}`,
    `Destinations: ${destinationNames.length > 0 ? destinationNames.join(', ') : 'Custom route'}`,
    ...(trip.customDestinationNotes ? [`Destination Notes: ${trip.customDestinationNotes}`] : []),
    `Timing: ${timingLine}`,
    `Travelers: ${trip.travelers.adults} adult(s), ${trip.travelers.children} child(ren)`,
    '',
    '02. BUDGET & ACCOMMODATION',
    '--------------------------------------------------',
    `Budget: ${formatInrAmount(String(trip.budget.amountInr))} (${getOptionLabel(BUDGET_SCOPE_OPTIONS, trip.budget.scope)})`,
    `Travel to/from Odisha: ${trip.budget.includesTravelToOdisha ? 'Included in budget' : 'Odisha expenses only'}`,
    `Flexibility: ${getOptionLabel(BUDGET_FLEXIBILITY_OPTIONS, trip.budget.flexibility)}`,
    `Accommodation Tier: ${getOptionLabel(ACCOMMODATION_OPTIONS, trip.budget.accommodationTier)}`,
    `Priority Balance: ${getOptionLabel(PRIORITY_BALANCE_OPTIONS, trip.budget.priorityBalance)}`,
    '',
    '03. TRANSPORTATION',
    '--------------------------------------------------',
    `Preferred Mode: ${getOptionLabel(TRANSPORT_MODE_OPTIONS, trip.transportation.mode)}`,
    `Cost Basis: ${getOptionLabel(TRANSPORT_COST_BASIS_OPTIONS, trip.transportation.costBasis)}`,
    ...(trip.transportation.notes ? [`Notes: ${trip.transportation.notes}`] : []),
    '',
    '04. INTERESTS & TRAVEL STYLE',
    '--------------------------------------------------',
    `Interests: ${interests.join(', ')}`,
    `Travel Group: ${getOptionLabel(COMPANION_OPTIONS, trip.style.travelCompanion)}`,
    `Pace: ${getOptionLabel(PACE_OPTIONS, trip.style.travelPace)}`,
    `Dietary Requirements: ${trip.style.dietaryRequirements || 'None specified'}`,
    `Accessibility Requirements: ${trip.style.accessibilityRequirements || 'None specified'}`,
  ];

  if (trip.days.length > 0) {
    lines.push('', '05. SAVED DAY PLAN', '--------------------------------------------------');
    for (const day of trip.days) {
      lines.push(`Day ${day.dayNumber}: ${day.title}`);
      for (const act of day.activities) {
        lines.push(`  - ${act}`);
      }
      if (day.notes) {
        lines.push(`  Notes: ${day.notes}`);
      }
    }
  }

  return `${lines.join('\n')}\n`;
}

function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function MyTripsPage() {
  useDocumentTitle('My Trips');
  const { user, token, isAuthenticated, persistenceMode: authPersistenceMode, logout } = useAuth();

  const [trips, setTrips] = useState<SavedItinerary[]>([]);
  const [persistenceMode, setPersistenceMode] = useState<PersistenceMode | null>(
    authPersistenceMode,
  );
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [openedTripId, setOpenedTripId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadTrips = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return;
      setLoading(true);
      setLoadError(null);
      try {
        const result = await listMyItineraries(token, signal);
        setTrips(result.items);
        setPersistenceMode(result.persistenceMode);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Unable to load your saved trips right now.';
        setLoadError(message);
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setTrips([]);
      setOpenedTripId(null);
      setConfirmDeleteId(null);
      return;
    }

    const controller = new AbortController();
    void loadTrips(controller.signal);
    return () => controller.abort();
  }, [isAuthenticated, token, loadTrips]);

  async function handleDuplicate(trip: SavedItinerary) {
    if (!token || duplicatingId) return;
    setDuplicatingId(trip.id);
    setActionError(null);
    setActionMessage(null);
    try {
      const result = await duplicateMyItinerary(token, trip.id);
      setTrips((prev) => [result.item, ...prev]);
      setOpenedTripId(result.item.id);
      setActionMessage(`Created a copy: "${result.item.title}".`);
    } catch (err: unknown) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Unable to duplicate this itinerary.',
      );
    } finally {
      setDuplicatingId(null);
    }
  }

  async function handleDeleteConfirmed(trip: SavedItinerary) {
    if (!token || deletingId) return;
    setDeletingId(trip.id);
    setActionError(null);
    setActionMessage(null);
    try {
      await deleteMyItinerary(token, trip.id);
      setTrips((prev) => prev.filter((item) => item.id !== trip.id));
      if (openedTripId === trip.id) {
        setOpenedTripId(null);
      }
      setConfirmDeleteId(null);
      setActionMessage(`Deleted "${trip.title}" from your saved trips.`);
    } catch (err: unknown) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Unable to delete this itinerary.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  function handleExportText(trip: SavedItinerary) {
    const filename = `${sanitizeFileSlug(trip.title)}.txt`;
    triggerFileDownload(filename, buildPlainTextBrief(trip), 'text/plain;charset=utf-8');
    setActionMessage(`Exported "${trip.title}" as ${filename}.`);
    setActionError(null);
  }

  function handleExportJson(trip: SavedItinerary) {
    const filename = `${sanitizeFileSlug(trip.title)}.json`;
    triggerFileDownload(
      filename,
      `${JSON.stringify(trip, null, 2)}\n`,
      'application/json;charset=utf-8',
    );
    setActionMessage(`Exported "${trip.title}" as ${filename}.`);
    setActionError(null);
  }

  function handlePrintTrip(tripId: string) {
    setOpenedTripId(tripId);
    window.setTimeout(() => {
      window.print();
    }, 60);
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader
          eyebrow="Saved Itineraries"
          title="My Trips"
          description="Open, edit, duplicate, export, or print your saved Odisha travel plans."
          actions={
            isAuthenticated ? (
              <>
                <LinkButton to="/plan-trip" variant="primary" size="md">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Plan New Trip
                </LinkButton>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    void logout();
                  }}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </Button>
              </>
            ) : (
              <LinkButton
                to="/login"
                state={{ from: '/my-trips' }}
                variant="primary"
                size="md"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign In
              </LinkButton>
            )
          }
        />
      </div>

      <PageContainer className="py-8 sm:py-10 space-y-6">
        {!isAuthenticated || !user ? (
          <EmptyState
            icon={<Compass className="h-5 w-5" aria-hidden="true" />}
            title="Sign in to view your saved Odisha trips"
            description="Your saved itineraries are kept private to your account. You can explore Odisha destinations freely without an account, or sign in to save, edit, duplicate, and export trip plans."
            action={
              <>
                <LinkButton
                  to="/login"
                  state={{ from: '/my-trips' }}
                  variant="primary"
                  size="md"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign In
                </LinkButton>
                <LinkButton
                  to="/register"
                  state={{ from: '/my-trips' }}
                  variant="secondary"
                  size="md"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Create Account
                </LinkButton>
                <LinkButton to="/destinations" variant="text" size="md">
                  Explore Destinations
                </LinkButton>
              </>
            }
          />
        ) : (
          <>
            {/* Traveler Profile Summary Strip */}
            <section
              aria-label="Signed-in traveler profile"
              className="no-print flex flex-col gap-3 rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-0.5">
                <p className="font-mono text-xs text-forest">Traveler account</p>
                <h2 className="font-display text-lg font-semibold text-charcoal">
                  {user.fullName}
                </h2>
                <p className="text-sm text-charcoal-muted">
                  {user.email}
                  {user.homeCity ? ` · ${user.homeCity}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="forest">
                  {trips.length} saved trip{trips.length === 1 ? '' : 's'}
                </Badge>
                <LinkButton to="/destinations" variant="secondary" size="sm">
                  Explore Destinations
                </LinkButton>
              </div>
            </section>

            {persistenceMode === 'ephemeral-dev-fallback' && (
              <div className="no-print">
                <Alert tone="warning" title="Using temporary development storage">
                  The live MongoDB database is currently unreachable from this environment, so
                  saved trips are held in temporary server memory until the database connection is
                  restored.
                </Alert>
              </div>
            )}

            {actionMessage && (
              <div className="no-print">
                <Alert tone="success" title="Updated">
                  {actionMessage}
                </Alert>
              </div>
            )}

            {actionError && (
              <div className="no-print">
                <Alert tone="error" title="Action failed">
                  {actionError}
                </Alert>
              </div>
            )}

            {loading ? (
              <LoadingState label="Loading your saved Odisha itineraries..." cards={3} />
            ) : loadError ? (
              <ErrorState
                title="Could not load your saved trips"
                description={loadError}
                onRetry={() => {
                  void loadTrips();
                }}
                secondaryAction={
                  <LinkButton to="/plan-trip" variant="secondary" size="md">
                    Open Trip Planner
                  </LinkButton>
                }
              />
            ) : trips.length === 0 ? (
              <EmptyState
                icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
                title="No saved trips yet"
                description="Use the Smart Trip Planner to configure your Odisha destinations, budget, transport, and travel style—then save your plan here to revisit, edit, duplicate, or print anytime."
                action={
                  <>
                    <LinkButton to="/plan-trip" variant="primary" size="md">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Plan Your First Trip
                    </LinkButton>
                    <LinkButton to="/destinations" variant="secondary" size="md">
                      Browse Destinations
                    </LinkButton>
                  </>
                }
              />
            ) : (
              <div className="space-y-5">
                {trips.map((trip) => {
                  const isOpen = openedTripId === trip.id;
                  const isConfirmingDelete = confirmDeleteId === trip.id;
                  const isDuplicating = duplicatingId === trip.id;
                  const isDeleting = deletingId === trip.id;
                  const destinationNames = resolveDestinationNames(trip.destinationSlugs);
                  const interestLabels = trip.style.interests.map((slug) =>
                    getOptionLabel(INTEREST_OPTIONS, slug),
                  );
                  const totalTravelers = trip.travelers.adults + trip.travelers.children;
                  const hideInPrint = openedTripId !== null && openedTripId !== trip.id;
                  const routeStops = trip.destinationSlugs.map((slug) => {
                    const dest = getDestinationBySlugSync(slug);
                    return {
                      slug,
                      name: dest?.name ?? slug,
                      coordinates: resolveDestinationCoordinates(slug, dest?.coordinates),
                    };
                  });
                  const multiStopRouteUrl = buildGoogleMapsMultiStopRouteUrl({
                    origin: trip.startingCity,
                    stops: routeStops,
                    travelMode: mapPlannerTransportToDirectionsMode(trip.transportation.mode),
                  });

                  return (
                    <article
                      key={trip.id}
                      className={`rounded-[var(--radius-lg)] border border-border-subtle bg-surface transition-shadow ${
                        isOpen ? 'shadow-[var(--shadow-subtle)]' : ''
                      } ${hideInPrint ? 'no-print' : 'print-trip-card'}`}
                    >
                      <div className="p-5 sm:p-6 space-y-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                tone={
                                  trip.status === 'planned'
                                    ? 'forest'
                                    : trip.status === 'archived'
                                      ? 'neutral'
                                      : 'terracotta'
                                }
                              >
                                {trip.status === 'planned'
                                  ? 'Saved Plan'
                                  : trip.status === 'archived'
                                    ? 'Archived'
                                    : 'Draft'}
                              </Badge>
                              <span className="font-mono text-xs text-charcoal-muted tabular-nums">
                                Updated {formatSavedDate(trip.updatedAt)}
                              </span>
                            </div>

                            <h3 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
                              {trip.title}
                            </h3>

                            <p className="text-sm text-charcoal-muted">
                              From <span className="font-medium text-charcoal">{trip.startingCity}</span>
                              {destinationNames.length > 0
                                ? ` → ${destinationNames.join(' · ')}`
                                : trip.customDestinationNotes
                                  ? ` → ${trip.customDestinationNotes}`
                                  : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 no-print">
                            <Button
                              variant={isOpen ? 'secondary' : 'primary'}
                              size="sm"
                              onClick={() => setOpenedTripId(isOpen ? null : trip.id)}
                              aria-expanded={isOpen}
                            >
                              {isOpen ? (
                                <>
                                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                                  Close
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                                  Open
                                </>
                              )}
                            </Button>

                            <LinkButton
                              to={`/plan-trip?edit=${encodeURIComponent(trip.id)}`}
                              variant="secondary"
                              size="sm"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </LinkButton>

                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={Boolean(duplicatingId) || Boolean(deletingId)}
                              onClick={() => {
                                void handleDuplicate(trip);
                              }}
                            >
                              {isDuplicating ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              Duplicate
                            </Button>

                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handlePrintTrip(trip.id)}
                            >
                              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                              Print
                            </Button>

                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleExportText(trip)}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              Export
                            </Button>

                            <Button
                              variant="text"
                              size="sm"
                              disabled={Boolean(deletingId)}
                              onClick={() =>
                                setConfirmDeleteId(isConfirmingDelete ? null : trip.id)
                              }
                              className="text-status-error hover:text-status-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        {/* Compact Key Facts Row */}
                        <dl className="grid gap-3 border-t border-border-subtle pt-4 text-xs sm:grid-cols-3 sm:text-sm">
                          <div className="flex items-center gap-2 text-charcoal-muted">
                            <Calendar className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                            <dd className="font-mono tabular-nums text-charcoal">
                              {trip.timingMode === 'dates' && trip.startDate && trip.endDate
                                ? `${trip.startDate} to ${trip.endDate} (${trip.durationDays}d)`
                                : `${trip.durationDays} day${trip.durationDays === 1 ? '' : 's'} · flexible`}
                            </dd>
                          </div>

                          <div className="flex items-center gap-2 text-charcoal-muted">
                            <Users className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                            <dd className="font-mono tabular-nums text-charcoal">
                              {totalTravelers} traveler{totalTravelers === 1 ? '' : 's'} (
                              {trip.travelers.adults}A
                              {trip.travelers.children > 0 ? `, ${trip.travelers.children}C` : ''})
                            </dd>
                          </div>

                          <div className="flex items-center gap-2 text-charcoal-muted">
                            <Wallet className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                            <dd className="font-mono font-semibold tabular-nums text-forest">
                              {formatInrAmount(String(trip.budget.amountInr))}{' '}
                              <span className="font-sans text-xs font-normal text-charcoal-muted">
                                ({trip.budget.scope === 'per-person' ? 'per person' : 'group'})
                              </span>
                            </dd>
                          </div>
                        </dl>

                        {/* Accessible Inline Delete Confirmation */}
                        {isConfirmingDelete && (
                          <div
                            role="alertdialog"
                            aria-labelledby={`delete-confirm-${trip.id}`}
                            className="no-print flex flex-col gap-3 rounded-[var(--radius-md)] border border-status-error/40 bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <p
                              id={`delete-confirm-${trip.id}`}
                              className="text-sm font-medium text-charcoal"
                            >
                              Delete <span className="font-semibold">"{trip.title}"</span>{' '}
                              permanently? This action cannot be undone.
                            </p>
                            <div className="flex items-center gap-2 shrink-0">
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={isDeleting}
                                onClick={() => {
                                  void handleDeleteConfirmed(trip);
                                }}
                                className="bg-status-error hover:bg-status-error/90"
                              >
                                {isDeleting ? (
                                  <>
                                    <Loader2
                                      className="h-3.5 w-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                    Deleting...
                                  </>
                                ) : (
                                  'Confirm delete'
                                )}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Expanded Itinerary Brief / Printable View */}
                      {isOpen && (
                        <div className="border-t border-border-subtle bg-ivory/45 p-5 sm:p-6 space-y-5">
                          <div className="grid gap-5 md:grid-cols-2">
                            <div className="space-y-2.5 text-sm">
                              <h4 className="font-display text-base font-semibold text-charcoal">
                                Route & timing
                              </h4>
                              <dl className="space-y-1.5">
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Destinations
                                  </dt>
                                  <dd className="text-charcoal">
                                    {destinationNames.length > 0
                                      ? destinationNames.join(' · ')
                                      : 'None selected'}
                                  </dd>
                                </div>
                                {trip.customDestinationNotes && (
                                  <div>
                                    <dt className="text-xs font-semibold text-charcoal-muted">
                                      Custom destination notes
                                    </dt>
                                    <dd className="text-charcoal-muted">
                                      {trip.customDestinationNotes}
                                    </dd>
                                  </div>
                                )}
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Travel group & pace
                                  </dt>
                                  <dd className="text-charcoal">
                                    {getOptionLabel(COMPANION_OPTIONS, trip.style.travelCompanion)}{' '}
                                    · {getOptionLabel(PACE_OPTIONS, trip.style.travelPace)} pace
                                  </dd>
                                </div>
                              </dl>
                            </div>

                            <div className="space-y-2.5 text-sm">
                              <h4 className="font-display text-base font-semibold text-charcoal">
                                Budget & stay
                              </h4>
                              <dl className="space-y-1.5">
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Budget framework
                                  </dt>
                                  <dd className="text-charcoal">
                                    {formatInrAmount(String(trip.budget.amountInr))} ·{' '}
                                    {getOptionLabel(BUDGET_SCOPE_OPTIONS, trip.budget.scope)} ·{' '}
                                    {getOptionLabel(
                                      BUDGET_FLEXIBILITY_OPTIONS,
                                      trip.budget.flexibility,
                                    )}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Scope & priority
                                  </dt>
                                  <dd className="text-charcoal">
                                    {trip.budget.includesTravelToOdisha
                                      ? 'Includes travel to & from Odisha'
                                      : 'Within Odisha only'}{' '}
                                    ·{' '}
                                    {getOptionLabel(
                                      PRIORITY_BALANCE_OPTIONS,
                                      trip.budget.priorityBalance,
                                    )}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Accommodation tier
                                  </dt>
                                  <dd className="text-charcoal">
                                    {getOptionLabel(
                                      ACCOMMODATION_OPTIONS,
                                      trip.budget.accommodationTier,
                                    )}
                                  </dd>
                                </div>
                              </dl>
                            </div>

                            <div className="space-y-2.5 text-sm">
                              <h4 className="font-display text-base font-semibold text-charcoal">
                                Transportation
                              </h4>
                              <dl className="space-y-1.5">
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Preferred mode
                                  </dt>
                                  <dd className="text-charcoal">
                                    {getOptionLabel(
                                      TRANSPORT_MODE_OPTIONS,
                                      trip.transportation.mode,
                                    )}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Cost basis
                                  </dt>
                                  <dd className="text-charcoal">
                                    {getOptionLabel(
                                      TRANSPORT_COST_BASIS_OPTIONS,
                                      trip.transportation.costBasis,
                                    )}
                                  </dd>
                                </div>
                                {trip.transportation.notes && (
                                  <div>
                                    <dt className="text-xs font-semibold text-charcoal-muted">
                                      Transport notes
                                    </dt>
                                    <dd className="text-charcoal-muted">
                                      {trip.transportation.notes}
                                    </dd>
                                  </div>
                                )}
                              </dl>
                            </div>

                            <div className="space-y-2.5 text-sm">
                              <h4 className="font-display text-base font-semibold text-charcoal">
                                Interests & accessibility
                              </h4>
                              <dl className="space-y-1.5">
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Selected interests
                                  </dt>
                                  <dd className="text-charcoal">{interestLabels.join(' · ')}</dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Dietary notes
                                  </dt>
                                  <dd className="text-charcoal-muted">
                                    {trip.style.dietaryRequirements || 'None specified'}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-semibold text-charcoal-muted">
                                    Accessibility notes
                                  </dt>
                                  <dd className="text-charcoal-muted">
                                    {trip.style.accessibilityRequirements || 'None specified'}
                                  </dd>
                                </div>
                              </dl>
                            </div>
                          </div>

                          {trip.days.length > 0 && (
                            <div className="space-y-3 border-t border-border-subtle pt-4">
                              <h4 className="font-display text-base font-semibold text-charcoal">
                                Saved day-by-day outline
                              </h4>
                              <ol className="space-y-2.5 text-sm">
                                {trip.days.map((day) => (
                                  <li
                                    key={`${trip.id}-day-${day.dayNumber}`}
                                    className="rounded-[var(--radius-md)] border border-border-subtle bg-surface p-3.5"
                                  >
                                    <p className="font-semibold text-charcoal">
                                      Day {day.dayNumber}: {day.title}
                                    </p>
                                    {day.activities.length > 0 && (
                                      <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-charcoal-muted">
                                        {day.activities.map((activity, idx) => (
                                          <li key={`${day.dayNumber}-${idx}`}>{activity}</li>
                                        ))}
                                      </ul>
                                    )}
                                    {day.notes && (
                                      <p className="mt-1.5 text-xs text-charcoal-muted">
                                        Note: {day.notes}
                                      </p>
                                    )}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          )}

                          {routeStops.length > 0 && (
                            <div className="no-print space-y-3 border-t border-border-subtle pt-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="flex items-center gap-2 font-display text-base font-semibold text-charcoal">
                                  <Route className="h-4 w-4 text-forest" aria-hidden="true" />
                                  Maps &amp; external route links
                                </h4>
                                {multiStopRouteUrl && (
                                  <a
                                    href={multiStopRouteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-forest/35 bg-surface px-3 text-xs font-semibold text-forest transition-colors hover:bg-forest hover:text-ivory"
                                  >
                                    <Route className="h-3.5 w-3.5" aria-hidden="true" />
                                    Open Route in Google Maps
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-charcoal-muted">
                                <span className="font-semibold text-charcoal">
                                  Individual stops:
                                </span>
                                {routeStops.map((stop) => (
                                  <a
                                    key={`${trip.id}-map-${stop.slug}`}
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
                            </div>
                          )}

                          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
                            <p className="text-xs text-charcoal-muted">
                              Export as a readable travel brief (.txt), structured backup (.json),
                              or print directly.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleExportText(trip)}
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                Export .txt
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleExportJson(trip)}
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                Export .json
                              </Button>
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handlePrintTrip(trip.id)}
                              >
                                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                Print Brief
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </PageContainer>
    </div>
  );
}
