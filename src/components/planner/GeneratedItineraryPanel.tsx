import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Compass,
  Info,
  MapPin,
  Route,
  Sparkles,
  Utensils,
  Wallet,
} from 'lucide-react';
import { OdishaDestinationsMap } from '@/src/components/maps/OdishaDestinationsMap';
import { Alert, Badge } from '@/src/components/ui/Feedback';
import { DestinationWeatherCard } from '@/src/components/weather/DestinationWeatherCard';
import {
  mapPlannerTransportToDirectionsMode,
  resolveDestinationCoordinates,
} from '@/src/services/externalDataService';
import type { MapStopPoint } from '@/src/types/externalData';
import type { GeneratedItineraryResult } from '@/src/types/generatedItinerary';

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export interface GeneratedItineraryPanelProps {
  result: GeneratedItineraryResult;
}

export function GeneratedItineraryPanel({ result }: GeneratedItineraryPanelProps) {
  const { itinerary, budget, generationSource } = result;
  const isFallback = generationSource === 'sample-data-fallback';
  const hasShortfall = budget.shortfallInr > 0;

  const itineraryStops = useMemo<MapStopPoint[]>(() => {
    const seen = new Set<string>();
    const stops: MapStopPoint[] = [];
    for (const day of itinerary.days) {
      if (seen.has(day.destinationSlug)) continue;
      seen.add(day.destinationSlug);
      stops.push({
        slug: day.destinationSlug,
        name: day.destinationName,
        region: day.region,
        dayLabel: `Day ${String(day.dayNumber).padStart(2, '0')}`,
        subtitle: day.title,
        coordinates: resolveDestinationCoordinates(day.destinationSlug),
        detailHref: `/destinations/${day.destinationSlug}`,
      });
    }
    return stops;
  }, [itinerary.days]);

  const [selectedWeatherSlug, setSelectedWeatherSlug] = useState<string>(
    itineraryStops[0]?.slug ?? '',
  );

  useEffect(() => {
    if (itineraryStops.length === 0) {
      setSelectedWeatherSlug('');
      return;
    }
    if (!itineraryStops.some((stop) => stop.slug === selectedWeatherSlug)) {
      setSelectedWeatherSlug(itineraryStops[0].slug);
    }
  }, [itineraryStops, selectedWeatherSlug]);

  const activeWeatherStop =
    itineraryStops.find((stop) => stop.slug === selectedWeatherSlug) ?? itineraryStops[0] ?? null;

  return (
    <div className="space-y-6 rounded-[var(--radius-lg)] border border-forest/30 bg-surface p-5 sm:p-7">
      {/* Header & Honest Generation Source Disclosure */}
      <header className="space-y-3 border-b border-border-subtle pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isFallback ? 'gold' : 'forest'}>
            {isFallback ? (
              <span className="inline-flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                Sample-Data Fallback (No AI)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Generated with Gemini AI
              </span>
            )}
          </Badge>

          <Badge tone="neutral">Deterministic INR Budget</Badge>

          {result.repairedOutput && (
            <Badge tone="terracotta">Schema-Validated &amp; Normalized</Badge>
          )}
        </div>

        <div className="space-y-1.5">
          <h3 className="font-display text-2xl font-semibold text-charcoal sm:text-3xl">
            {itinerary.suggestedTitle}
          </h3>
          <p className="text-sm leading-relaxed text-charcoal-muted">{itinerary.tripSummary}</p>
        </div>

        <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/65 px-3.5 py-2.5 text-xs leading-relaxed text-charcoal-muted">
          <span className="font-semibold text-charcoal">Planning estimate notice: </span>
          {result.liveDataDisclaimer}
        </div>
      </header>

      {/* Warnings & Shortfall Alert */}
      {hasShortfall && (
        <Alert
          tone="warning"
          title={`Estimated costs exceed your budget by ${formatInr(budget.shortfallInr)}`}
        >
          Your configured preferences were preserved without silent changes. Estimated total is{' '}
          <strong className="font-mono text-charcoal">
            {formatInr(budget.estimatedTotalInr)}
          </strong>{' '}
          against your{' '}
          <strong className="font-mono text-charcoal">
            {formatInr(budget.effectiveGroupBudgetInr)}
          </strong>{' '}
          group budget. Review the deterministic lower-cost alternatives below if you would like to
          adjust your plan.
        </Alert>
      )}

      {result.warnings.length > 0 && (
        <section
          aria-labelledby="itinerary-warnings-heading"
          className="rounded-[var(--radius-md)] border border-gold bg-ivory-muted/70 p-4 space-y-2"
        >
          <h4
            id="itinerary-warnings-heading"
            className="flex items-center gap-2 font-display text-base font-semibold text-charcoal"
          >
            <AlertTriangle className="h-4 w-4 text-terracotta-dark" aria-hidden="true" />
            Planning cautions &amp; local reminders
          </h4>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
            {result.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Deterministic Budget Calculator Breakdown */}
      <section aria-labelledby="deterministic-budget-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-medium text-forest">
              Calculated independently by server rules
            </p>
            <h4
              id="deterministic-budget-heading"
              className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal"
            >
              <Wallet className="h-5 w-5 text-forest" aria-hidden="true" />
              Deterministic INR Budget Breakdown
            </h4>
          </div>
          <p className="font-mono text-xs text-charcoal-muted tabular-nums">
            {budget.travelers.total} traveler{budget.travelers.total === 1 ? '' : 's'} ·{' '}
            {budget.travelers.estimatedRooms} room{budget.travelers.estimatedRooms === 1 ? '' : 's'}{' '}
            · {budget.nights} night{budget.nights === 1 ? '' : 's'}
          </p>
        </div>

        {/* Top 4 Numeric Budget KPI Tiles */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/50 p-3.5">
            <p className="text-xs font-semibold text-charcoal-muted">Your group budget</p>
            <p className="mt-1 font-mono text-lg font-semibold text-charcoal tabular-nums">
              {formatInr(budget.effectiveGroupBudgetInr)}
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              {budget.userBudgetScope === 'per-person'
                ? `${formatInr(budget.userBudgetInputInr)} × ${budget.travelers.total} travelers`
                : 'Configured group total'}
            </p>
          </div>

          <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/50 p-3.5">
            <p className="text-xs font-semibold text-charcoal-muted">Estimated total</p>
            <p className="mt-1 font-mono text-lg font-semibold text-forest tabular-nums">
              {formatInr(budget.estimatedTotalInr)}
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">Sum of all 7 planning estimates</p>
          </div>

          <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/50 p-3.5">
            <p className="text-xs font-semibold text-charcoal-muted">Estimated per person</p>
            <p className="mt-1 font-mono text-lg font-semibold text-charcoal tabular-nums">
              {formatInr(budget.estimatedPerPersonInr)}
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              Across {budget.durationDays} day{budget.durationDays === 1 ? '' : 's'}
            </p>
          </div>

          <div
            className={`rounded-[var(--radius-md)] border p-3.5 ${
              hasShortfall
                ? 'border-terracotta/50 bg-terracotta/8'
                : 'border-status-success/35 bg-ivory/50'
            }`}
          >
            <p className="text-xs font-semibold text-charcoal-muted">
              {hasShortfall ? 'Estimated shortfall' : 'Remaining buffer'}
            </p>
            <p
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                hasShortfall ? 'text-terracotta-dark' : 'text-status-success'
              }`}
            >
              {hasShortfall
                ? `-${formatInr(budget.shortfallInr)}`
                : `+${formatInr(budget.remainingBudgetInr)}`}
            </p>
            <p className="mt-0.5 text-[11px] text-charcoal-muted">
              {hasShortfall
                ? 'Over budget — see savings below'
                : budget.budgetStatus === 'tight-fit'
                  ? 'Tight fit (< 10% headroom)'
                  : 'Within configured budget'}
            </p>
          </div>
        </div>

        {/* Detailed 7-Category Table */}
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-border-subtle">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-ivory-muted/70 text-xs font-semibold text-charcoal-muted">
                <th className="px-4 py-3">Expense category</th>
                <th className="px-4 py-3">Basis</th>
                <th className="px-4 py-3">Calculation formula</th>
                <th className="px-4 py-3 text-right">Est. INR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle bg-surface">
              {budget.categories.map((item) => (
                <tr key={item.category} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{item.label}</p>
                    <p className="mt-0.5 text-xs text-charcoal-muted">{item.notes}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-forest">
                    {item.basisLabel}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-charcoal-muted">
                    {item.formula}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-charcoal tabular-nums whitespace-nowrap">
                    {formatInr(item.subtotalInr)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border-strong bg-ivory/65 font-semibold text-charcoal">
                <td colSpan={3} className="px-4 py-3 text-sm">
                  Estimated Total (All amounts are planning estimates in INR)
                </td>
                <td className="px-4 py-3 text-right font-mono text-base text-forest tabular-nums whitespace-nowrap">
                  {formatInr(budget.estimatedTotalInr)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Lower-Cost Alternatives (Calculated Deterministically) */}
        {budget.lowerCostAlternatives.length > 0 && (
          <div className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4 space-y-3">
            <h5 className="font-display text-base font-semibold text-charcoal">
              Lower-cost alternatives (your original constraints stay unchanged)
            </h5>
            <div className="grid gap-3 md:grid-cols-2">
              {budget.lowerCostAlternatives.map((alt) => (
                <div
                  key={alt.id}
                  className="rounded-[var(--radius-sm)] border border-border-subtle bg-surface p-3.5 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-charcoal">{alt.title}</p>
                    <span className="font-mono text-xs font-semibold text-status-success whitespace-nowrap tabular-nums">
                      Save ~{formatInr(alt.estimatedSavingsInr)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-charcoal-muted">{alt.description}</p>
                  <p className="font-mono text-[11px] text-forest tabular-nums">
                    Projected total: {formatInr(alt.projectedTotalInr)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Deterministic Assumptions */}
        <details className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/35 p-3.5 text-xs text-charcoal-muted">
          <summary className="cursor-pointer font-semibold text-forest">
            Budget calculation assumptions ({budget.assumptions.length})
          </summary>
          <ul className="mt-2.5 list-disc space-y-1 pl-5 leading-relaxed">
            {budget.assumptions.map((assumption) => (
              <li key={assumption}>{assumption}</li>
            ))}
          </ul>
        </details>
      </section>

      {/* Geographical Grouping & Eligible Destinations */}
      <section
        aria-labelledby="geo-grouping-heading"
        className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/45 p-4 space-y-2.5"
      >
        <h4
          id="geo-grouping-heading"
          className="flex items-center gap-2 font-display text-base font-semibold text-charcoal"
        >
          <Route className="h-4 w-4 text-forest" aria-hidden="true" />
          Geographical grouping &amp; selected destinations
        </h4>
        <p className="text-sm leading-relaxed text-charcoal-muted">
          {itinerary.geographicalGroupingNote}
        </p>
        <div className="grid gap-2.5 pt-1 sm:grid-cols-2 lg:grid-cols-3">
          {itinerary.destinationHighlights.map((stop) => (
            <div
              key={stop.slug}
              className="rounded-[var(--radius-sm)] border border-border-subtle bg-surface p-3"
            >
              <p className="flex items-center gap-1.5 text-sm font-semibold text-charcoal">
                <MapPin className="h-3.5 w-3.5 text-terracotta-dark shrink-0" aria-hidden="true" />
                {stop.name}
              </p>
              <p className="text-[11px] font-medium text-forest">{stop.region}</p>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">{stop.whySelected}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Route Map & Non-Blocking Weather Outlook for Itinerary Stops */}
      {itineraryStops.length > 0 && (
        <div className="space-y-4">
          <OdishaDestinationsMap
            stops={itineraryStops}
            originLabel={result.requestSummary.startingCity}
            travelMode={mapPlannerTransportToDirectionsMode(result.requestSummary.transportMode)}
            heightClass="h-[320px] sm:h-[380px]"
            title="Itinerary Route Map & Directions"
            subtitle={`Approximate route markers from ${result.requestSummary.startingCity} across ${itineraryStops.length} Odisha stop${itineraryStops.length === 1 ? '' : 's'}. External Google Maps links stay available even if embedded maps or weather fail.`}
          />

          {activeWeatherStop && (
            <div className="space-y-3">
              {itineraryStops.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-charcoal-muted">
                    Check forecast by stop:
                  </span>
                  {itineraryStops.map((stop) => {
                    const isActive = stop.slug === activeWeatherStop.slug;
                    return (
                      <button
                        key={`weather-stop-${stop.slug}`}
                        type="button"
                        onClick={() => setSelectedWeatherSlug(stop.slug)}
                        className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          isActive
                            ? 'border-forest bg-forest text-ivory'
                            : 'border-border-subtle bg-ivory text-charcoal hover:border-forest/50'
                        }`}
                      >
                        {stop.dayLabel ? `${stop.dayLabel} · ` : ''}
                        {stop.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <DestinationWeatherCard
                slug={activeWeatherStop.slug}
                destinationName={activeWeatherStop.name}
                days={3}
                compact
              />
            </div>
          )}
        </div>
      )}

      {/* Day-Wise Itinerary Schedule */}
      <section aria-labelledby="daywise-schedule-heading" className="space-y-4">
        <h4
          id="daywise-schedule-heading"
          className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal"
        >
          <CalendarDays className="h-5 w-5 text-forest" aria-hidden="true" />
          Day-by-Day Odisha Schedule ({itinerary.days.length} day
          {itinerary.days.length === 1 ? '' : 's'})
        </h4>

        <ol className="space-y-4">
          {itinerary.days.map((day) => (
            <li
              key={`generated-day-${day.dayNumber}`}
              className="rounded-[var(--radius-md)] border border-border-subtle bg-ivory/35 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                <div className="space-y-0.5">
                  <p className="font-mono text-xs font-semibold text-terracotta-dark tabular-nums">
                    Day {String(day.dayNumber).padStart(2, '0')} · {day.destinationName}
                  </p>
                  <h5 className="font-display text-lg font-semibold text-charcoal">{day.title}</h5>
                </div>
                <Badge tone="neutral">{day.region}</Badge>
              </div>

              <div className="grid gap-3 text-sm md:grid-cols-3">
                <div className="rounded-[var(--radius-sm)] border border-border-subtle bg-surface p-3">
                  <p className="text-xs font-semibold text-forest">Morning</p>
                  <p className="mt-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                    {day.morning}
                  </p>
                </div>
                <div className="rounded-[var(--radius-sm)] border border-border-subtle bg-surface p-3">
                  <p className="text-xs font-semibold text-forest">Afternoon</p>
                  <p className="mt-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                    {day.afternoon}
                  </p>
                </div>
                <div className="rounded-[var(--radius-sm)] border border-border-subtle bg-surface p-3">
                  <p className="text-xs font-semibold text-forest">Evening</p>
                  <p className="mt-1 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                    {day.evening}
                  </p>
                </div>
              </div>

              <div className="grid gap-2.5 pt-1 text-xs text-charcoal-muted sm:grid-cols-2">
                <p className="flex items-start gap-1.5">
                  <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
                  <span>
                    <strong className="text-charcoal">Transport:</strong> {day.transportSuggestion}
                  </span>
                </p>
                {day.foodSuggestion && (
                  <p className="flex items-start gap-1.5">
                    <Utensils
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta-dark"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-charcoal">Local dining:</strong> {day.foodSuggestion}
                    </span>
                  </p>
                )}
              </div>

              {day.notes && (
                <p className="text-xs italic text-charcoal-muted">Tip: {day.notes}</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Transport Suggestions & Advisory Notes */}
      <div className="grid gap-4 border-t border-border-subtle pt-4 md:grid-cols-2">
        <div className="space-y-2">
          <h5 className="font-display text-base font-semibold text-charcoal">
            Transport suggestions
          </h5>
          <ul className="space-y-1.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
            {itinerary.transportSuggestions.map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest"
                  aria-hidden="true"
                />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h5 className="font-display text-base font-semibold text-charcoal">
            Additional cost-saving ideas &amp; assumptions
          </h5>
          <ul className="space-y-1.5 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
            {itinerary.costSavingAlternatives.map((idea) => (
              <li key={idea} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta-dark"
                  aria-hidden="true"
                />
                <span>{idea}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
