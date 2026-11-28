import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react';
import { Tabs, type Tab } from '@/components/ui/vercel-tabs';
import { OdishaDestinationsMap } from '@/src/components/maps/OdishaDestinationsMap';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { DestinationCard } from '@/src/components/ui/Card';
import { Alert, EmptyState, ErrorState, LoadingState } from '@/src/components/ui/Feedback';
import { Input, Label, Select } from '@/src/components/ui/FormControls';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import {
  BUDGET_TIERS,
  ODISHA_REGIONS,
  TOURISM_CATEGORIES,
  getBudgetTierBySlug,
  getCategoryBySlug,
  getRegionBySlug,
} from '@/src/data/odishaData';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useTripDraft } from '@/src/lib/tripDraft';
import {
  DestinationServiceError,
  fetchDestinations,
} from '@/src/services/destinationService';
import { resolveDestinationCoordinates } from '@/src/services/externalDataService';
import type {
  BudgetTierSlug,
  Destination,
  DestinationSortOption,
  OdishaRegionSlug,
  TourismCategorySlug,
} from '@/src/types/destination';
import type { MapStopPoint } from '@/src/types/externalData';

const CATEGORY_TABS: Tab[] = [
  { id: 'all', label: 'All categories' },
  ...TOURISM_CATEGORIES.map((category) => ({
    id: category.slug,
    label: category.shortLabel,
  })),
];

const SORT_OPTIONS: Array<{ value: DestinationSortOption; label: string }> = [
  { value: 'featured', label: 'Featured first' },
  { value: 'name-asc', label: 'Name (A–Z)' },
  { value: 'name-desc', label: 'Name (Z–A)' },
  { value: 'duration-short', label: 'Shortest visit first' },
  { value: 'duration-long', label: 'Longest visit first' },
];

function parseSortOption(raw: string | null): DestinationSortOption {
  if (
    raw === 'featured' ||
    raw === 'name-asc' ||
    raw === 'name-desc' ||
    raw === 'duration-short' ||
    raw === 'duration-long'
  ) {
    return raw;
  }
  return 'featured';
}

export function DestinationsPage() {
  useDocumentTitle('Explore Destinations');
  const [searchParams, setSearchParams] = useSearchParams();
  const { count: tripCount } = useTripDraft();

  const rawSearch = searchParams.get('q') ?? '';
  const activeCategory = getCategoryBySlug(searchParams.get('category'));
  const activeCategorySlug: TourismCategorySlug | 'all' = activeCategory?.slug ?? 'all';
  const activeRegion = getRegionBySlug(searchParams.get('region'));
  const activeRegionSlug: OdishaRegionSlug | 'all' = activeRegion?.slug ?? 'all';
  const activeBudget = getBudgetTierBySlug(searchParams.get('budget'));
  const activeBudgetSlug: BudgetTierSlug | 'all' = activeBudget?.slug ?? 'all';
  const activeSort = parseSortOption(searchParams.get('sort'));

  const [searchInput, setSearchInput] = useState(rawSearch);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [totalCount, setTotalCount] = useState<number>(12);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [retryToken, setRetryToken] = useState(0);
  const [showMap, setShowMap] = useState(true);

  const mapStops = useMemo<MapStopPoint[]>(
    () =>
      destinations.map((dest) => ({
        slug: dest.slug,
        name: dest.name,
        region: dest.region,
        subtitle: dest.categoryLabel,
        coordinates: resolveDestinationCoordinates(dest.slug, dest.coordinates),
        detailHref: `/destinations/${dest.slug}`,
      })),
    [destinations],
  );

  // Keep input aligned when URL changes externally (e.g., back/forward or header links)
  useEffect(() => {
    setSearchInput(rawSearch);
  }, [rawSearch]);

  // Debounce search text into URL query param cleanly
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === rawSearch.trim()) return;

    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('q', trimmed);
      } else {
        next.delete('q');
      }
      setSearchParams(next, { replace: true });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [searchInput, rawSearch, searchParams, setSearchParams]);

  // Fetch filtered & sorted destinations through the async destination service
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setErrorMessage('');

    fetchDestinations(
      {
        search: rawSearch,
        category: activeCategorySlug,
        region: activeRegionSlug,
        budget: activeBudgetSlug,
        sort: activeSort,
      },
      { signal: controller.signal },
    )
      .then((result) => {
        setDestinations(result.destinations);
        setTotalCount(result.totalCount);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof DestinationServiceError
            ? err.message
            : 'Unable to load destinations right now. Please try again.';
        setErrorMessage(message);
        setStatus('error');
      });

    return () => controller.abort();
  }, [rawSearch, activeCategorySlug, activeRegionSlug, activeBudgetSlug, activeSort, retryToken]);

  function updateParam(key: string, value: string, defaultValue = 'all') {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  function handleResetFilters() {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  }

  const hasActiveFilters =
    activeCategorySlug !== 'all' ||
    activeRegionSlug !== 'all' ||
    activeBudgetSlug !== 'all' ||
    activeSort !== 'featured' ||
    rawSearch.trim().length > 0;

  return (
    <div>
      <PageHeader
        eyebrow="Odisha Destination Directory"
        title={activeCategory ? activeCategory.name : 'Explore Odisha destinations'}
        description={
          activeCategory
            ? activeCategory.description
            : 'Browse 12 curated places across coastal temples, historic caves, brackish wetlands, biosphere forests, reservoirs, and Eastern Ghats highlands.'
        }
        actions={
          <LinkButton to="/plan-trip" variant="primary" size="md">
            {tripCount > 0 ? `Plan My Trip (${tripCount})` : 'Plan My Trip'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        }
      />

      <PageContainer className="py-7 sm:py-10 space-y-6">
        {/* Search, category, region, budget, and sort toolbar */}
        <section
          aria-label="Search and filter destinations"
          className="space-y-4 rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="w-full lg:max-w-md space-y-1.5">
              <Label htmlFor="destination-search">Search destinations</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
                  aria-hidden="true"
                />
                <Input
                  id="destination-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search place, district, region, or attraction..."
                  className="pl-10"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:flex-1 lg:max-w-2xl">
              <div className="space-y-1.5">
                <Label htmlFor="destination-region">Region</Label>
                <Select
                  id="destination-region"
                  value={activeRegionSlug}
                  onChange={(event) => updateParam('region', event.target.value)}
                >
                  <option value="all">All regions</option>
                  {ODISHA_REGIONS.map((region) => (
                    <option key={region.slug} value={region.slug}>
                      {region.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="destination-budget">Budget style</Label>
                <Select
                  id="destination-budget"
                  value={activeBudgetSlug}
                  onChange={(event) => updateParam('budget', event.target.value)}
                >
                  <option value="all">All budget styles</option>
                  {BUDGET_TIERS.map((tier) => (
                    <option key={tier.slug} value={tier.slug}>
                      {tier.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="destination-sort">Sort by</Label>
                <Select
                  id="destination-sort"
                  value={activeSort}
                  onChange={(event) => updateParam('sort', event.target.value, 'featured')}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          <div
            aria-label="Tourism category filter"
            className="border-t border-border-subtle pt-3.5"
          >
            <Tabs
              tabs={CATEGORY_TABS}
              activeTab={activeCategorySlug}
              onTabChange={(tabId) => updateParam('category', tabId)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3 text-xs text-charcoal-muted">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {status === 'loading'
                  ? 'Updating results...'
                  : `Showing ${destinations.length} of ${totalCount} destinations`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="text"
                size="sm"
                onClick={() => setShowMap((prev) => !prev)}
                aria-expanded={showMap}
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {showMap ? 'Hide map' : 'Show map'}
              </Button>

              {tripCount > 0 && (
                <LinkButton to="/plan-trip" variant="text" size="sm">
                  My Trip Plan ({tripCount})
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </LinkButton>
              )}

              {hasActiveFilters && (
                <Button variant="text" size="sm" onClick={handleResetFilters}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset filters
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* Interactive Odisha Map for filtered destinations */}
        {status === 'ready' && showMap && mapStops.length > 0 && (
          <OdishaDestinationsMap
            stops={mapStops}
            heightClass="h-[340px] sm:h-[400px]"
            title="Odisha Destinations Map"
            subtitle="Interactive landmark markers for the currently filtered destinations. Click any marker for place links, Google Maps directions, or the full guide."
          />
        )}

        {/* Loading, Error, Empty, or Populated Grid */}
        {status === 'loading' ? (
          <LoadingState label="Loading Odisha destinations..." cards={6} />
        ) : status === 'error' ? (
          <ErrorState
            title="Could not load destinations"
            description={errorMessage}
            onRetry={() => setRetryToken((count) => count + 1)}
            secondaryAction={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : destinations.length === 0 ? (
          <EmptyState
            title="No matching Odisha destinations found"
            description="No destinations match your current search, category, region, or budget filters. Try clearing one or more filters to browse all 12 curated places."
            action={
              <Button variant="primary" onClick={handleResetFilters}>
                Reset all filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((destination) => (
              <DestinationCard key={destination.slug} destination={destination} />
            ))}
          </div>
        )}

        {/* Transparent non-live data & coordinate orientation notice */}
        <Alert tone="info" title="Curated destination guide & non-live travel notice">
          Destination map pins represent approximate landmark or town centers for route orientation.
          Budget styles are qualitative planning guidance only—live hotel availability, ticket
          prices, transport schedules, and daily opening hours are not claimed and should be
          verified locally before travel.
        </Alert>
      </PageContainer>
    </div>
  );
}
